import type { ListingListFilters } from "@/features/listings/types";

type SearchParamRecord = Record<string, string | string[] | undefined>;

export function toSearchParams(input: SearchParamRecord): URLSearchParams {
  const searchParams = new URLSearchParams();

  for (const [key, value] of Object.entries(input)) {
    if (typeof value === "string") {
      searchParams.set(key, value);
      continue;
    }

    if (Array.isArray(value) && value[0]) {
      searchParams.set(key, value[0]);
    }
  }

  return searchParams;
}

const ACTIVE_FILTER_KEYS = [
  "area",
  "bedrooms",
  "city",
  "maxPrice",
  "minPrice",
  "propertyType",
  "rentalDuration",
  "state",
] as const;

/**
 * Counts filters the seeker has actually applied.
 *
 * Reads the raw query string rather than the parsed filters, because a parsed
 * numeric 0 (`bedrooms=0`, `minPrice=0`) is falsy and would be misread as "no
 * filter applied" — which previously made /listings and / disagree about the
 * same URL.
 */
export function countActiveFilters(searchParams: URLSearchParams) {
  return ACTIVE_FILTER_KEYS.filter((key) => searchParams.get(key)).length;
}

/** What a seeker can set from the filter bar. Empty string means "any". */
export type ListingFilterDraft = {
  area: string;
  bedrooms: string;
  maxPrice: string;
  minPrice: string;
  propertyType: string;
  rentalDuration: string;
};

export function readFilterDraft(searchParams: URLSearchParams): ListingFilterDraft {
  return {
    area: searchParams.get("area") ?? "",
    bedrooms: searchParams.get("bedrooms") ?? "",
    maxPrice: searchParams.get("maxPrice") ?? "",
    minPrice: searchParams.get("minPrice") ?? "",
    propertyType: searchParams.get("propertyType") ?? "",
    rentalDuration: searchParams.get("rentalDuration") ?? "",
  };
}

/**
 * The next query string after a filter change.
 *
 * Always drops the cursor: it points into the previous result set, and keeping
 * it would start the new one part-way through. Parameters the change does not
 * mention (sort, city) survive.
 */
export function updateFilterQuery(
  current: URLSearchParams,
  changes: Record<string, string | undefined>,
) {
  const next = new URLSearchParams(current.toString());

  for (const [key, value] of Object.entries(changes)) {
    if (value) {
      next.set(key, value);
    } else {
      next.delete(key);
    }
  }

  const min = next.get("minPrice");
  const max = next.get("maxPrice");

  // A budget typed the wrong way round matches nothing, and an empty page is a
  // poor way to say so. The intent is unambiguous.
  if (min && max && Number(min) > Number(max)) {
    next.set("minPrice", max);
    next.set("maxPrice", min);
  }

  next.delete("cursor");
  return next.toString();
}

export function buildListingSearchQuery(
  filters: ListingListFilters,
  overrides?: Partial<ListingListFilters>,
) {
  const finalFilters = { ...filters, ...overrides };
  const searchParams = new URLSearchParams();

  if (finalFilters.area) {
    searchParams.set("area", finalFilters.area);
  }

  if (typeof finalFilters.bedrooms === "number") {
    searchParams.set("bedrooms", String(finalFilters.bedrooms));
  }

  if (finalFilters.city) {
    searchParams.set("city", finalFilters.city);
  }

  if (finalFilters.cursor) {
    searchParams.set("cursor", finalFilters.cursor);
  }

  if (finalFilters.limit) {
    searchParams.set("limit", String(finalFilters.limit));
  }

  if (typeof finalFilters.maxPrice === "number") {
    searchParams.set("maxPrice", String(finalFilters.maxPrice));
  }

  if (typeof finalFilters.minPrice === "number") {
    searchParams.set("minPrice", String(finalFilters.minPrice));
  }

  if (finalFilters.propertyType) {
    searchParams.set("propertyType", finalFilters.propertyType);
  }

  if (finalFilters.rentalDuration) {
    searchParams.set("rentalDuration", finalFilters.rentalDuration);
  }

  if (finalFilters.sort) {
    searchParams.set("sort", finalFilters.sort);
  }

  if (finalFilters.state) {
    searchParams.set("state", finalFilters.state);
  }

  return searchParams.toString();
}
