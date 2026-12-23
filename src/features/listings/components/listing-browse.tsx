import { ActiveListingFilters } from "@/features/listings/components/active-listing-filters";
import { ListingFeed } from "@/features/listings/components/listing-feed";
import { ListingFilterBar } from "@/features/listings/components/listing-filter-bar";
import { ListingSortSelect } from "@/features/listings/components/listing-sort-select";
import { PlatformTrustLine } from "@/features/listings/components/platform-trust-line";
import { CURRENT_MARKET } from "@/features/listings/market";
import { buildListingSearchQuery } from "@/features/listings/search-params";
import type {
  ListingListFilters,
  ListingListItem,
  ListingListResult,
} from "@/features/listings/types";

type ListingBrowseProps = {
  activeFilterCount: number;
  areas: string[];
  fallbackListings: ListingListItem[];
  filters: ListingListFilters;
  /** The page's own heading level: the home page has a hero h1 above this. */
  headingLevel: "h1" | "h2";
  pathname: string;
  result: ListingListResult;
};

/**
 * Search, filters and results. The home page and /listings both render this,
 * so a seeker learns it once and there is one browse experience to maintain.
 */
export function ListingBrowse({
  activeFilterCount,
  areas,
  fallbackListings,
  filters,
  headingLevel: Heading,
  pathname,
  result,
}: ListingBrowseProps) {
  const count = result.items.length;

  return (
    <div className="flex flex-col gap-4">
      <ListingFilterBar areas={areas} />
      <PlatformTrustLine />

      <div className="mt-1 flex items-center justify-between gap-4 md:mt-4">
        <div className="min-w-0">
          <Heading className="truncate text-xl font-semibold tracking-tight text-ink md:text-2xl">
            Rentals in {filters.area ?? filters.city ?? CURRENT_MARKET}
          </Heading>
          {/*
            "20+" when there is another page. The API returns no total, and the
            first page's length stated as a total was simply wrong.
          */}
          <p className="text-sm text-subtle">
            {count}
            {result.hasMore ? "+" : ""} {count === 1 ? "place" : "places"}
          </p>
        </div>
        <ListingSortSelect sort={filters.sort} />
      </div>

      <ActiveListingFilters filters={filters} pathname={pathname} />

      <ListingFeed
        fallbackListings={fallbackListings}
        hasActiveFilters={activeFilterCount > 0}
        initialCursor={result.nextCursor}
        initialHasMore={result.hasMore}
        initialItems={result.items}
        query={buildListingSearchQuery(filters)}
      />
    </div>
  );
}
