import "server-only";

import {
  DEFAULT_LISTINGS_LIMIT,
  EMPTY_STATE_FALLBACK_LIMIT,
} from "@/features/listings/constants";
import { parseListingListFilters } from "@/features/listings/parsers";
import {
  countActiveFilters,
  toSearchParams,
} from "@/features/listings/search-params";
import { deriveAreaSuggestions } from "@/features/listings/suggestions";
import {
  listPublicListings,
  listRecentPublicListings,
} from "@/server/services/public-listings-service";

/**
 * Everything a browse page shows.
 *
 * A filtered request also reads the recent, unfiltered listings, in parallel.
 * The area suggestions have to come from those: derived from the filtered
 * result, choosing one area removed every other from the list, and a search
 * that matched nothing offered no areas at all. The same rows are the empty
 * state's way out, so the dead end costs no further query. An unfiltered
 * request still pays for one.
 */
export async function loadListingBrowse(
  searchParams: Record<string, string | string[] | undefined>,
) {
  const params = toSearchParams(searchParams);
  const filters = parseListingListFilters(params);
  const activeFilterCount = countActiveFilters(params);

  const [result, recent] = await Promise.all([
    listPublicListings(filters),
    activeFilterCount > 0
      ? listRecentPublicListings(DEFAULT_LISTINGS_LIMIT)
      : null,
  ]);

  return {
    activeFilterCount,
    areas: deriveAreaSuggestions(recent?.items ?? result.items),
    fallbackListings:
      recent && result.items.length === 0
        ? recent.items.slice(0, EMPTY_STATE_FALLBACK_LIMIT)
        : [],
    filters,
    result,
  };
}
