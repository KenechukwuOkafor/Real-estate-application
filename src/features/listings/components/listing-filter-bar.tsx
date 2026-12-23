"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { useRef, useState, useTransition } from "react";

import { ListingFilterDialog } from "@/features/listings/components/listing-filter-dialog";
import { formatPriceNaira } from "@/features/listings/format";
import {
  getListingPropertyTypeLabel,
  listingPropertyTypeOptions,
} from "@/features/listings/options";
import {
  countActiveFilters,
  readFilterDraft,
  updateFilterQuery,
  type ListingFilterDraft,
} from "@/features/listings/search-params";

type ListingFilterBarProps = {
  areas: string[];
};

function summarise(draft: ListingFilterDraft) {
  const parts = [
    draft.propertyType
      ? getListingPropertyTypeLabel(draft.propertyType)
      : "Any type",
  ];

  if (draft.minPrice && draft.maxPrice) {
    parts.push(
      `${formatPriceNaira(Number(draft.minPrice))} – ${formatPriceNaira(Number(draft.maxPrice))}`,
    );
  } else if (draft.maxPrice) {
    parts.push(`Up to ${formatPriceNaira(Number(draft.maxPrice))}`);
  } else if (draft.minPrice) {
    parts.push(`From ${formatPriceNaira(Number(draft.minPrice))}`);
  } else {
    parts.push("Any price");
  }

  return parts.join(" · ");
}

/**
 * Search and property type, the two things every seeker sets.
 *
 * The URL is the single source of truth: nothing here caches the applied
 * filters, so the chips, the dialog and the results cannot disagree.
 */
export function ListingFilterBar({ areas }: ListingFilterBarProps) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const dialogRef = useRef<HTMLDialogElement>(null);
  // Remounts the dialog's form each time it opens, so an abandoned edit is
  // dropped and the form always starts from what is actually applied.
  const [openCount, setOpenCount] = useState(0);
  const [isPending, startTransition] = useTransition();

  const applied = readFilterDraft(new URLSearchParams(searchParams.toString()));
  const activeCount = countActiveFilters(
    new URLSearchParams(searchParams.toString()),
  );

  function apply(changes: Record<string, string | undefined>) {
    const query = updateFilterQuery(
      new URLSearchParams(searchParams.toString()),
      changes,
    );
    startTransition(() => router.push(`?${query}`, { scroll: false }));
  }

  return (
    <div aria-busy={isPending} className="flex flex-col gap-3">
      {/*
        A button, not an input. Free-text search does not exist in the backend,
        and a keyboard field would imply that it does.
      */}
      <button
        aria-haspopup="dialog"
        className="flex h-14 w-full max-w-2xl items-center gap-3 rounded-full border border-line-strong bg-paper pl-5 pr-2 text-left shadow-raised transition-colors hover:border-line-heavy"
        onClick={() => {
          setOpenCount((count) => count + 1);
          dialogRef.current?.showModal();
        }}
        type="button"
      >
        <span className="min-w-0 flex-1">
          <span className="block truncate text-sm font-semibold text-ink">
            {applied.area || "All areas"}
          </span>
          <span className="block truncate text-sm text-subtle">
            {summarise(applied)}
          </span>
        </span>

        {activeCount > 0 ? (
          <span className="rounded-full bg-verified-surface px-2.5 py-1 text-xs font-semibold text-verified-strong">
            {activeCount} {activeCount === 1 ? "filter" : "filters"}
          </span>
        ) : null}

        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-action text-on-action">
          <svg
            aria-hidden="true"
            className="h-5 w-5"
            fill="none"
            stroke="currentColor"
            strokeWidth={2.2}
            viewBox="0 0 24 24"
          >
            <circle cx="11" cy="11" r="6.5" />
            <path d="m20 20-4.2-4.2" strokeLinecap="round" />
          </svg>
        </span>
      </button>

      <div
        aria-label="Property type"
        className="-mx-4 flex gap-2 overflow-x-auto px-4 py-1 [scrollbar-width:none] md:mx-0 md:flex-wrap md:px-0"
        role="group"
      >
        {listingPropertyTypeOptions.map((option) => {
          const isSelected = applied.propertyType === option.value;

          return (
            <button
              aria-pressed={isSelected}
              className={`h-10 shrink-0 rounded-full border px-4 text-sm font-medium transition-colors ${
                isSelected
                  ? "border-ink bg-ink text-on-action"
                  : "border-line-strong bg-paper text-body hover:border-ink"
              }`}
              key={option.value || "any"}
              onClick={() =>
                apply({ propertyType: isSelected ? undefined : option.value })
              }
              type="button"
            >
              {option.label}
            </button>
          );
        })}
      </div>

      <ListingFilterDialog
        applied={applied}
        areas={areas}
        formKey={openCount}
        onApply={(draft) => {
          dialogRef.current?.close();
          apply(draft);
        }}
        ref={dialogRef}
      />
    </div>
  );
}
