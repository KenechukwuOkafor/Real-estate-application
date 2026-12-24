/* eslint-disable @next/next/no-img-element */

/** An agent's listing is recognised by its photo long before its title. */
export function ListingThumbnail({
  className,
  url,
}: {
  className: string;
  url: string | null;
}) {
  if (url) {
    return (
      <img
        alt=""
        className={`shrink-0 rounded-tile bg-track object-cover ${className}`}
        loading="lazy"
        src={url}
      />
    );
  }

  return (
    <span
      className={`flex shrink-0 items-center justify-center rounded-tile bg-sunken-strong text-center text-xs text-subtle ${className}`}
    >
      No photo
    </span>
  );
}
