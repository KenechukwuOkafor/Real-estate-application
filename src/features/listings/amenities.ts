/**
 * The amenities an agent can tick, in the order a seeker asks about them.
 *
 * Stored as keys, not sentences, and free-form in the database (no enum), so
 * this list can grow without a migration. It replaces a comma-separated text
 * box, where "prepaid meter", "pre-paid" and "prepaid_meter" were three
 * amenities. formatAmenity turns a key into words.
 */
export const COMMON_AMENITIES = [
  "water",
  "prepaid_meter",
  "security",
  "gated",
  "near_campus",
  "tiled_floor",
  "pop_ceiling",
  "wardrobe",
  "fitted_kitchen",
  "balcony",
  "parking",
  "generator",
] as const;

/** The list plus anything already on the listing, so editing never drops one. */
export function amenityOptions(selected: string[]) {
  return [
    ...COMMON_AMENITIES,
    ...selected.filter(
      (key) => !(COMMON_AMENITIES as readonly string[]).includes(key),
    ),
  ];
}
