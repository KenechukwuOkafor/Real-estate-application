"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

import {
  PhotoUploadError,
  uploadListingPhotos,
} from "@/features/agents/listing-draft/photos";
import { PHOTO_TYPES, preparePhoto } from "@/features/agents/prepare-photo";
import { FALLBACK_ERROR_COPY } from "@/features/errors/error-copy";

/**
 * Add photos to a listing that already exists.
 *
 * Choosing them is the whole action. It used to be choose, then notice a second
 * button and press that too, and leaving in between lost them silently.
 */
export function ListingImagesForm({ listingId }: { listingId: string }) {
  const router = useRouter();
  const [status, setStatus] = useState<string | null>(null);
  const [isBusy, setIsBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function onChoose(files: File[]) {
    if (files.length === 0) return;

    setIsBusy(true);
    setError(null);
    setStatus("Getting photos ready…");

    const photos: Array<{ blob: Blob; id: string }> = [];
    for (const file of files) {
      const blob = await preparePhoto(file);
      if (blob) photos.push({ blob, id: crypto.randomUUID() });
    }
    const unreadable = files.length - photos.length;

    try {
      if (photos.length > 0) {
        await uploadListingPhotos({
          listingId,
          onProgress: (done) => setStatus(`Sending photos: ${done} of ${photos.length}…`),
          photos,
          uploaded: new Map(),
        });
        router.refresh();
      }
      setStatus(
        photos.length > 0
          ? `${photos.length} ${photos.length === 1 ? "photo" : "photos"} added.`
          : null,
      );
      if (unreadable > 0) {
        setError(`${unreadable} could not be opened. Try JPG or PNG.`);
      }
    } catch (cause) {
      setStatus(null);
      setError(cause instanceof PhotoUploadError ? cause.message : FALLBACK_ERROR_COPY);
    }

    setIsBusy(false);
  }

  return (
    <div className="flex flex-col gap-2">
      <label
        className={`relative flex h-11 w-fit items-center rounded-control border border-line-strong bg-paper px-4 text-base font-medium text-ink has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-action ${
          isBusy ? "opacity-60" : "cursor-pointer hover:bg-sunken"
        }`}
      >
        Add photos
        <input
          accept={PHOTO_TYPES}
          className="sr-only"
          disabled={isBusy}
          multiple
          onChange={(event) => {
            const files = Array.from(event.target.files ?? []);
            event.target.value = "";
            void onChoose(files);
          }}
          type="file"
        />
      </label>
      <p aria-live="polite" className="text-base text-muted empty:hidden">
        {status}
      </p>
      {error ? <p className="text-base text-fix">{error}</p> : null}
    </div>
  );
}
