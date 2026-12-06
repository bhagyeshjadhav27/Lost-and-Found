import { getDownloadURL, ref, uploadBytesResumable } from 'firebase/storage';
import { storage } from './firebase';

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

  if (file.size > MAX_IMAGE_SIZE_BYTES) {
    return {
      valid: false,
      error: 'Image exceeds the 5 MB size limit. Please choose a smaller photo.',
    };
  }

  return { valid: true };
}

export async function uploadItemImage(
  file: File,
  userId: string,
  onProgress?: (percent: number) => void
): Promise<string> {
  if (!storage) {
    throw new Error('Firebase Storage is not configured.');
  }

  const validation = validateItemImageFile(file);
  if (!validation.valid) {
    throw new Error(validation.error);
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
        if (error.code === 'storage/unauthorized') {
          reject(new Error('Storage permission denied. Please verify you are signed in and Storage rules are deployed.'));
        } else if (error.code === 'storage/canceled') {
          reject(new Error('Image upload was canceled.'));
        } else if (error.code === 'storage/unknown' || error.code === 'storage/bucket-not-found') {
          reject(new Error('Firebase Storage is not enabled yet in Firebase Console. Open Storage -> Get Started and publish storage.rules.'));
        } else {
          reject(new Error(error.message || 'Failed to upload image to Firebase Storage.'));
        }
      },
      async () => {
        try {
          const url = await getDownloadURL(task.snapshot.ref);
          resolve(url);
        } catch (err) {
          reject(
            err instanceof Error
              ? err
              : new Error('Image uploaded, but failed to retrieve download URL.')
          );
        }
      }
    );
  });
}
