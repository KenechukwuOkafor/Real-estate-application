"use client";

/* eslint-disable @next/next/no-img-element */
import { MAX_LISTING_PHOTOS } from "@/features/agents/listing-draft/photos";
import { PHOTO_TYPES } from "@/features/agents/prepare-photo";
import { MINIMUM_LISTING_IMAGES } from "@/features/agents/submit-readiness";

export type PickedPhoto = { blob: Blob; id: string; url: string };

type PhotoPickerProps = {
  isPreparing: boolean;
  onAdd: (files: File[]) => void;
  onMakeCover: (id: string) => void;
  onRemove: (id: string) => void;
  photos: PickedPhoto[];
};

/**
 * Photos chosen but not sent yet.
 *
 * They stay on the phone until the listing is saved, because a photo needs a
 * listing to belong to and there is not one yet. The order here is the order
 * seekers see, and the first is the cover.
 */
export function PhotoPicker({
  isPreparing,
  onAdd,
  onMakeCover,
  onRemove,
  photos,
}: PhotoPickerProps) {
  const isFull = photos.length >= MAX_LISTING_PHOTOS;
  const missing = MINIMUM_LISTING_IMAGES - photos.length;

  const input = (
    <input
      accept={PHOTO_TYPES}
      className="sr-only"
      disabled={isPreparing}
      multiple
      onChange={(event) => {
        onAdd(Array.from(event.target.files ?? []));
        // So choosing the same photo again after removing it still registers.
        event.target.value = "";
      }}
      type="file"
    />
  );

  if (photos.length === 0) {
    return (
      <label className="relative flex min-h-64 cursor-pointer flex-col items-center justify-center gap-3 rounded-card border-2 border-dashed border-line-strong bg-sunken px-6 py-10 text-center hover:border-ink has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-action md:min-h-80">
        <CameraIcon />
        <span className="flex h-12 items-center rounded-control bg-action px-5 text-base font-semibold text-on-action">
          {isPreparing ? "Getting photos ready…" : "Add photos"}
        </span>
        <span className="max-w-[40ch] text-base text-muted">
          Start with the room itself, then the kitchen, bathroom and outside.
        </span>
        {input}
      </label>
    );
  }

  return (
    <div>
      <p aria-live="polite" className="text-base text-muted">
        {isPreparing
          ? "Getting photos ready…"
          : missing > 0
            ? `${photos.length} added. ${missing} more before it can go for review.`
            : `${photos.length} of ${MAX_LISTING_PHOTOS} photos.`}
      </p>
      <ul className="mt-3 grid grid-cols-2 gap-3 md:grid-cols-3 2xl:grid-cols-4">
        {photos.map((photo, index) => (
          <li
            className="relative aspect-[4/3] overflow-hidden rounded-tile bg-track"
            key={photo.id}
          >
            <img
              alt={`Photo ${index + 1}`}
              className="h-full w-full object-cover"
              src={photo.url}
            />
            {index === 0 ? (
              <span className="absolute bottom-2 left-2 flex h-8 items-center rounded-full bg-ink px-3 text-sm font-medium text-on-action">
                Cover
              </span>
            ) : (
              <button
                aria-label={`Make photo ${index + 1} the cover`}
                className="absolute bottom-1 left-1 flex h-10 items-center rounded-full bg-paper/95 px-3 text-sm font-medium text-ink shadow-lifted hover:bg-paper"
                onClick={() => onMakeCover(photo.id)}
                type="button"
              >
                Make cover
              </button>
            )}
            <button
              aria-label={`Remove photo ${index + 1}`}
              className="absolute right-1 top-1 flex h-10 w-10 items-center justify-center rounded-full bg-paper/95 text-ink shadow-lifted hover:bg-paper"
              onClick={() => onRemove(photo.id)}
              type="button"
            >
              <svg
                aria-hidden="true"
                className="h-5 w-5"
                fill="none"
                stroke="currentColor"
                strokeWidth={2}
                viewBox="0 0 24 24"
              >
                <path d="m6 6 12 12M18 6 6 18" strokeLinecap="round" />
              </svg>
            </button>
          </li>
        ))}
        {isFull ? null : (
          <li>
            <label className="relative flex aspect-[4/3] cursor-pointer flex-col items-center justify-center gap-1 rounded-tile border-2 border-dashed border-line-strong text-base font-medium text-body hover:border-ink has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-action">
              <span aria-hidden="true" className="text-2xl leading-none">
                +
              </span>
              Add more
              {input}
            </label>
          </li>
        )}
      </ul>
    </div>
  );
}

function CameraIcon() {
  return (
    <svg
      aria-hidden="true"
      className="h-10 w-10 text-muted"
      fill="none"
      stroke="currentColor"
      strokeLinecap="round"
      strokeLinejoin="round"
      strokeWidth={1.5}
      viewBox="0 0 24 24"
    >
      <path d="M4 8h3l1.5-2.5h7L17 8h3a1 1 0 0 1 1 1v9a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V9a1 1 0 0 1 1-1Z" />
      <circle cx="12" cy="13" r="3.5" />
    </svg>
  );
}
