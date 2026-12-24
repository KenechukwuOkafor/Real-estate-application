import type { Metadata } from "next";

import { HomeFooter } from "@/features/home/components/home-footer";
import { ListYourPlaceButton } from "@/features/home/components/list-your-place-button";
import { ListingBrowse } from "@/features/listings/components/listing-browse";
import { CURRENT_MARKET } from "@/features/listings/market";
import { getAuthContext } from "@/lib/auth/clerk";
import { loadListingBrowse } from "@/server/services/listing-browse-service";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: `Ruvo — Reviewed rentals in ${CURRENT_MARKET}`,
  description:
    `Browse rentals in ${CURRENT_MARKET}. Every listing is reviewed before publishing.`,
};

type HomePageProps = {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

/** Each step describes behaviour that exists. Nothing here is a promise. */
const STEPS = [
  {
    body: "A moderator reviews every listing before it goes live, and the price is always shown.",
    title: "Browse reviewed places",
  },
  {
    body: "Send a request from any listing. The agent has 48 hours to answer, and a chat opens for that place.",
    title: "Ask to see it",
  },
  {
    body: "Visit in person before you pay anyone. If it is not right, keep looking.",
    title: "Visit, then decide",
  },
];

export default async function HomePage({ searchParams }: HomePageProps) {
  const [browse, authState] = await Promise.all([
    loadListingBrowse(await searchParams),
    getAuthContext(),
  ]);
  const isSignedIn = Boolean(authState.userId);

  return (
    <main className="flex-1 bg-ground text-ink">
      <div className="w-full px-page py-4 md:py-8">
        {!isSignedIn ? (
          <section className="mb-5 md:mb-8 md:pt-8">
            <p className="inline-flex items-center gap-2 rounded-full bg-verified-surface px-3 py-1 text-sm font-medium text-verified-strong">
              <span
                aria-hidden="true"
                className="h-1.5 w-1.5 rounded-full bg-verified-fill"
              />
              Reviewed by a person before it goes live
            </p>
            <h1 className="mt-3 max-w-4xl text-[2rem] leading-[1.05] font-semibold tracking-[-0.035em] text-balance md:mt-5 md:text-6xl lg:text-7xl">
              Find affordable properties in {CURRENT_MARKET}
            </h1>
            <p className="mt-3 max-w-xl text-base text-muted md:mt-5 md:text-xl md:leading-8">
              Real prices upfront, and you can ask to visit from any listing.
            </p>
          </section>
        ) : null}

        <ListingBrowse
          {...browse}
          headingLevel={isSignedIn ? "h1" : "h2"}
          pathname="/"
        />

        {!isSignedIn ? (
          <>
            <section className="mt-16 border-t border-line pt-12 md:mt-24 md:pt-16">
              <p className="text-sm font-medium text-subtle">How Ruvo works</p>
              <h2 className="mt-2 max-w-2xl text-3xl leading-tight font-semibold tracking-[-0.03em] text-balance md:text-5xl">
                See it yourself before you pay anyone.
              </h2>
              <ol className="mt-8 grid gap-8 md:mt-12 md:grid-cols-3 md:gap-10">
                {STEPS.map((step, index) => (
                  <li className="border-t border-line-strong pt-5" key={step.title}>
                    <span
                      aria-hidden="true"
                      className="text-sm font-medium tabular-nums text-verified"
                    >
                      0{index + 1}
                    </span>
                    <h3 className="mt-2 text-xl font-semibold tracking-tight">
                      {step.title}
                    </h3>
                    <p className="mt-2 max-w-sm text-base leading-7 text-muted">
                      {step.body}
                    </p>
                  </li>
                ))}
              </ol>
            </section>

            <section className="mt-16 flex flex-col gap-6 rounded-hero bg-sunken px-6 py-8 md:mt-24 md:flex-row md:items-center md:justify-between md:px-12 md:py-12">
              <div>
                <h2 className="text-2xl font-semibold tracking-[-0.02em] md:text-4xl">
                  Have a place to rent out?
                </h2>
                <p className="mt-2 max-w-xl text-base text-muted md:text-lg">
                  Ruvo reviews every agent first, then every listing. Seekers
                  send you a request and a chat opens for that place.
                </p>
              </div>
              <ListYourPlaceButton />
            </section>

            <HomeFooter />
          </>
        ) : null}
      </div>
    </main>
  );
}
