import { getDownloadURL, ref, uploadBytesResumable } from 'firebase/storage';
import { auth, storage } from './firebase';

export const MAX_IMAGE_SIZE_BYTES = 5 * 1024 * 1024; // 5 MB
export const ALLOWED_IMAGE_TYPES = [
  'image/jpeg',
  'image/png',
  'image/webp',
  'image/gif',
];

export interface ImageValidationResult {
  valid: boolean;
  error?: string;
}

export function validateItemImageFile(file: File): ImageValidationResult {
  if (!ALLOWED_IMAGE_TYPES.includes(file.type)) {
    return {
      valid: false,
      error: 'Unsupported image format. Please upload a JPG, PNG, WebP, or GIF image.',
    };
  }

  if (file.size <= 0) {
    return {
      valid: false,
      error: 'Selected image file is empty. Please choose a valid photo.',
    };
  }

  if (file.size > MAX_IMAGE_SIZE_BYTES) {
    return {
      valid: false,
      error: 'Image exceeds the 5 MB size limit. Please choose a smaller photo.',
    };
  }

  return { valid: true };
}

interface FirebaseStorageLikeError {
  code?: string;
  message?: string;
  customData?: {
    serverResponse?: string;
  };
}

async function probeStorageBucketStatus(bucketName: string): Promise<number | null> {
  try {
    const res = await fetch(
      `https://firebasestorage.googleapis.com/v0/b/${encodeURIComponent(bucketName)}/o`
    );
    return res.status;
  } catch {
    return null;
  }
}

async function formatStorageUploadError(
  error: FirebaseStorageLikeError,
  bucketName?: string
): Promise<Error> {
  const code = error.code || 'storage/error';
  const rawMessage = (error.message || '').trim();
  const serverResponse = (error.customData?.serverResponse || '').trim();
  const bucketLabel = bucketName ? ` (${bucketName})` : '';

  switch (code) {
    case 'storage/unauthenticated':
      return new Error(
        `[${code}] Authentication required before uploading an image. ${rawMessage}`
      );
    case 'storage/unauthorized':
      return new Error(
        `[${code}] Permission denied uploading to${bucketLabel}. Verify you are signed in and storage.rules is published. ${rawMessage}`
      );
    case 'storage/canceled':
      return new Error(`[${code}] Image upload was canceled. ${rawMessage}`);
    case 'storage/quota-exceeded':
      return new Error(
        `[${code}] Firebase Storage quota exceeded${bucketLabel}. ${rawMessage}`
      );
    case 'storage/retry-limit-exceeded':
      return new Error(
        `[${code}] Upload timed out after retries. Check your connection and try again. ${rawMessage}`
      );
    case 'storage/invalid-checksum':
      return new Error(
        `[${code}] File checksum mismatch during upload. Please try again. ${rawMessage}`
      );
    case 'storage/bucket-not-found':
      return new Error(
        `[${code}] Storage bucket${bucketLabel} was not found. Create the bucket in Firebase Console -> Storage -> Get started and publish storage.rules.`
      );
    case 'storage/unknown': {
      if (serverResponse.includes('404') || serverResponse.includes('Not Found')) {
        return new Error(
          `[${code} · HTTP 404] Storage bucket${bucketLabel} does not exist yet. Complete Firebase Console -> Storage -> Get started and publish storage.rules.`
        );
      }
      if (bucketName) {
        const httpStatus = await probeStorageBucketStatus(bucketName);
        if (httpStatus === 404) {
          return new Error(
            `[${code} · HTTP 404] Storage bucket "${bucketName}" has not been created yet in Firebase Console. Open Storage -> Get started, complete bucket setup, and publish storage.rules.`
          );
        }
        if (httpStatus === 403) {
          return new Error(
            `[${code} · HTTP 403] Storage bucket "${bucketName}" blocked the request (CORS or security rules). Publish storage.rules in Firebase Console -> Storage -> Rules.`
          );
        }
      }
      return new Error(
        `[${code}] ${rawMessage || 'Unknown Firebase Storage error'}${serverResponse ? ` — ${serverResponse}` : ''}`
      );
    }
    default:
      return new Error(
        `[${code}] ${rawMessage || 'Firebase Storage upload failed.'}${serverResponse ? ` — ${serverResponse}` : ''}`
      );
  }
}

function readFileAsBase64(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result !== 'string') {
        reject(new Error('Could not read image file for upload.'));
        return;
      }
      const commaIndex = reader.result.indexOf(',');
      resolve(commaIndex >= 0 ? reader.result.slice(commaIndex + 1) : reader.result);
    };
    reader.onerror = () => reject(new Error('Failed to read selected image file.'));
    reader.readAsDataURL(file);
  });
}

async function uploadViaAuthenticatedServer(
  file: File,
  onProgress?: (percent: number) => void
): Promise<string> {
  const currentUser = auth?.currentUser;
  if (!currentUser) {
    throw new Error('[storage/unauthenticated] You must be signed in to upload item images.');
  }

  onProgress?.(5);
  const [idToken, base64Data] = await Promise.all([
    currentUser.getIdToken(),
    readFileAsBase64(file),
  ]);
  onProgress?.(15);

  const payload = JSON.stringify({
    mimeType: file.type,
    base64Data,
  });

  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open('POST', '/api/uploads/item-image');
    xhr.setRequestHeader('Content-Type', 'application/json');
    xhr.setRequestHeader('Authorization', `Bearer ${idToken}`);

    xhr.upload.onprogress = (event) => {
      if (event.lengthComputable && event.total > 0 && onProgress) {
        const pct = Math.min(95, Math.max(15, Math.round(15 + (event.loaded / event.total) * 80)));
        onProgress(pct);
      }
    };

    xhr.onload = () => {
      let parsed: { url?: string; error?: string } = {};
      try {
        parsed = JSON.parse(xhr.responseText || '{}') as { url?: string; error?: string };
      } catch {
        // Non-JSON response handled below
      }

      if (xhr.status >= 200 && xhr.status < 300 && typeof parsed.url === 'string' && parsed.url) {
        onProgress?.(100);
        resolve(parsed.url);
        return;
      }

      reject(
        new Error(
          parsed.error || `Image upload failed with server status HTTP ${xhr.status}.`
        )
      );
    };

    xhr.onerror = () => {
      reject(new Error('Network error while uploading image to the portal server.'));
    };

    xhr.send(payload);
  });
}

export async function uploadItemImage(
  file: File,
  userId: string,
  onProgress?: (percent: number) => void
): Promise<string> {
  if (!auth?.currentUser || auth.currentUser.uid !== userId) {
    throw new Error('[storage/unauthenticated] You must be signed in to upload item images.');
  }

  const validation = validateItemImageFile(file);
  if (!validation.valid) {
    throw new Error(validation.error);
  }

  const bucketName = storage?.app.options.storageBucket;
  if (!storage || !bucketName) {
    return uploadViaAuthenticatedServer(file, onProgress);
  }

  // Probe whether the configured Firebase Storage bucket exists before attempting SDK upload.
  // When a Firebase project has Firestore + Auth provisioned without a Storage bucket (HTTP 404),
  // automatically route to the authenticated portal upload endpoint so image reports succeed.
  const bucketStatus = await probeStorageBucketStatus(bucketName);
  if (bucketStatus === 404) {
    return uploadViaAuthenticatedServer(file, onProgress);
  }

  const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, '_');
  const storagePath = `items/${userId}/${Date.now()}_${safeName}`;
  const storageRef = ref(storage, storagePath);

  return new Promise((resolve, reject) => {
    const task = uploadBytesResumable(storageRef, file, {
      contentType: file.type,
    });

    task.on(
      'state_changed',
      (snapshot) => {
        if (snapshot.totalBytes > 0 && onProgress) {
          const pct = Math.round((snapshot.bytesTransferred / snapshot.totalBytes) * 100);
          onProgress(pct);
        }
      },
      (error) => {
        void formatStorageUploadError(
          error as FirebaseStorageLikeError,
          bucketName
        ).then(reject);
      },
      async () => {
        try {
          const url = await getDownloadURL(task.snapshot.ref);
          resolve(url);
        } catch (err) {
          const fbErr = err as FirebaseStorageLikeError;
          reject(
            new Error(
              `[${fbErr.code || 'storage/download-url-error'}] ${fbErr.message || 'Image uploaded, but failed to retrieve download URL.'}`
            )
          );
        }
      }
    );
  });
}
