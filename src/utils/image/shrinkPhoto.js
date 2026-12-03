// A phone photo is 3–5 MB and 4000px wide. The model reading its text sees
// at most about 1600px anyway, so it is shrunk on the device first: less to
// upload on a mobile connection, and fewer image tokens to pay for.
export const MAX_PHOTO_SIDE = 1600;
const JPEG_QUALITY = 0.85;

// The size to draw a width × height photo at: its long side at most `max`,
// never enlarged, proportions kept.
export function shrunkSize(width, height, max = MAX_PHOTO_SIDE) {
  const scale = Math.min(1, max / Math.max(width, height));
  return { width: Math.round(width * scale), height: Math.round(height * scale) };
}

// The photo as a JPEG no larger than MAX_PHOTO_SIDE, or the file as it came
// when the browser cannot decode it (the API then says which types it takes).
export async function shrinkPhoto(file) {
  let bitmap;
  try {
    // imageOrientation: a portrait iPhone photo is stored sideways
    bitmap = await createImageBitmap(file, { imageOrientation: "from-image" });
  } catch {
    return file;
  }
  const { width, height } = shrunkSize(bitmap.width, bitmap.height);
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  canvas.getContext("2d").drawImage(bitmap, 0, 0, width, height);
  bitmap.close?.();
  const blob = await new Promise((resolve) => canvas.toBlob(resolve, "image/jpeg", JPEG_QUALITY));
  return blob || file;
}
