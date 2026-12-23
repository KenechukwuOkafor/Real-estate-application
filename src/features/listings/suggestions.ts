import type { ListingListItem } from "@/features/listings/types";

/**
 * Areas are free-text columns, not first-class entities, so there is no table
 * to read. Deriving them from listings that actually exist keeps the sheet
 * honest: it can only ever suggest an area a seeker can really find something
 * in. A hardcoded list would suggest empty areas.
 */
export function deriveAreaSuggestions(listings: ListingListItem[]) {
  return [...new Set(listings.map((listing) => listing.area.trim()))]
    .filter(Boolean)
    .sort((left, right) => left.localeCompare(right));
}

/**
 * What an agent is offered while typing an area.
 *
 * Unlike a seeker's filter, this may name an area with nothing in it yet: the
 * agent is about to put something there. A spelling already in use wins, so
 * "Hill Top" is not offered beside listings that say "Hilltop". This slows the
 * drift ADR-037 describes; it does not fix it, and any text is still accepted.
 */
export function areaChoices(inUse: string[], known: readonly string[]) {
  const seen = new Set<string>();

  return [...inUse, ...known]
    .filter((area) => {
      const key = area.toLowerCase().replace(/[^a-z0-9]/g, "");
      if (!key || seen.has(key)) return false;
      seen.add(key);
      return true;
    })
    .sort((left, right) => left.localeCompare(right));
}

export const PRICE_BANDS: Array<{
  label: string;
  maxPrice?: number;
  minPrice?: number;
}> = [
  { label: "Under ₦200,000", maxPrice: 200000 },
  { label: "₦200,000 – ₦500,000", maxPrice: 500000, minPrice: 200000 },
  { label: "₦500,000 and above", minPrice: 500000 },
];
