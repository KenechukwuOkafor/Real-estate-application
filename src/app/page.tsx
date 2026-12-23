import type { Metadata } from "next";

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
      <div className="mx-auto w-full max-w-7xl px-4 py-4 md:px-6 md:py-8">
        {!isSignedIn ? (
          <section className="mb-4 md:mb-6 md:pt-6">
            <h1 className="text-3xl font-bold tracking-tight text-balance md:text-5xl">
              Find affordable properties in {CURRENT_MARKET}
            </h1>
            <p className="mt-2 max-w-xl text-base text-muted md:mt-3 md:text-lg">
              Every listing is reviewed before it goes live. Real prices upfront,
              and you can ask to visit from any listing.
            </p>
          </section>
        ) : null}

        <ListingBrowse
          {...browse}
          headingLevel={isSignedIn ? "h1" : "h2"}
          pathname="/"
        />

        {!isSignedIn ? (
          <section className="mt-14 border-t border-line pt-10 md:mt-20 md:pt-14">
            <h2 className="text-2xl font-bold tracking-tight md:text-3xl">
              How Ruvo works
            </h2>
            <ol className="mt-6 grid gap-7 md:grid-cols-3 md:gap-10">
              {STEPS.map((step, index) => (
                <li className="flex gap-4 md:flex-col" key={step.title}>
                  <span
                    aria-hidden="true"
                    className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-verified-surface text-base font-bold text-verified-strong"
                  >
                    {index + 1}
                  </span>
                  <div>
                    <h3 className="text-lg font-semibold">{step.title}</h3>
                    <p className="mt-1 text-base leading-7 text-muted">
                      {step.body}
                    </p>
                  </div>
                </li>
              ))}
            </ol>
          </section>
        ) : null}
      </div>
    </main>
  );
}
