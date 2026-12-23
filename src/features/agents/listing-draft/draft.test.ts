import { describe, expect, it } from "vitest";

import {
  bedroomsFor,
  digitsOnly,
  draftToBody,
  EMPTY_DRAFT,
  firstUnfinishedStep,
  groupDigits,
  parseStoredDraft,
  priceLine,
  stepProblems,
  suggestedTitle,
  type ListingDraft,
} from "@/features/agents/listing-draft/draft";
import { validateDraftListingInput } from "@/features/agents/validation";
import type { AgentDraftListingInput } from "@/features/agents/types";
import { listingPropertyTypeOptions } from "@/features/listings/options";

const complete: ListingDraft = {
  ...EMPTY_DRAFT,
  area: " Odenigbo ",
  description: "Water runs daily.",
  price: "250000",
  propertyType: "self_contain",
  rentalDuration: "yearly",
  title: "Self contain in Odenigbo",
};

describe("a new draft", () => {
  it("states nothing the agent has not said", () => {
    expect(EMPTY_DRAFT.price).toBe("");
    expect(EMPTY_DRAFT.propertyType).toBe("");
    expect(EMPTY_DRAFT.rentalDuration).toBe("");
    expect(EMPTY_DRAFT.amenities).toEqual([]);
  });
});

describe("draftToBody", () => {
  /**
   * The two have to agree. If this form can finish every step and still send
   * something the server refuses, the agent meets the error on the last screen.
   */
  it.each(listingPropertyTypeOptions.filter((o) => o.value).map((o) => o.value))(
    "sends a %s the server accepts once every step is finished",
    (propertyType) => {
      const draft = { ...complete, bathrooms: 3, propertyType };

      expect(firstUnfinishedStep(draft)).toBeNull();
      expect(() =>
        validateDraftListingInput(draftToBody(draft) as AgentDraftListingInput),
      ).not.toThrow();
    },
  );

  it("sends a month count for a sublet and null for anything else", () => {
    const months = { ...complete, subletMonths: "6" };

    expect(draftToBody({ ...months, rentalDuration: "sublet" }).subletMonths).toBe(6);
    expect(draftToBody(months).subletMonths).toBeNull();
  });

  it("never sends a city or coordinates, so an edit cannot blank them", () => {
    expect(Object.keys(draftToBody(complete))).not.toEqual(
      expect.arrayContaining(["latitude"]),
    );
    expect(draftToBody(complete)).not.toHaveProperty("city");
  });
});

describe("bedroomsFor", () => {
  it("reads the count from the type", () => {
    expect(bedroomsFor("2_bedroom")).toBe(2);
    expect(bedroomsFor("shop")).toBe(0);
  });
});

describe("stepProblems", () => {
  it("asks for the month count only on a sublet", () => {
    expect(stepProblems("price", complete)).toEqual({});
    expect(stepProblems("price", { ...complete, rentalDuration: "sublet" })).toHaveProperty(
      "subletMonths",
    );
  });

  it("does not accept a price of zero or spaces for a title", () => {
    expect(stepProblems("price", { ...complete, price: "0" })).toHaveProperty("priceNaira");
    expect(stepProblems("describe", { ...complete, title: "  " })).toHaveProperty("title");
  });

  it("names the first step with something missing", () => {
    expect(firstUnfinishedStep(EMPTY_DRAFT)).toBe("place");
    expect(firstUnfinishedStep({ ...complete, price: "" })).toBe("price");
  });
});

describe("typing a price", () => {
  it("keeps digits and shows them grouped", () => {
    expect(digitsOnly("₦1,250,000 ")).toBe("1250000");
    expect(digitsOnly("007")).toBe("7");
    expect(groupDigits("1250000")).toBe("1,250,000");
    expect(groupDigits("")).toBe("");
  });

  it("says the whole price only when both halves are known", () => {
    expect(priceLine(complete)).toBe("₦250,000 per year");
    expect(priceLine({ ...complete, rentalDuration: "" })).toBeNull();
  });
});

describe("suggestedTitle", () => {
  it("needs a type and an area", () => {
    expect(suggestedTitle(complete)).toBe("Self Contain in Odenigbo");
    expect(suggestedTitle({ ...complete, area: "" })).toBeNull();
  });
});

describe("parseStoredDraft", () => {
  it("brings back what was typed", () => {
    expect(parseStoredDraft(JSON.stringify(complete))).toEqual(complete);
  });

  it("ignores nothing, nonsense and wrong types", () => {
    expect(parseStoredDraft(null)).toBeNull();
    expect(parseStoredDraft("{")).toBeNull();
    expect(parseStoredDraft(JSON.stringify(EMPTY_DRAFT))).toBeNull();
    expect(parseStoredDraft('{"title":4,"rentalDuration":"weekly"}')).toBeNull();
  });
});
