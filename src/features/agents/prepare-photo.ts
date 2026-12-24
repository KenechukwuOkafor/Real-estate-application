/** What the buckets accept (0016, 0039). Naming them also makes iOS hand over a JPEG. */
export const PHOTO_TYPES = "image/jpeg,image/png,image/webp";

const LISTING_EDGE = 1600;

/**
 * Shrink a photo on the phone, before it costs the agent any data.
 *
 * A phone camera writes 3 to 8 MB a photo and ten of those is a day's bundle.
 * 1600px is more than a listing page usually draws. Redrawing also drops the
 * metadata, which on most phones includes where the photo was taken.
 *
 * Returns null when the photo cannot be opened. It is never sent as it was: a
 * file this browser cannot draw is one a seeker's cannot either, and it would
 * carry its location with it.
 */
export async function preparePhoto(
  file: File,
  longestEdge = LISTING_EDGE,
): Promise<Blob | null> {
  const url = URL.createObjectURL(file);

  try {
    // An <img> rather than createImageBitmap: it turns a sideways phone photo
    // upright by itself, and older iPhones have it.
    const image = new Image();
    image.src = url;
    await image.decode();

    const scale = Math.min(
      1,
      longestEdge / Math.max(image.naturalWidth, image.naturalHeight),
    );
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(image.naturalWidth * scale);
    canvas.height = Math.round(image.naturalHeight * scale);
    canvas.getContext("2d")?.drawImage(image, 0, 0, canvas.width, canvas.height);

    const encode = (type: string) =>
      new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, type, 0.82));

    // Safari cannot write WebP and silently returns a PNG, which is larger than
    // the photo it came from. The type of the result is the only way to tell.
    const webp = await encode("image/webp");
    return webp?.type === "image/webp" ? webp : await encode("image/jpeg");
  } catch {
    return null;
  } finally {
    URL.revokeObjectURL(url);
  }
}
