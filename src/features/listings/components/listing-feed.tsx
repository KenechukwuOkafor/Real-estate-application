"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef } from "react";

import { ListingGrid } from "@/features/listings/components/listing-grid";
import { useListingFeed } from "@/features/listings/hooks/use-listing-feed";
import { CURRENT_MARKET } from "@/features/listings/market";
import type { ListingListItem } from "@/features/listings/types";

type ListingFeedProps = {
  /**
   * Recent listings to offer when the filters matched nothing. Empty unless
   * the server already knows the filtered result came back empty, so the
   * extra query only runs for the seeker who has actually hit a dead end.
   */
  fallbackListings?: ListingListItem[];
  hasActiveFilters: boolean;
  initialCursor: string | null;
  initialHasMore: boolean;
  initialItems: ListingListItem[];
  query: string;
};

export function ListingFeed({
  fallbackListings = [],
  hasActiveFilters,
  initialCursor,
  initialHasMore,
  initialItems,
  query,
}: ListingFeedProps) {
  const pathname = usePathname();
  const { error, hasMore, isLoading, items, loadMore } = useListingFeed({
    initialCursor,
    initialHasMore,
    initialItems,
    pathname,
    query,
  });
  const sentinelRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const sentinel = sentinelRef.current;

    if (!sentinel || !hasMore) {
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting) {
          void loadMore();
        }
      },
      { rootMargin: "400px" },
    );

    observer.observe(sentinel);

    return () => {
      observer.disconnect();
    };
  }, [hasMore, loadMore]);

  if (items.length === 0) {
    return (
      <div className="flex flex-col gap-6">
        <div className="rounded-card bg-sunken px-6 py-12 text-center">
          {hasActiveFilters ? (
            <>
              <p className="text-lg font-semibold text-ink">
                No listings match these filters.
              </p>
              <p className="mt-1 text-base text-muted">
                Try widening your budget or choosing another area.
              </p>
              <Link
                className="mt-5 inline-flex h-12 items-center rounded-control bg-action px-5 text-base font-semibold text-on-action hover:bg-action-hover"
                href={pathname}
              >
                Clear filters
              </Link>
            </>
          ) : (
            <>
              <p className="text-lg font-semibold text-ink">
                No listings available yet.
              </p>
              <p className="mt-1 text-base text-muted">
                New listings appear here once agents publish them.
              </p>
            </>
          )}
        </div>

        {/*
          Never a dead end. A reset the seeker has to choose is still a blank
          screen until they choose it, so the way out is shown alongside real
          listings rather than described.

          "Recently added" and not "nearby": area is free text with no notion
          of adjacency, so proximity would be invented. Recency is a fact.
        */}
        {fallbackListings.length > 0 ? (
          <section>
            <h2 className="text-xl font-semibold tracking-tight text-ink">
              Recently added in {CURRENT_MARKET}
            </h2>
            <div className="mt-4">
              <ListingGrid listings={fallbackListings} />
            </div>
          </section>
        ) : null}
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-6">
      <ListingGrid eagerCount={1} listings={items} />

      <div ref={sentinelRef} />

      {isLoading ? (
        <p className="text-center text-base text-muted">Loading more listings…</p>
      ) : null}

      {error ? (
        <div className="text-center">
          <p className="text-base text-muted">{error}</p>
          <button
            className="mt-3 h-11 rounded-control border border-line-strong bg-paper px-4 text-base font-medium text-ink hover:bg-sunken"
            onClick={() => void loadMore()}
            type="button"
          >
            Try again
          </button>
        </div>
      ) : null}

      {!hasMore && !isLoading ? (
        <div className="pt-4 text-center">
          <p className="text-base text-muted">
            That is all {items.length}{" "}
            {items.length === 1 ? "listing" : "listings"}
            {hasActiveFilters ? " matching these filters" : ` in ${CURRENT_MARKET}`}.
          </p>
          {hasActiveFilters ? (
            <Link
              className="mt-3 inline-flex h-11 items-center rounded-control border border-line-strong bg-paper px-4 text-base font-medium text-ink hover:bg-sunken"
              href={pathname}
            >
              Clear filters to see more
            </Link>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}
