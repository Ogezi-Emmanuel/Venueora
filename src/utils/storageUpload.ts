import { deleteObject, getDownloadURL, ref, uploadBytesResumable } from 'firebase/storage';
import { storage } from '../firebase';

export const MAX_GALLERY_PHOTOS = 10;
const MAX_INPUT_FILE_BYTES = 15 * 1024 * 1024;
const MAX_STORAGE_DIMENSION = 1600;
const DIRECT_PASSTHROUGH_MAX_BYTES = 1.2 * 1024 * 1024;

export interface UploadedVenuePhoto {
  downloadUrl: string;
  storagePath: string;
}

export interface UploadVenuePhotoOptions {
  file: File;
  ownerId: string;
  venueFolder: string;
  onProgress?: (percent: number) => void;
}

function sanitizeFileBaseName(name: string): string {
  const base = name.replace(/\.[^.]+$/, '').toLowerCase().replace(/[^a-z0-9]+/g, '-');
  const trimmed = base.replace(/^-+|-+$/g, '').slice(0, 40);
  return trimmed || 'venue-photo';
}

function getReadableStorageError(err: unknown): string {
  const code =
    typeof err === 'object' && err !== null && 'code' in err
      ? String((err as { code?: unknown }).code || '')
      : '';

  if (code === 'storage/unauthorized') {
    return 'Firebase Storage denied the upload. Ensure Firebase Storage is enabled and the project storage rules (storage.rules) are published in the Firebase Console.';
  }
  if (code === 'storage/bucket-not-found' || code === 'storage/project-not-found') {
    return 'Firebase Storage bucket is not initialized yet. Enable Storage in the Firebase Console and try uploading again.';
  }
  if (code === 'storage/canceled') {
    return 'Photo upload was canceled.';
  }
  if (code === 'storage/retry-limit-exceeded') {
    return 'Upload timed out due to network interruption. Please check your connection and retry.';
  }
  if (err instanceof Error && err.message) {
    return err.message;
  }
  return 'Could not upload photo to Firebase Storage.';
}

async function prepareImageBlobForStorage(
  file: File
): Promise<{ blob: Blob; contentType: string; extension: string }> {
  if (!file.type.startsWith('image/')) {
    throw new Error('Please choose a valid image file (PNG, JPG, or WebP).');
  }
  if (file.size > MAX_INPUT_FILE_BYTES) {
    throw new Error('Each photo must be smaller than 15 MB.');
  }

  const objectUrl = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error('Could not decode the selected image file.'));
      el.src = objectUrl;
    });

    const passthroughTypes = ['image/jpeg', 'image/png', 'image/webp'];
    if (
      img.width <= MAX_STORAGE_DIMENSION &&
      img.height <= MAX_STORAGE_DIMENSION &&
      file.size <= DIRECT_PASSTHROUGH_MAX_BYTES &&
      passthroughTypes.includes(file.type)
    ) {
      const ext = file.type === 'image/png' ? 'png' : file.type === 'image/webp' ? 'webp' : 'jpg';
      return { blob: file, contentType: file.type, extension: ext };
    }

    const scale = Math.min(1, MAX_STORAGE_DIMENSION / Math.max(img.width, img.height, 1));
    const width = Math.max(1, Math.round(img.width * scale));
    const height = Math.max(1, Math.round(img.height * scale));

    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      throw new Error('Your browser could not process the uploaded image.');
    }

    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, width, height);
    ctx.drawImage(img, 0, 0, width, height);

    const blob = await new Promise<Blob>((resolve, reject) => {
      canvas.toBlob(
        (result) => {
          if (result) {
            resolve(result);
          } else {
            reject(new Error('Could not encode image for upload.'));
          }
        },
        'image/jpeg',
        0.86
      );
    });

    return { blob, contentType: 'image/jpeg', extension: 'jpg' };
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}

export async function uploadVenuePhotoToStorage({
  file,
  ownerId,
  venueFolder,
  onProgress,
}: UploadVenuePhotoOptions): Promise<UploadedVenuePhoto> {
  const { blob, contentType, extension } = await prepareImageBlobForStorage(file);
  const safeOwner = ownerId.replace(/[^a-zA-Z0-9_-]/g, '') || 'owner';
  const safeFolder = venueFolder.replace(/[^a-zA-Z0-9_-]/g, '') || 'drafts';
  const safeName = sanitizeFileBaseName(file.name);
  const rand = Math.random().toString(36).slice(2, 8);
  const storagePath = `venues/${safeOwner}/${safeFolder}/${Date.now()}-${rand}-${safeName}.${extension}`;
  const fileRef = ref(storage, storagePath);

  return new Promise<UploadedVenuePhoto>((resolve, reject) => {
    const task = uploadBytesResumable(fileRef, blob, {
      contentType,
      cacheControl: 'public,max-age=31536000',
    });

    task.on(
      'state_changed',
      (snapshot) => {
        if (snapshot.totalBytes > 0 && onProgress) {
          onProgress(Math.round((snapshot.bytesTransferred / snapshot.totalBytes) * 100));
        }
      },
      (error) => {
        reject(new Error(getReadableStorageError(error)));
      },
      async () => {
        try {
          const downloadUrl = await getDownloadURL(task.snapshot.ref);
          onProgress?.(100);
          resolve({ downloadUrl, storagePath });
        } catch (err) {
          reject(new Error(getReadableStorageError(err)));
        }
      }
    );
  });
}

export function isFirebaseStorageUrl(url: string): boolean {
  return (
    url.startsWith('https://firebasestorage.googleapis.com/') ||
    url.includes('.firebasestorage.app')
  );
}

export async function deleteVenuePhotoFromStorage(url: string): Promise<void> {
  if (!isFirebaseStorageUrl(url)) return;
  try {
    const photoRef = ref(storage, url);
    await deleteObject(photoRef);
  } catch {
    // Non-fatal: object may already be removed or belongs to another reference
  }
}
