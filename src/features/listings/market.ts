/**
 * Where Ruvo is open today.
 *
 * Nsukka is where Ruvo starts, not what it is: expansion is planned (see the
 * product vision). So no copy writes a town down; it reads the current one from
 * here. The headline says "in Nsukka" rather than "near you" because Ruvo does
 * not know where the visitor is.
 *
 * Changing this is not how a second town launches. Areas are still free text,
 * and ADR-037 requires that fixed first.
 */
export const CURRENT_MARKET = "Nsukka";

/** The state the current town is in. Set with the town, never typed by an agent. */
export const CURRENT_STATE = "Enugu";

/**
 * Areas of the current town, from the Listings domain document. Offered to
 * agents as suggestions only: areas are free text until ADR-037 is resolved.
 */
export const KNOWN_AREAS = [
  "Hilltop",
  "Behind Flat",
  "Beach",
  "Odenigbo",
  "Ihe/Owerre",
] as const;
