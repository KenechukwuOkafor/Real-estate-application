import {
  formatPriceNaira,
  formatPropertyType,
} from "@/features/listings/format";
import { formatPriceTerm } from "@/features/listings/rental-duration";
import type { RentalDuration } from "@/features/listings/rental-duration";

/**
 * What an agent has told us about a listing so far.
 *
 * Shared by adding and editing. Nothing is pre-chosen: the old form opened with
 * ₦250,000, one bedroom, yearly and two amenities already filled in, so an
 * agent in a hurry could send a moderator facts nobody had stated. Empty means
 * "not said yet", and the step will ask.
 */
export type ListingDraft = {
  amenities: string[];
  area: string;
  bathrooms: number;
  description: string;
  /** Digits only. A string, because an emptied field is not a zero. */
  price: string;
  propertyType: string;
  rentalDuration: RentalDuration | "";
  /** Digits only, and only meaningful for a sublet. */
  subletMonths: string;
  title: string;
};

export const EMPTY_DRAFT: ListingDraft = {
  amenities: [],
  area: "",
  bathrooms: 1,
  description: "",
  price: "",
  propertyType: "",
  rentalDuration: "",
  subletMonths: "",
  title: "",
};

/** The draft for a listing that already exists, for the edit form. */
export function draftFromListing(listing: {
  amenities: string[];
  area: string;
  bathrooms: number;
  description: string;
  priceNaira: number;
  propertyType: string;
  rentalDuration: RentalDuration;
  subletMonths: number | null;
  title: string;
}): ListingDraft {
  return {
    amenities: listing.amenities,
    area: listing.area,
    bathrooms: listing.bathrooms,
    description: listing.description,
    price: String(listing.priceNaira),
    propertyType: listing.propertyType,
    rentalDuration: listing.rentalDuration,
    subletMonths: listing.subletMonths === null ? "" : String(listing.subletMonths),
    title: listing.title,
  };
}

/**
 * Bedrooms follow from the property type, so the form never asks.
 *
 * "2 bedroom" with a bedroom count of 3 was a listing the old form could
 * produce, and a self-contain with anything but one is refused by the database.
 */
const BEDROOMS: Readonly<Record<string, number>> = {
  "1_bedroom": 1,
  "2_bedroom": 2,
  "3_bedroom": 3,
  lodge_room: 1,
  self_contain: 1,
  shop: 0,
};

export function bedroomsFor(propertyType: string) {
  return BEDROOMS[propertyType] ?? 1;
}

/** A self-contain has exactly one bathroom (0001), so there is nothing to ask. */
export function asksBathrooms(propertyType: string) {
  return propertyType !== "" && propertyType !== "self_contain";
}

export function digitsOnly(value: string) {
  return value.replace(/\D/g, "").replace(/^0+(?=\d)/, "");
}

/** "250000" → "250,000". Commas while typing are how a missing zero is seen. */
export function groupDigits(digits: string) {
  return digits.replace(/\B(?=(\d{3})+(?!\d))/g, ",");
}

export function suggestedTitle(draft: ListingDraft) {
  const area = draft.area.trim();

  return draft.propertyType && area
    ? `${formatPropertyType(draft.propertyType)} in ${area}`
    : null;
}

/** "₦250,000 per year", or null until both halves have been said. */
export function priceLine(draft: ListingDraft) {
  if (!draft.price || !draft.rentalDuration) return null;

  return `${formatPriceNaira(Number(draft.price))} ${formatPriceTerm(
    draft.rentalDuration,
    draft.subletMonths ? Number(draft.subletMonths) : null,
  )}`;
}

/** The request body. City, state and coordinates are left for the server. */
export function draftToBody(draft: ListingDraft) {
  return {
    amenities: draft.amenities,
    area: draft.area.trim(),
    bathrooms: asksBathrooms(draft.propertyType) ? draft.bathrooms : 1,
    bedrooms: bedroomsFor(draft.propertyType),
    description: draft.description.trim(),
    priceNaira: Number(draft.price || 0),
    propertyType: draft.propertyType,
    rentalDuration: draft.rentalDuration,
    /**
     * The duration and its month count travel together, always. Null rather
     * than omitted when this is not a sublet, so the server sees a stated
     * choice; the CHECK constraint refuses a month count on anything else.
     */
    subletMonths:
      draft.rentalDuration === "sublet" ? Number(draft.subletMonths || 0) : null,
    title: draft.title.trim(),
  };
}

export const STEPS = ["photos", "place", "price", "describe", "check"] as const;
export type Step = (typeof STEPS)[number];

export function parseStep(value: string | null): Step {
  return (STEPS as readonly string[]).includes(value ?? "")
    ? (value as Step)
    : "photos";
}

/**
 * What a step still needs, keyed by field, in the words shown under it.
 *
 * The server checks all of this again and is the authority. This exists so an
 * agent hears about the price while looking at the price, not four screens on.
 */
export function stepProblems(step: Step, draft: ListingDraft) {
  const problems: Record<string, string> = {};

  if (step === "place") {
    if (!draft.propertyType) problems.propertyType = "Choose what kind of place it is.";
    if (!draft.area.trim()) problems.area = "Add the area it is in.";
  }

  if (step === "price") {
    if (!Number(draft.price)) problems.priceNaira = "Add the rent.";
    if (!draft.rentalDuration) problems.rentalDuration = "Choose what the rent covers.";
    if (draft.rentalDuration === "sublet" && !Number(draft.subletMonths)) {
      problems.subletMonths = "Add how many months the sublet runs.";
    }
  }

  if (step === "describe") {
    if (!draft.title.trim()) problems.title = "Give it a title.";
    if (!draft.description.trim()) problems.description = "Add a short description.";
  }

  return problems;
}

/** The first step that still needs something, or null when all of it is said. */
export function firstUnfinishedStep(draft: ListingDraft): Step | null {
  return STEPS.find((step) => Object.keys(stepProblems(step, draft)).length > 0) ?? null;
}

/** Which step owns a field the server complained about. */
export function stepForField(field: string): Step {
  if (["priceNaira", "rentalDuration", "subletMonths"].includes(field)) return "price";
  if (["title", "description", "amenities"].includes(field)) return "describe";
  return "place";
}

/**
 * Read back answers kept across a reload. Returns null for anything that is not
 * recognisably ours, because this is text from storage, not a trusted object.
 */
export function parseStoredDraft(text: string | null): ListingDraft | null {
  if (!text) return null;

  try {
    const value = JSON.parse(text) as Partial<ListingDraft> | null;
    if (!value || typeof value !== "object") return null;

    const draft = { ...EMPTY_DRAFT };
    for (const key of ["area", "description", "price", "propertyType", "subletMonths", "title"] as const) {
      if (typeof value[key] === "string") draft[key] = value[key];
    }
    if (["yearly", "monthly", "sublet"].includes(value.rentalDuration ?? "")) {
      draft.rentalDuration = value.rentalDuration as RentalDuration;
    }
    if (Number.isInteger(value.bathrooms)) draft.bathrooms = value.bathrooms as number;
    if (Array.isArray(value.amenities)) {
      draft.amenities = value.amenities.filter((item) => typeof item === "string");
    }

    return JSON.stringify(draft) === JSON.stringify(EMPTY_DRAFT) ? null : draft;
  } catch {
    return null;
  }
}
