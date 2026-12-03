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
// when the browser cannot decode or redraw it (the API then says which types
// it takes, and how large).
export async function shrinkPhoto(file) {
  let bitmap;
  try {
    // imageOrientation: a portrait iPhone photo is stored sideways
    bitmap = await createImageBitmap(file, { imageOrientation: "from-image" });
    const { width, height } = shrunkSize(bitmap.width, bitmap.height);
    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
    // getContext gives null when iOS is short of memory: drawImage then throws
    const context = canvas.getContext("2d");
    // JPEG has no transparency, and a transparent pixel would come out black:
    // dark text on a transparent PNG would be black on black
    context.fillStyle = "white";
    context.fillRect(0, 0, width, height);
    context.drawImage(bitmap, 0, 0, width, height);
    const blob = await new Promise((resolve) => canvas.toBlob(resolve, "image/jpeg", JPEG_QUALITY));
    return blob || file;
  } catch {
    return file;
  } finally {
    bitmap?.close?.();
  }
}
