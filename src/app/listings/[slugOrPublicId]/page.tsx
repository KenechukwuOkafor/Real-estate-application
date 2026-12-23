import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";

import { RequestInspectionForm } from "@/features/listings/components/request-inspection-form";
import { ListingActionBar } from "@/features/listings/components/listing-action-bar";
import { ListingGallery } from "@/features/listings/components/listing-gallery";
import { SaveListingButton } from "@/features/listings/components/save-listing-button";
import { ShareListingButton } from "@/features/listings/components/share-listing-button";
import { ListingViewTracker } from "@/features/listings/components/listings-view-tracker";
import {
  formatAmenity,
  formatPriceNaira,
  formatPropertyType,
} from "@/features/listings/format";
import {
  formatListingTypeLine,
  formatPriceTerm,
  formatRentalDuration,
  formatRentalPriceHeading,
} from "@/features/listings/rental-duration";
import { ListingGrid } from "@/features/listings/components/listing-grid";
import {
  getListingAbsence,
  getPublicListing,
  listRecentPublicListings,
} from "@/server/services/public-listings-service";

export const dynamic = "force-dynamic";

type ListingDetailPageProps = {
  params: Promise<{
    slugOrPublicId: string;
  }>;
};

export async function generateMetadata({
  params,
}: ListingDetailPageProps): Promise<Metadata> {
  const listing = await getPublicListing((await params).slugOrPublicId);

  if (!listing) {
    const absence = await getListingAbsence((await params).slugOrPublicId);

    // Named rather than left as the generic not-found title, because this is
    // the string a seeker sees in their tab and in a link preview when they
    // re-share the URL. `noindex` because there is nothing here to find: the
    // page exists to answer one person who already had the link.
    return absence
      ? {
          robots: { follow: true, index: false },
          title: `${absence.title} — no longer available | Ruvo`,
        }
      : { title: "Listing Not Found | Ruvo" };
  }

  return {
    // The duration belongs here as much as on the page. This string is the
    // link preview a seeker sees before they open anything, and a bare price on
    // a six-month sublet reads as a year's rent — the same misreading the
    // hardcoded label produced, in the one place a listing is seen out of
    // context.
    description: `${listing.area}, ${listing.city}. ${formatPriceNaira(
      listing.priceNaira,
    )} ${formatRentalDuration(listing.rentalDuration, listing.subletMonths)} on Ruvo.`,
    openGraph: {
      images: listing.images[0]?.url ? [listing.images[0].url] : [],
      title: listing.title,
      url: listing.share.canonicalUrl,
    },
    title: `${listing.title} | Ruvo`,
  };
}

export default async function ListingDetailPage({
  params,
}: ListingDetailPageProps) {
  const identifier = (await params).slugOrPublicId;
  const listing = await getPublicListing(identifier);

  if (!listing) {
    // Only now, on the path that already came back empty. See getListingAbsence.
    const absence = await getListingAbsence(identifier);

    if (absence) {
      const alternatives = await listRecentPublicListings(3);
      return (
        <ListingAbsence absence={absence} alternatives={alternatives.items} />
      );
    }

    notFound();
  }

  const price = formatPriceNaira(listing.priceNaira);
  const duration = formatPriceTerm(
    listing.rentalDuration,
    listing.subletMonths,
  );
  const facts = [
    formatListingTypeLine(
      formatPropertyType(listing.propertyType),
      listing.rentalDuration,
    ),
    // "2 Bedroom" already says how many; a self contain or a shop does not.
    ...(listing.propertyType.endsWith("_bedroom")
      ? []
      : [
          `${listing.bedrooms} ${listing.bedrooms === 1 ? "bedroom" : "bedrooms"}`,
        ]),
    `${listing.bathrooms} ${listing.bathrooms === 1 ? "bathroom" : "bathrooms"}`,
  ];

  return (
    <main className="flex-1 bg-ground pb-28 text-ink lg:pb-16">
      <ListingViewTracker publicId={listing.publicId} />

      <div className="mx-auto w-full max-w-6xl px-4 md:px-6">
        <div className="flex items-center justify-between gap-2 py-2">
          <Link
            className="-ml-2 flex h-11 items-center gap-1.5 rounded-control px-2 text-base font-medium hover:bg-sunken-strong"
            href="/listings"
          >
            <span aria-hidden="true">←</span> All places
          </Link>
          <div className="flex items-center">
            <ShareListingButton
              title={listing.title}
              url={listing.share.canonicalUrl}
            />
            <SaveListingButton
              listingPublicId={listing.publicId}
              listingTitle={listing.title}
            />
          </div>
        </div>

        <ListingGallery images={listing.images} title={listing.title} />

        <div className="mt-6 grid gap-10 lg:mt-8 lg:grid-cols-[minmax(0,1fr)_22rem] lg:gap-16">
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-balance md:text-4xl">
              {listing.title}
            </h1>
            <p className="mt-1 text-base text-muted md:text-lg">
              {listing.area}, {listing.city}, {listing.state}
            </p>
            <p className="mt-4 text-2xl font-bold tracking-tight lg:hidden">
              {price}{" "}
              <span className="text-base font-normal tracking-normal text-subtle">
                {duration}
              </span>
            </p>
            <ul className="mt-4 flex flex-wrap gap-2">
              {facts.map((fact) => (
                <li
                  className="rounded-full bg-sunken-strong px-4 py-2 text-base font-medium"
                  key={fact}
                >
                  {fact}
                </li>
              ))}
            </ul>

            <section className="mt-8 border-t border-line pt-8">
              <h2 className="text-xl font-semibold tracking-tight">
                About this place
              </h2>
              <p className="mt-3 max-w-[65ch] whitespace-pre-line text-base leading-7 text-body">
                {listing.description}
              </p>
            </section>

            {listing.amenities.length > 0 ? (
              <section className="mt-8 border-t border-line pt-8">
                <h2 className="text-xl font-semibold tracking-tight">
                  What it has
                </h2>
                <ul className="mt-4 grid grid-cols-2 gap-x-6 gap-y-3 text-base text-body md:grid-cols-3">
                  {listing.amenities.map((amenity) => (
                    <li className="flex items-start gap-2.5" key={amenity}>
                      <Tick />
                      {formatAmenity(amenity)}
                    </li>
                  ))}
                </ul>
              </section>
            ) : null}

            <section className="mt-8 border-t border-line pt-8">
              <h2 className="text-xl font-semibold tracking-tight">
                Listed by {listing.agent.displayName}
              </h2>
              <ul className="mt-4 flex flex-col gap-3 text-base leading-6 text-body">
                {/*
                  Two claims, kept apart, because two different things were
                  checked: the agent's documents and this listing. Neither says
                  anyone from Ruvo visited, because nobody did.
                */}
                {listing.agent.isVerified ? (
                  <li className="flex items-start gap-2.5">
                    <Tick />
                    <span>
                      <strong className="font-semibold text-ink">
                        Verified agent.
                      </strong>{" "}
                      We reviewed their documents before they could list.
                    </span>
                  </li>
                ) : null}
                <li className="flex items-start gap-2.5">
                  <Tick />
                  <span>
                    <strong className="font-semibold text-ink">
                      Reviewed listing.
                    </strong>{" "}
                    A moderator approved it before it went live.
                  </span>
                </li>
              </ul>
              <p className="mt-5 rounded-tile bg-attention-surface px-4 py-3 text-base leading-6 text-attention-ink">
                Visit in person before you pay anyone.
              </p>
            </section>
          </div>

          <aside>
            <div
              className="scroll-mt-4 rounded-card border border-line p-5 shadow-raised lg:sticky lg:top-6"
              id="request-inspection"
            >
              <div className="mb-5 hidden border-b border-line pb-5 lg:block">
                <p className="text-sm text-subtle">
                  {formatRentalPriceHeading(listing.rentalDuration)}
                </p>
                <p className="text-3xl font-bold tracking-tight">
                  {price}{" "}
                  <span className="text-base font-normal tracking-normal text-subtle">
                    {duration}
                  </span>
                </p>
              </div>
              <RequestInspectionForm listingId={listing.id} />
            </div>
          </aside>
        </div>
      </div>

      <ListingActionBar
        duration={duration}
        price={price}
        targetId="request-inspection"
      />
    </main>
  );
}

function Tick() {
  return (
    <svg
      aria-hidden="true"
      className="mt-0.5 h-5 w-5 shrink-0 text-verified"
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      viewBox="0 0 24 24"
    >
      <path d="m5 12.5 4.5 4.5L19 7.5" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

/**
 * A listing that is gone, said out loud.
 *
 * WHAT THIS REPLACES: notFound(). A seeker who saved a listing, or was sent
 * the link by a friend, got the same blank 404 as somebody who mistyped a URL.
 * The system knew the answer and showed nothing — the same failure as a
 * silently-expired inspection request, and answered the same way.
 *
 * THE TWO REASONS ARE NOT MERGED, because they are different news. A taken
 * property may free up — student lets turn over annually — so it is worth
 * asking the agent about, and the copy says so. A removed one is not coming
 * back and pretending otherwise wastes the seeker's message.
 *
 * NO PRICE, NO DESCRIPTION, NO PHOTOGRAPHS, and that is a deliberate limit
 * rather than an oversight. listing_absence_notice returns four columns; the
 * storage policy still grants image reads on approved listings only, so there
 * is nothing to sign here and the page does not ask. An archived listing may
 * have been removed BECAUSE its price or its photographs were wrong, and a
 * tombstone is the last place to keep serving them.
 */
function ListingAbsence({
  absence,
  alternatives,
}: {
  absence: { area: string; city: string; reason: "taken" | "removed"; title: string };
  alternatives: Awaited<ReturnType<typeof listRecentPublicListings>>["items"];
}) {
  const taken = absence.reason === "taken";

  return (
    <main className="flex-1 bg-ground px-4 pb-16 pt-2 text-ink md:px-6">
      <div className="mx-auto flex w-full max-w-6xl flex-col gap-6">
        <Link
          className="-ml-2 flex h-11 items-center gap-1.5 self-start rounded-control px-2 text-base font-medium hover:bg-sunken-strong"
          href="/listings"
        >
          <span aria-hidden="true">←</span> All places
        </Link>

        <section className="rounded-card bg-sunken p-6 md:p-10">
          <p className="text-base font-medium text-muted">
            {taken ? "No longer available" : "No longer listed"}
          </p>
          {/*
            The title, so the seeker can be certain this is the place they
            saved rather than wondering whether the link was wrong after all.
            Identifying it is the entire job of the four columns we return.
          */}
          <h1 className="mt-1 text-2xl font-bold tracking-tight md:text-4xl">
            {absence.title}
          </h1>
          <p className="mt-1 text-base text-muted">
            {absence.area}, {absence.city}
          </p>

          <p className="mt-5 max-w-[65ch] text-base leading-7 text-body">
            {taken
              ? "This place has been taken, so it is not accepting inspection requests at the moment. Student lets usually come free again at the end of the year, so it may reappear here."
              : "This listing has been removed by the agent and is not coming back. The property may be listed again later under a new listing."}
          </p>
        </section>

        {alternatives.length > 0 ? (
          <section className="flex flex-col gap-4">
            {/*
              Recent, not "similar". `area` is free text with no notion of
              adjacency, so nearby listings would be invented rather than
              computed — the same limit the empty search state records.
            */}
            <h2 className="text-xl font-semibold tracking-tight">
              Recently added
            </h2>
            <ListingGrid listings={alternatives} />
          </section>
        ) : null}
      </div>
    </main>
  );
}
