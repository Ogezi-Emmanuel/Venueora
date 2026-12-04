const MAX_IMAGE_DATA_URL_LENGTH = 260_000;
const MAX_DIMENSION = 960;

/**
 * Compresses an uploaded image File into a JPEG data URL sized safely below
 * Firestore's 300 KB imageUrl rule limit.
 */
export async function compressVenueImageFile(file: File): Promise<string> {
  if (!file.type.startsWith('image/')) {
    throw new Error('Please choose a valid image file (PNG, JPG, or WebP).');
  }
  if (file.size > 15 * 1024 * 1024) {
    throw new Error('Image file must be smaller than 15 MB.');
  }

  const objectUrl = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error('Could not decode the selected image file.'));
      el.src = objectUrl;
    });

    const scale = Math.min(1, MAX_DIMENSION / Math.max(img.width, img.height, 1));
    let width = Math.max(1, Math.round(img.width * scale));
    let height = Math.max(1, Math.round(img.height * scale));

    const canvas = document.createElement('canvas');
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      throw new Error('Your browser could not process the uploaded image.');
    }

    const attemptEncode = (w: number, h: number, quality: number): string => {
      canvas.width = w;
      canvas.height = h;
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, w, h);
      ctx.drawImage(img, 0, 0, w, h);
      return canvas.toDataURL('image/jpeg', quality);
    };

    const qualities = [0.78, 0.66, 0.54, 0.42];
    for (const q of qualities) {
      const encoded = attemptEncode(width, height, q);
      if (encoded.length <= MAX_IMAGE_DATA_URL_LENGTH) {
        return encoded;
      }
    }

    // One final smaller pass for unusually dense images
    width = Math.max(1, Math.round(width * 0.72));
    height = Math.max(1, Math.round(height * 0.72));
    const compact = attemptEncode(width, height, 0.5);
    if (compact.length <= MAX_IMAGE_DATA_URL_LENGTH) {
      return compact;
    }

    throw new Error('The image could not be compressed under 260 KB. Try a smaller photo or an image URL.');
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}
