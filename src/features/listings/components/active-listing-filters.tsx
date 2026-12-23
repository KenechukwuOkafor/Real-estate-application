import Link from "next/link";

import { formatPriceNaira } from "@/features/listings/format";
import {
  getListingPropertyTypeLabel,
  getListingRentalDurationLabel,
} from "@/features/listings/options";
import { buildListingSearchQuery } from "@/features/listings/search-params";
import type { ListingListFilters } from "@/features/listings/types";

type ActiveListingFiltersProps = {
  filters: ListingListFilters;
  pathname: string;
};

type FilterChip = {
  href: string;
  label: string;
};

function buildFilterChips(
  filters: ListingListFilters,
  pathname: string,
): FilterChip[] {
  const chips: FilterChip[] = [];

  if (filters.area) {
    chips.push({
      href: `${pathname}?${buildListingSearchQuery(filters, {
        area: undefined,
        cursor: undefined,
      })}`,
      label: `${filters.area}`,
    });
  }

  if (filters.propertyType) {
    chips.push({
      href: `${pathname}?${buildListingSearchQuery(filters, {
        cursor: undefined,
        propertyType: undefined,
      })}`,
      label: `${getListingPropertyTypeLabel(filters.propertyType)}`,
    });
  }

  if (filters.rentalDuration) {
    chips.push({
      href: `${pathname}?${buildListingSearchQuery(filters, {
        cursor: undefined,
        rentalDuration: undefined,
      })}`,
      label: `${getListingRentalDurationLabel(filters.rentalDuration)}`,
    });
  }

  if (typeof filters.bedrooms === "number") {
    chips.push({
      href: `${pathname}?${buildListingSearchQuery(filters, {
        bedrooms: undefined,
        cursor: undefined,
      })}`,
      label: `${filters.bedrooms} ${filters.bedrooms === 1 ? "bedroom" : "bedrooms"}`,
    });
  }

  if (typeof filters.minPrice === "number") {
    chips.push({
      href: `${pathname}?${buildListingSearchQuery(filters, {
        cursor: undefined,
        minPrice: undefined,
      })}`,
      label: `From ${formatPriceNaira(filters.minPrice)}`,
    });
  }

  if (typeof filters.maxPrice === "number") {
    chips.push({
      href: `${pathname}?${buildListingSearchQuery(filters, {
        cursor: undefined,
        maxPrice: undefined,
      })}`,
      label: `Up to ${formatPriceNaira(filters.maxPrice)}`,
    });
  }

  if (filters.city) {
    chips.push({
      href: `${pathname}?${buildListingSearchQuery(filters, {
        city: undefined,
        cursor: undefined,
      })}`,
      label: `${filters.city}`,
    });
  }

  if (filters.state) {
    chips.push({
      href: `${pathname}?${buildListingSearchQuery(filters, {
        cursor: undefined,
        state: undefined,
      })}`,
      label: `${filters.state}`,
    });
  }

  return chips;
}

/** What is applied, each removable on its own. Nothing when nothing is. */
export function ActiveListingFilters({
  filters,
  pathname,
}: ActiveListingFiltersProps) {
  const chips = buildFilterChips(filters, pathname);

  if (chips.length === 0) {
    return null;
  }

  return (
    <div className="flex flex-wrap items-center gap-2">
      {chips.map((chip) => (
        <Link
          aria-label={`Remove filter: ${chip.label}`}
          className="inline-flex h-10 items-center gap-2 rounded-full bg-sunken-strong px-4 text-sm font-medium text-ink hover:bg-track"
          href={chip.href}
          key={chip.label}
          scroll={false}
        >
          {chip.label}
          <span aria-hidden="true" className="text-base text-subtle">
            ×
          </span>
        </Link>
      ))}
      <Link
        className="inline-flex h-10 items-center px-2 text-sm font-medium text-body underline underline-offset-4"
        href={pathname}
        scroll={false}
      >
        Clear all
      </Link>
    </div>
  );
}
