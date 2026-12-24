import "server-only";

import { DEFAULT_LISTINGS_LIMIT } from "@/features/listings/constants";
import { KNOWN_AREAS } from "@/features/listings/market";
import { areaChoices, deriveAreaSuggestions } from "@/features/listings/suggestions";
import { listRecentPublicListings } from "@/server/services/public-listings-service";

/**
 * Areas to offer an agent describing a place.
 *
 * A convenience, so it never stands between an agent and the form: if the
 * recent listings cannot be read, the known areas still can.
 */
export async function listAreaChoices() {
  const recent = await listRecentPublicListings(DEFAULT_LISTINGS_LIMIT).catch(() => null);

  return areaChoices(deriveAreaSuggestions(recent?.items ?? []), KNOWN_AREAS);
}
