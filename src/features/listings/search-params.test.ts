import { describe, expect, it } from "vitest";

import {
  countActiveFilters,
  updateFilterQuery,
} from "@/features/listings/search-params";

describe("countActiveFilters", () => {
  it("returns 0 when no params are present", () => {
    expect(countActiveFilters(new URLSearchParams())).toBe(0);
  });

  it("counts bedrooms=0 as an active filter", () => {
    // Regression: a parsed numeric 0 is falsy, but the raw query string "0"
    // is a real, user-applied filter and must be counted.
    expect(countActiveFilters(new URLSearchParams("bedrooms=0"))).toBe(1);
  });

  it("counts minPrice=0 as an active filter", () => {
    expect(countActiveFilters(new URLSearchParams("minPrice=0"))).toBe(1);
  });

  it("counts maxPrice=0 as an active filter", () => {
    expect(countActiveFilters(new URLSearchParams("maxPrice=0"))).toBe(1);
  });

  it("counts several filters applied together", () => {
    expect(
      countActiveFilters(
        new URLSearchParams(
          "area=Hill+Top&propertyType=self_contain&minPrice=100000&bedrooms=2",
        ),
      ),
    ).toBe(4);
  });

  it("ignores verifiedOnly, which a bookmarked or shared URL may still carry", () => {
    // The control it came from is gone, but the parameter outlives it in any
    // link already sent. Counting it would put a badge on the search bar for a
    // filter that no longer exists and never excluded a row.
    expect(countActiveFilters(new URLSearchParams("verifiedOnly=true"))).toBe(0);
    expect(
      countActiveFilters(new URLSearchParams("area=Hill+Top&verifiedOnly=true")),
    ).toBe(1);
  });

  it("counts a city-only or state-only filter", () => {
    expect(countActiveFilters(new URLSearchParams("city=Nsukka"))).toBe(1);
    expect(countActiveFilters(new URLSearchParams("state=Enugu"))).toBe(1);
  });

  it("ignores params outside the active-filter key list", () => {
    expect(
      countActiveFilters(new URLSearchParams("cursor=abc&sort=newest&limit=20")),
    ).toBe(0);
  });
});

describe("updateFilterQuery", () => {
  const update = (query: string, changes: Record<string, string | undefined>) =>
    Object.fromEntries(
      new URLSearchParams(updateFilterQuery(new URLSearchParams(query), changes)),
    );

  it("sets, replaces and clears", () => {
    expect(
      update("area=Hilltop&bedrooms=2", {
        area: "Odenigbo",
        bedrooms: "",
        propertyType: "shop",
      }),
    ).toEqual({ area: "Odenigbo", propertyType: "shop" });
  });

  it("drops the cursor, which points into the previous results", () => {
    expect(update("cursor=abc", { area: "Hilltop" })).toEqual({ area: "Hilltop" });
  });

  it("keeps parameters the change does not mention", () => {
    expect(update("sort=price_asc&city=Nsukka", { area: "Hilltop" })).toEqual({
      area: "Hilltop",
      city: "Nsukka",
      sort: "price_asc",
    });
  });

  it("reorders a budget typed the wrong way round", () => {
    expect(update("", { maxPrice: "200000", minPrice: "500000" })).toEqual({
      maxPrice: "500000",
      minPrice: "200000",
    });
  });
});
