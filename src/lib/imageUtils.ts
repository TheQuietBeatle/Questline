export const ALLOWED_IMAGE_TYPES = [
  'image/png',
  'image/jpeg',
  'image/webp',
  'image/gif',
] as const;

export const ALLOWED_PDF_TYPE = 'application/pdf' as const;

export type AllowedImageMime = (typeof ALLOWED_IMAGE_TYPES)[number];
export type AllowedTranscribeMime = AllowedImageMime | typeof ALLOWED_PDF_TYPE;

export const MAX_IMAGE_BYTES = 6 * 1024 * 1024; // 6 MB decoded limit
export const MAX_PDF_BYTES = 10 * 1024 * 1024; // 10 MB decoded limit
const COMPRESS_THRESHOLD_BYTES = 4.2 * 1024 * 1024;
const MAX_DIMENSION = 2400;

export function isAllowedImageType(mime: string): mime is AllowedImageMime {
  return (ALLOWED_IMAGE_TYPES as readonly string[]).includes(mime);
}

export function isPdfFile(file: File): boolean {
  if (file.type === ALLOWED_PDF_TYPE) return true;
  if (!file.type && file.name.toLowerCase().endsWith('.pdf')) return true;
  return false;
}

export function validateImageFile(file: File): string | null {
  if (!isAllowedImageType(file.type)) {
    return `Unsupported file type (${file.type || 'unknown'}). Upload a PNG, JPG, WebP, or GIF image.`;
  }
  // Allow larger source files up to 15 MB if we can compress them on the client
  if (file.size > 15 * 1024 * 1024) {
    return 'Image is too large. Please upload an image under 15 MB.';
  }
  return null;
}

export function validateTranscribeFile(file: File): string | null {
  if (isPdfFile(file)) {
    if (file.size === 0) return 'This PDF file appears to be empty.';
    if (file.size > MAX_PDF_BYTES) {
      return 'PDF is too large. Please upload a PDF up to 10 MB.';
    }
    return null;
  }
  if (!isAllowedImageType(file.type)) {
    return `Unsupported file type (${file.type || 'unknown'}). Upload a PNG, JPG, WebP, GIF, or PDF.`;
  }
  if (file.size > 15 * 1024 * 1024) {
    return 'Image is too large. Please upload an image under 15 MB.';
  }
  return null;
}

export function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function readAsDataUrl(file: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        resolve(reader.result);
      } else {
        reject(new Error('Could not read image data.'));
      }
    };
    reader.onerror = () => reject(new Error('Failed to read image file.'));
    reader.readAsDataURL(file);
  });
}

function loadImageElement(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('Could not decode image.'));
    img.src = src;
  });
}

function stripDataUrlPrefix(dataUrl: string): string {
  const commaIdx = dataUrl.indexOf(',');
  return commaIdx === -1 ? dataUrl : dataUrl.slice(commaIdx + 1);
}

function estimateBase64Bytes(base64: string): number {
  const padding = base64.endsWith('==') ? 2 : base64.endsWith('=') ? 1 : 0;
  return Math.floor((base64.length * 3) / 4) - padding;
}

export async function prepareImagePayload(file: File): Promise<{
  base64: string;
  mimeType: AllowedImageMime;
}> {
  const validationError = validateImageFile(file);
  if (validationError) {
    throw new Error(validationError);
  }

  const mimeType: AllowedImageMime = file.type as AllowedImageMime;
  const rawDataUrl = await readAsDataUrl(file);

  // Fast path: crisp original image within size limits
  if (file.size <= COMPRESS_THRESHOLD_BYTES) {
    return {
      base64: stripDataUrlPrefix(rawDataUrl),
      mimeType,
    };
  }

  // Animated GIFs cannot be meaningfully downscaled via a single canvas frame
  if (mimeType === 'image/gif') {
    if (file.size > MAX_IMAGE_BYTES) {
      throw new Error('GIF exceeds the 6 MB upload limit. Please use a smaller image or PNG/JPG screenshot.');
    }
    return {
      base64: stripDataUrlPrefix(rawDataUrl),
      mimeType,
    };
  }

  // Downscale oversized photos/screenshots while preserving sharp text legibility
  const img = await loadImageElement(rawDataUrl);
  const longest = Math.max(img.naturalWidth, img.naturalHeight);
  const scale = longest > MAX_DIMENSION ? MAX_DIMENSION / longest : 1;
  const targetW = Math.max(1, Math.round(img.naturalWidth * scale));
  const targetH = Math.max(1, Math.round(img.naturalHeight * scale));

  const canvas = document.createElement('canvas');
  canvas.width = targetW;
  canvas.height = targetH;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Unable to process this image in the browser.');
  }
  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(0, 0, targetW, targetH);
  ctx.drawImage(img, 0, 0, targetW, targetH);

  // Prefer JPEG for large files to stay comfortably under the 6 MB limit
  let outMime: AllowedImageMime = 'image/jpeg';
  let outDataUrl = canvas.toDataURL('image/jpeg', 0.9);
  let base64 = stripDataUrlPrefix(outDataUrl);

  if (estimateBase64Bytes(base64) > MAX_IMAGE_BYTES) {
    outDataUrl = canvas.toDataURL('image/jpeg', 0.78);
    base64 = stripDataUrlPrefix(outDataUrl);
  }

  if (estimateBase64Bytes(base64) > MAX_IMAGE_BYTES) {
    throw new Error('Compressed image still exceeds 6 MB. Try cropping the image first.');
  }

  return { base64, mimeType: outMime };
}

export async function prepareTranscribePayload(file: File): Promise<{
  base64: string;
  mimeType: AllowedTranscribeMime;
  kind: 'image' | 'pdf';
}> {
  if (isPdfFile(file)) {
    const err = validateTranscribeFile(file);
    if (err) throw new Error(err);
    const dataUrl = await readAsDataUrl(file);
    const base64 = stripDataUrlPrefix(dataUrl);
    if (estimateBase64Bytes(base64) > MAX_PDF_BYTES) {
      throw new Error('PDF exceeds the 10 MB upload limit.');
    }
    return { base64, mimeType: ALLOWED_PDF_TYPE, kind: 'pdf' };
  }

  const { base64, mimeType } = await prepareImagePayload(file);
  return { base64, mimeType, kind: 'image' };
}
