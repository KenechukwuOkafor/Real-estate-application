import { errorCopyForResponse, FALLBACK_ERROR_COPY } from "@/features/errors/error-copy";
import { createSupabaseBrowserClient } from "@/lib/db/supabase/browser";
import { reportError } from "@/lib/observability/sentry";

/** The Listings domain document's range. The server enforces both ends. */
export const MAX_LISTING_PHOTOS = 10;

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
