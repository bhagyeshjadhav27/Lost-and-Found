import { getDownloadURL, ref, uploadBytesResumable } from 'firebase/storage';
import { auth, getOptionalAppCheckToken, storage } from './firebase';

export const MAX_IMAGE_SIZE_BYTES = 5 * 1024 * 1024; // 5 MB
export const ALLOWED_IMAGE_TYPES = [
  'image/jpeg',
  'image/png',
  'image/webp',
  'image/gif',
];

const MIME_TO_EXT: Record<string, string> = {
  'image/jpeg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp',
  'image/gif': 'gif',
};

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
        `[${code}] Authentication required before uploading an image.`
      );
    case 'storage/unauthorized':
      return new Error(
        `[${code}] Permission denied uploading to${bucketLabel}. Verify your email is verified and storage.rules is published.`
      );
    case 'storage/canceled':
      return new Error(`[${code}] Image upload was canceled.`);
    case 'storage/quota-exceeded':
      return new Error(`[${code}] Firebase Storage quota exceeded${bucketLabel}.`);
    case 'storage/retry-limit-exceeded':
      return new Error(
        `[${code}] Upload timed out after retries. Check your connection and try again.`
      );
    case 'storage/invalid-checksum':
      return new Error(`[${code}] File checksum mismatch during upload. Please try again.`);
    case 'storage/bucket-not-found':
      return new Error(
        `[${code}] Storage bucket${bucketLabel} was not found. Create the bucket in Firebase Console -> Storage -> Get started and publish storage.rules.`
      );
    case 'storage/unknown': {
      if (serverResponse.includes('404') || serverResponse.includes('Not Found')) {
        return new Error(
          `[${code} · HTTP 404] Storage bucket${bucketLabel} does not exist yet.`
        );
      }
      if (bucketName) {
        const httpStatus = await probeStorageBucketStatus(bucketName);
        if (httpStatus === 404) {
          return new Error(
            `[${code} · HTTP 404] Storage bucket "${bucketName}" has not been created yet in Firebase Console.`
          );
        }
        if (httpStatus === 403) {
          return new Error(
            `[${code} · HTTP 403] Storage bucket "${bucketName}" blocked the request. Publish storage.rules in Firebase Console.`
          );
        }
      }
      return new Error(`[${code}] ${rawMessage || 'Unknown Firebase Storage error'}`);
    }
    default:
      return new Error(`[${code}] ${rawMessage || 'Firebase Storage upload failed.'}`);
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
  if (!currentUser.emailVerified) {
    throw new Error('[storage/unverified-email] Please verify your email address before uploading item photos.');
  }

  onProgress?.(5);
  const [idToken, base64Data, appCheckToken] = await Promise.all([
    currentUser.getIdToken(),
    readFileAsBase64(file),
    getOptionalAppCheckToken(),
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
    if (appCheckToken) {
      xhr.setRequestHeader('X-Firebase-AppCheck', appCheckToken);
    }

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

  if (!auth.currentUser.emailVerified) {
    throw new Error(
      '[storage/unverified-email] Please verify your email address before uploading item photos.'
    );
  }

  const validation = validateItemImageFile(file);
  if (!validation.valid) {
    throw new Error(validation.error);
  }

  const bucketName = storage?.app.options.storageBucket;
  if (!storage || !bucketName) {
    return uploadViaAuthenticatedServer(file, onProgress);
  }

  const bucketStatus = await probeStorageBucketStatus(bucketName);
  if (bucketStatus === 404) {
    return uploadViaAuthenticatedServer(file, onProgress);
  }

  const ext = MIME_TO_EXT[file.type] || 'jpg';
  const baseSafeName = file.name
    .replace(/\.[^.]+$/, '')
    .replace(/[^a-zA-Z0-9._-]/g, '_')
    .slice(0, 80);
  const storagePath = `items/${userId}/${Date.now()}_${baseSafeName || 'photo'}.${ext}`;
  const storageRef = ref(storage, storagePath);

  return new Promise((resolve, reject) => {
    const task = uploadBytesResumable(storageRef, file, {
      contentType: file.type,
      customMetadata: {
        uploadedBy: userId,
      },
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

export async function deleteUploadedImage(imageUrl: string): Promise<void> {
  if (!imageUrl.startsWith('/api/uploads/') || !auth?.currentUser) return;
  try {
    const token = await auth.currentUser.getIdToken();
    await fetch(imageUrl, {
      method: 'DELETE',
      headers: {
        Authorization: `Bearer ${token}`,
      },
    });
  } catch {
    // Best-effort cleanup
  }
}
