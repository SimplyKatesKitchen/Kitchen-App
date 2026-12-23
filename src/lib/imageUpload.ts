export const MAX_RAW_IMAGE_BYTES = 15 * 1024 * 1024; // 15 MB raw file limit
export const MAX_MEDIA_DATA_URL_CHARS = 320_000; // Safely within Firestore 350k rule cap

export interface CompressedImageResult {
  dataUrl: string;
  width: number;
  height: number;
  sizeKB: number;
  format: 'webp' | 'jpeg';
}

export function deriveTitleFromFilename(filename: string): string {
  const withoutExt = filename.replace(/\.[^/.]+$/, '');
  const cleaned = withoutExt
    .replace(/[_-]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  if (!cleaned) return 'Kitchen Photo';
  return cleaned
    .split(' ')
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(' ')
    .slice(0, 120);
}

function loadImageElement(file: File): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const objectUrl = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      URL.revokeObjectURL(objectUrl);
      resolve(img);
    };
    img.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      reject(
        new Error(
          'Could not read this image file. Please try a JPG, PNG, or WebP photo.'
        )
      );
    };
    img.src = objectUrl;
  });
}

function renderScaledCanvas(
  img: HTMLImageElement,
  maxDimension: number
): { canvas: HTMLCanvasElement; width: number; height: number } {
  const naturalW = img.naturalWidth || img.width || 1;
  const naturalH = img.naturalHeight || img.height || 1;
  const scale = Math.min(1, maxDimension / Math.max(naturalW, naturalH));
  const width = Math.max(1, Math.round(naturalW * scale));
  const height = Math.max(1, Math.round(naturalH * scale));

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Image processing is not supported in this browser.');
  }
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(0, 0, width, height);
  ctx.drawImage(img, 0, 0, width, height);
  return { canvas, width, height };
}

export async function compressImageFile(
  file: File
): Promise<CompressedImageResult> {
  if (!file.type.startsWith('image/')) {
    throw new Error('Please choose an image file (JPG, PNG, or WebP).');
  }
  if (file.size > MAX_RAW_IMAGE_BYTES) {
    throw new Error('Image is too large (max 15 MB before optimization).');
  }

  const img = await loadImageElement(file);
  const dimensionSteps = [1280, 1024, 840, 680];
  const qualitySteps = [0.84, 0.74, 0.64, 0.54];

  for (const maxDim of dimensionSteps) {
    const { canvas, width, height } = renderScaledCanvas(img, maxDim);

    // Prefer WebP when supported by the browser canvas encoder
    for (const q of qualitySteps) {
      const webpUrl = canvas.toDataURL('image/webp', q);
      if (
        webpUrl.startsWith('data:image/webp;base64,') &&
        webpUrl.length <= MAX_MEDIA_DATA_URL_CHARS
      ) {
        return {
          dataUrl: webpUrl,
          width,
          height,
          sizeKB: Math.max(1, Math.round((webpUrl.length * 0.75) / 1024)),
          format: 'webp',
        };
      }
    }

    // Fallback to JPEG for maximum compatibility
    for (const q of qualitySteps) {
      const jpegUrl = canvas.toDataURL('image/jpeg', q);
      if (
        jpegUrl.startsWith('data:image/jpeg;base64,') &&
        jpegUrl.length <= MAX_MEDIA_DATA_URL_CHARS
      ) {
        return {
          dataUrl: jpegUrl,
          width,
          height,
          sizeKB: Math.max(1, Math.round((jpegUrl.length * 0.75) / 1024)),
          format: 'jpeg',
        };
      }
    }
  }

  throw new Error(
    'This photo could not be compressed small enough to upload. Please try a slightly smaller image.'
  );
}

export const MAX_AVATAR_DATA_URL_CHARS = 150_000; // Safely within Firestore 160k avatar rule cap

function renderSquareAvatarCanvas(
  img: HTMLImageElement,
  size: number
): HTMLCanvasElement {
  const naturalW = img.naturalWidth || img.width || 1;
  const naturalH = img.naturalHeight || img.height || 1;
  const side = Math.min(naturalW, naturalH);
  const sx = Math.max(0, Math.floor((naturalW - side) / 2));
  const sy = Math.max(0, Math.floor((naturalH - side) / 2));

  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Image processing is not supported in this browser.');
  }
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(0, 0, size, size);
  ctx.drawImage(img, sx, sy, side, side, 0, 0, size, size);
  return canvas;
}

export async function compressAvatarFile(
  file: File
): Promise<CompressedImageResult> {
  if (!file.type.startsWith('image/')) {
    throw new Error('Please choose a photo (JPG, PNG, or WebP).');
  }
  if (file.size > MAX_RAW_IMAGE_BYTES) {
    throw new Error('Photo is too large (max 15 MB before optimization).');
  }

  const img = await loadImageElement(file);
  const sizeSteps = [320, 256, 192];
  const qualitySteps = [0.84, 0.72, 0.6];

  for (const size of sizeSteps) {
    const canvas = renderSquareAvatarCanvas(img, size);

    for (const q of qualitySteps) {
      const webpUrl = canvas.toDataURL('image/webp', q);
      if (
        webpUrl.startsWith('data:image/webp;base64,') &&
        webpUrl.length <= MAX_AVATAR_DATA_URL_CHARS
      ) {
        return {
          dataUrl: webpUrl,
          width: size,
          height: size,
          sizeKB: Math.max(1, Math.round((webpUrl.length * 0.75) / 1024)),
          format: 'webp',
        };
      }
    }

    for (const q of qualitySteps) {
      const jpegUrl = canvas.toDataURL('image/jpeg', q);
      if (
        jpegUrl.startsWith('data:image/jpeg;base64,') &&
        jpegUrl.length <= MAX_AVATAR_DATA_URL_CHARS
      ) {
        return {
          dataUrl: jpegUrl,
          width: size,
          height: size,
          sizeKB: Math.max(1, Math.round((jpegUrl.length * 0.75) / 1024)),
          format: 'jpeg',
        };
      }
    }
  }

  throw new Error(
    'This profile photo could not be optimized small enough. Please choose a smaller image.'
  );
}

