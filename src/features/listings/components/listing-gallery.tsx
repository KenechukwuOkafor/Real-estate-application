/* eslint-disable @next/next/no-img-element */
"use client";

import { useRef, useState } from "react";

type ListingGalleryProps = {
  images: Array<{ id: string; url: string | null }>;
  title: string;
};

/** Where each photo sits in the desktop mosaic, by how many it shows. */
const MOSAIC: Record<number, string[]> = {
  1: ["md:col-span-4 md:row-span-2"],
  2: ["md:col-span-2 md:row-span-2", "md:col-span-2 md:row-span-2"],
  3: ["md:col-span-3 md:row-span-2", "", ""],
  5: ["md:col-span-2 md:row-span-2", "", "", "", ""],
};

/**
 * The photographs, first on the page: they are what a seeker came to see.
 *
 * One set of <img> elements for both layouts — a swipeable strip on a phone, a
 * mosaic on a desktop — so no photo is downloaded twice. Everything after the
 * first is lazy, which on a phone means a photo costs data only when swiped to.
 */
export function ListingGallery({ images, title }: ListingGalleryProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [index, setIndex] = useState(0);
  const [isOpen, setIsOpen] = useState(false);
  const total = images.length;

  if (total === 0) {
    return (
      <div className="-mx-4 flex aspect-[4/3] items-center justify-center bg-sunken-strong text-base text-subtle md:mx-0 md:aspect-[3/1] md:rounded-card">
        Photos unavailable
      </div>
    );
  }

  // Four has no tidy mosaic, so it shows three and the button offers the rest.
  const shown = total >= 5 ? 5 : total === 4 ? 3 : total;
  const cells = MOSAIC[shown];

  function openAll() {
    setIsOpen(true);
    dialogRef.current?.showModal();
  }

  return (
    <div className="relative -mx-4 md:mx-0">
      <ul
        aria-label={`Photos of ${title}`}
        className="flex snap-x snap-mandatory overflow-x-auto [scrollbar-width:none] md:grid md:h-[clamp(20rem,38vw,30rem)] md:grid-cols-4 md:grid-rows-2 md:gap-2 md:overflow-hidden md:rounded-card"
        onScroll={(event) => {
          const strip = event.currentTarget;
          setIndex(Math.round(strip.scrollLeft / strip.clientWidth));
        }}
      >
        {images.map((image, position) => (
          <li
            className={`aspect-[4/3] w-full shrink-0 snap-center md:aspect-auto md:min-h-0 ${
              position < shown ? cells[position] : "md:hidden"
            }`}
            key={image.id}
          >
            <button
              aria-label={`View photo ${position + 1} of ${total}`}
              className="block h-full w-full bg-track focus-visible:outline-3 focus-visible:-outline-offset-3 focus-visible:outline-action"
              onClick={openAll}
              type="button"
            >
              <img
                alt={`${title}, photo ${position + 1}`}
                className="h-full w-full object-cover"
                fetchPriority={position === 0 ? "high" : "auto"}
                loading={position === 0 ? "eager" : "lazy"}
                src={image.url ?? undefined}
              />
            </button>
          </li>
        ))}
      </ul>

      {total > 1 ? (
        <>
          <span
            aria-hidden="true"
            className="pointer-events-none absolute bottom-3 right-3 rounded-full bg-black/65 px-3 py-1 text-sm font-medium text-white md:hidden"
          >
            {index + 1} / {total}
          </span>
          <button
            className="absolute bottom-4 right-4 hidden h-11 items-center rounded-control bg-paper px-4 text-sm font-semibold text-ink shadow-raised hover:bg-sunken md:flex"
            onClick={openAll}
            type="button"
          >
            Show all {total} photos
          </button>
        </>
      ) : null}

      <dialog
        aria-label={`All photos of ${title}`}
        className="m-0 h-dvh max-h-none w-full max-w-none bg-paper text-ink"
        onClose={() => setIsOpen(false)}
        ref={dialogRef}
      >
        <div className="sticky top-0 flex items-center justify-between border-b border-line bg-paper px-4 py-2">
          <p className="text-base font-semibold">
            {total} {total === 1 ? "photo" : "photos"}
          </p>
          <button
            className="h-11 rounded-control px-3 text-base font-medium hover:bg-sunken-strong"
            onClick={() => dialogRef.current?.close()}
            type="button"
          >
            Close
          </button>
        </div>
        {isOpen ? (
          <div className="mx-auto flex max-w-4xl flex-col gap-3 py-3 md:px-6">
            {images.map((image, position) => (
              <img
                alt={`${title}, photo ${position + 1}`}
                className="w-full"
                key={image.id}
                loading="lazy"
                src={image.url ?? undefined}
              />
            ))}
          </div>
        ) : null}
      </dialog>
    </div>
  );
}
