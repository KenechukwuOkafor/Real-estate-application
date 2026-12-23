/* eslint-disable @next/next/no-img-element */
import Link from "next/link";

import {
  buildListingHref,
  formatPriceNaira,
  formatPropertyType,
} from "@/features/listings/format";
import {
  formatListingTypeLine,
  formatPriceTerm,
} from "@/features/listings/rental-duration";
import { SaveListingButton } from "@/features/listings/components/save-listing-button";
import type { ListingListItem } from "@/features/listings/types";

type ListingCardProps = {
  /** Above the fold: fetch the photo now instead of lazily. */
  isPriority?: boolean;
  listing: ListingListItem;
};

export function ListingCard({ isPriority = false, listing }: ListingCardProps) {
  return (
    <article className="group relative">
      <div className="relative aspect-[4/3] overflow-hidden rounded-card bg-track">
        {listing.coverImageUrl ? (
          <img
            alt=""
            className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.03] motion-reduce:transition-none"
            fetchPriority={isPriority ? "high" : "auto"}
            loading={isPriority ? "eager" : "lazy"}
            src={listing.coverImageUrl}
          />
        ) : (
          <div
            aria-hidden="true"
            className="flex h-full items-center justify-center bg-(image:--gradient-placeholder) text-sm text-subtle"
          >
            Photo unavailable
          </div>
        )}

        <div className="absolute right-3 top-3">
          <SaveListingButton
            listingPublicId={listing.publicId}
            listingTitle={listing.title}
          />
        </div>
      </div>

      <div className="flex flex-col gap-0.5 pt-3">
        <p className="text-lg text-ink">
          <span className="font-bold tracking-tight">
            {formatPriceNaira(listing.priceNaira)}
          </span>{" "}
          <span className="text-base text-subtle">
            {formatPriceTerm(listing.rentalDuration, listing.subletMonths)}
          </span>
        </p>

        <h3 className="truncate text-base font-medium text-ink">
          {listing.title}
        </h3>

        <p className="text-base text-subtle">
          {formatListingTypeLine(
            formatPropertyType(listing.propertyType),
            listing.rentalDuration,
          )}{" "}
          · {listing.bathrooms} {listing.bathrooms === 1 ? "bath" : "baths"} ·{" "}
          {listing.area}
        </p>

        {/*
          The card's trust slot is deliberately empty.

          It held a "Verified" badge, which rendered on every card: the public
          feed only ever contains listings from verified agents, because
          verification gates both submission (canSubmitListing is
          `isVerified && hasQuota`) and visibility (the agent_profiles embed is
          inner, and only verified profiles are publicly readable). A signal
          that always fires carries no information, and a badge is read as a
          differentiator whether or not it is one.

          The claim now lives in PlatformTrustLine, where it is a true
          statement about Ruvo rather than a claim about this listing.

          Left empty rather than backfilled. Putting a weak signal here — agent
          tenure from verified_at, say — spends the slot just as surely as a
          constant one did. It is reserved for something that varies with an
          agent's conduct, such as whether they have completed an inspection
          before. That needs a SECURITY DEFINER aggregate in the shape of 0025:
          inspection_requests has no anon grants at all, so a signed-out seeker
          can currently read nothing about it.
        */}
      </div>

      {/*
        Stretched link rather than wrapping the whole card in an <a>: the save
        control sits inside the card and must not be swallowed by the link.
      */}
      <Link
        aria-label={listing.title}
        className="absolute inset-0 z-0 rounded-card"
        href={buildListingHref(listing.slug, listing.publicId)}
      />
    </article>
  );
}
