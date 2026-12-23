import type { Metadata } from "next";

import { ListingBrowse } from "@/features/listings/components/listing-browse";
import { CURRENT_MARKET } from "@/features/listings/market";
import { loadListingBrowse } from "@/server/services/listing-browse-service";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: `Rentals in ${CURRENT_MARKET} | Ruvo`,
  // An agent is verified; a listing is reviewed and approved. Do not merge the
  // two into "verified listings".
  description:
    `Browse rental listings in ${CURRENT_MARKET}. Every listing is reviewed and approved before going live.`,
};

type ListingsPageProps = {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

export default async function ListingsPage({ searchParams }: ListingsPageProps) {
  const browse = await loadListingBrowse(await searchParams);

  return (
    <main className="flex-1 bg-ground text-ink">
      <div className="mx-auto w-full max-w-7xl px-4 py-4 md:px-6 md:py-8">
        <ListingBrowse {...browse} headingLevel="h1" pathname="/listings" />
      </div>
    </main>
  );
}
