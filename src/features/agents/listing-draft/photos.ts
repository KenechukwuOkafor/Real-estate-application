import { errorCopyForResponse, FALLBACK_ERROR_COPY } from "@/features/errors/error-copy";
import { createSupabaseBrowserClient } from "@/lib/db/supabase/browser";
import { reportError } from "@/lib/observability/sentry";

/** The Listings domain document's range. The server enforces both ends. */
export const MAX_LISTING_PHOTOS = 10;

/** What the bucket accepts (0016). Naming them also makes iOS hand over a JPEG. */
export const PHOTO_TYPES = "image/jpeg,image/png,image/webp";

const LONGEST_EDGE = 1600;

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
export async function preparePhoto(file: File): Promise<Blob | null> {
  const url = URL.createObjectURL(file);

  try {
    // An <img> rather than createImageBitmap: it turns a sideways phone photo
    // upright by itself, and older iPhones have it.
    const image = new Image();
    image.src = url;
    await image.decode();

    const scale = Math.min(
      1,
      LONGEST_EDGE / Math.max(image.naturalWidth, image.naturalHeight),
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

/** Thrown with a sentence that can be shown to the agent as it is. */
export class PhotoUploadError extends Error {}

const FAILED =
  "Some photos did not upload. Check your connection, then try again. Nothing is lost.";

type PhotoUpload = {
  listingId: string;
  onProgress?: (done: number) => void;
  photos: Array<{ blob: Blob; id: string }>;
  uploaded: Map<string, string>;
};

/**
 * Put photos in storage, then attach them to the listing in this order.
 *
 * `uploaded` remembers what already reached storage, so trying again on a bad
 * connection sends only what is missing. Nothing is attached until every photo
 * has arrived: attaching the ones that made it would let a dropped first photo
 * change which one becomes the cover.
 */
export async function uploadListingPhotos(input: PhotoUpload) {
  try {
    await sendAndAttach(input);
  } catch (cause) {
    if (cause instanceof PhotoUploadError) throw cause;

    // Not the network and not a refusal, so it is ours. Said out loud: a
    // missing setting once made every upload fail here, and a message about the
    // agent's connection is what kept it hidden.
    reportError(cause, { category: "unexpected", extra: { listingId: input.listingId } });
    throw new PhotoUploadError(FALLBACK_ERROR_COPY);
  }
}

async function sendAndAttach(input: PhotoUpload) {
  const { listingId, onProgress, photos, uploaded } = input;
  const missing = photos.filter((photo) => !uploaded.has(photo.id));
  const report = () =>
    onProgress?.(photos.filter((photo) => uploaded.has(photo.id)).length);

  report();

  if (missing.length > 0) {
    const response = await postJson(`/api/agent/listings/${listingId}/image-upload-urls`, {
      files: missing.map((photo) => ({
        contentType: photo.blob.type,
        fileName: `photo.${photo.blob.type.split("/")[1] ?? "jpg"}`,
      })),
    });
    const targets = (response as { data?: { bucket: string; uploads: Array<{ path: string; token: string }> } })
      .data;

    if (!targets) throw new PhotoUploadError(FAILED);

    const bucket = createSupabaseBrowserClient().storage.from(targets.bucket);
    const queue = missing.map((photo, index) => ({ photo, target: targets.uploads[index] }));

    // Three at a time. All ten at once on a weak connection makes every one of
    // them slow enough to time out.
    const worker = async () => {
      for (let next = queue.shift(); next; next = queue.shift()) {
        const { photo, target } = next;
        const result = await bucket
          .uploadToSignedUrl(target.path, target.token, photo.blob, {
            contentType: photo.blob.type,
          })
          .catch(() => ({ error: true }));

        if (!result.error) {
          uploaded.set(photo.id, target.path);
          report();
        }
      }
    };

    await Promise.all([worker(), worker(), worker()]);

    if (photos.some((photo) => !uploaded.has(photo.id))) {
      throw new PhotoUploadError(FAILED);
    }
  }

  await postJson(`/api/agent/listings/${listingId}/images`, {
    images: photos.map((photo, position) => ({
      position,
      storagePath: uploaded.get(photo.id),
    })),
  });
}

async function postJson(url: string, body: unknown): Promise<unknown> {
  const response = await fetch(url, {
    body: JSON.stringify(body),
    headers: { "Content-Type": "application/json" },
    method: "POST",
  }).catch(() => null);

  if (!response) throw new PhotoUploadError(FAILED);

  const payload = await response.json().catch(() => null);
  if (!response.ok) throw new PhotoUploadError(errorCopyForResponse(payload));

  return payload;
}
