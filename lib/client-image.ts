"use client";

/**
 * Browser-side preparation for image uploads.
 *
 * Phones produce large photos (often 5-15 MB) and iPhones may hand over HEIC
 * files. Instead of rejecting those, the browser decodes the photo, scales it
 * down and re-encodes it as WebP (or JPEG as a fallback) before it is sent.
 * The server still validates and optimizes everything it receives.
 */

const SERVER_TYPES = new Set(["image/png", "image/jpeg", "image/webp"]);
const MAX_EDGE = 2400;
const PASS_THROUGH_BYTES = 1.5 * 1024 * 1024;
const MAX_UPLOAD_BYTES = 7.5 * 1024 * 1024;

export class ImagePreparationError extends Error {}

function isHeic(file: File) {
  return (
    /image\/hei[cf]/i.test(file.type) || /\.(heic|heif)$/i.test(file.name)
  );
}

export function looksLikeImage(file: File) {
  return (
    file.type.startsWith("image/") ||
    /\.(jpe?g|png|webp|heic|heif|gif|bmp|avif)$/i.test(file.name)
  );
}

async function decode(file: File): Promise<ImageBitmap | HTMLImageElement> {
  if (typeof createImageBitmap === "function") {
    try {
      return await createImageBitmap(file, { imageOrientation: "from-image" });
    } catch {
      // Fall through to <img>, which some browsers decode more formats with.
    }
  }

  const url = URL.createObjectURL(file);
  try {
    const img = new Image();
    img.decoding = "async";
    img.src = url;
    await img.decode();
    return img;
  } finally {
    URL.revokeObjectURL(url);
  }
}

function canvasToBlob(
  canvas: HTMLCanvasElement,
  type: string,
  quality: number,
): Promise<Blob | null> {
  return new Promise((resolve) => canvas.toBlob(resolve, type, quality));
}

/**
 * Returns a file the server accepts (PNG, JPEG or WebP, under the size limit).
 * Throws ImagePreparationError with a user-facing English message otherwise.
 */
export async function prepareImageForUpload(file: File): Promise<File> {
  if (!looksLikeImage(file)) {
    throw new ImagePreparationError("This file is not an image");
  }

  if (SERVER_TYPES.has(file.type) && file.size <= PASS_THROUGH_BYTES) {
    return file;
  }

  let source: ImageBitmap | HTMLImageElement;
  try {
    source = await decode(file);
  } catch {
    if (isHeic(file)) {
      throw new ImagePreparationError(
        "This browser cannot open HEIC photos. Upload from the phone, or save the photo as JPEG first",
      );
    }
    throw new ImagePreparationError("The image could not be opened");
  }

  const width = "naturalWidth" in source ? source.naturalWidth : source.width;
  const height = "naturalHeight" in source ? source.naturalHeight : source.height;
  if (!width || !height) {
    throw new ImagePreparationError("The image could not be opened");
  }

  const scale = Math.min(1, MAX_EDGE / Math.max(width, height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, Math.round(width * scale));
  canvas.height = Math.max(1, Math.round(height * scale));
  const context = canvas.getContext("2d");
  if (!context) throw new ImagePreparationError("The image could not be opened");
  context.imageSmoothingQuality = "high";
  context.drawImage(source, 0, 0, canvas.width, canvas.height);
  if ("close" in source) source.close();

  const baseName = file.name.replace(/\.[^.]+$/, "") || "image";
  for (const quality of [0.88, 0.78, 0.65]) {
    const webp = await canvasToBlob(canvas, "image/webp", quality);
    const blob =
      webp && webp.type === "image/webp"
        ? webp
        : await canvasToBlob(canvas, "image/jpeg", quality);
    if (!blob) break;
    if (blob.size <= MAX_UPLOAD_BYTES) {
      const extension = blob.type === "image/webp" ? "webp" : "jpg";
      return new File([blob], `${baseName}.${extension}`, { type: blob.type });
    }
  }

  throw new ImagePreparationError("Image must be smaller than 8 MB");
}
