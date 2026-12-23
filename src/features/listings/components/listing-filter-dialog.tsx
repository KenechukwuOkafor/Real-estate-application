"use client";

import { useState, type Ref } from "react";

import {
  listingBedroomOptions,
  listingPropertyTypeOptions,
  listingRentalDurationOptions,
} from "@/features/listings/options";
import type { ListingFilterDraft } from "@/features/listings/search-params";
import { PRICE_BANDS } from "@/features/listings/suggestions";

type ListingFilterDialogProps = {
  applied: ListingFilterDraft;
  areas: string[];
  formKey: number;
  onApply: (draft: ListingFilterDraft) => void;
  ref: Ref<HTMLDialogElement>;
};

const EMPTY_DRAFT: ListingFilterDraft = {
  area: "",
  bedrooms: "",
  maxPrice: "",
  minPrice: "",
  propertyType: "",
  rentalDuration: "",
};

/**
 * Every filter in one place, applied together.
 *
 * A native <dialog>, for its focus trap, Escape handling and inert background.
 * Choices are held as a draft until "Show places": applying on every tap closed
 * the sheet after one choice and cost a round trip each time.
 */
export function ListingFilterDialog({
  applied,
  areas,
  formKey,
  onApply,
  ref,
}: ListingFilterDialogProps) {
  return (
    <dialog
      aria-labelledby="filter-dialog-title"
      className="mx-0 mb-0 mt-auto max-h-[88dvh] w-full max-w-none overflow-hidden rounded-t-2xl bg-paper text-ink backdrop:bg-black/45 open:flex md:m-auto md:max-w-xl md:rounded-2xl"
      onClick={(event) => {
        // The dialog's own box is fully covered by the form, so a click whose
        // target is the dialog itself landed on the backdrop.
        if (event.target === event.currentTarget) {
          event.currentTarget.close();
        }
      }}
      ref={ref}
    >
      <FilterForm
        applied={applied}
        areas={areas}
        key={formKey}
        onApply={onApply}
      />
    </dialog>
  );
}

function FilterForm({
  applied,
  areas,
  onApply,
}: Pick<ListingFilterDialogProps, "applied" | "areas" | "onApply">) {
  const [draft, setDraft] = useState(applied);
  // An area that arrived by link may not be in the suggestions; without it the
  // form would show nothing selected while the filter is in force.
  const areaOptions =
    applied.area && !areas.includes(applied.area)
      ? [applied.area, ...areas]
      : areas;

  function set(changes: Partial<ListingFilterDraft>) {
    setDraft((current) => ({ ...current, ...changes }));
  }

  return (
    <form
      className="flex max-h-[88dvh] w-full flex-col"
      onSubmit={(event) => {
        event.preventDefault();
        onApply(draft);
      }}
    >
      <div className="flex items-center justify-between border-b border-line px-5 py-3">
        <h2 className="text-lg font-semibold" id="filter-dialog-title">
          Filters
        </h2>
        <button
          aria-label="Close filters"
          className="-mr-2 flex h-11 w-11 items-center justify-center rounded-full text-body hover:bg-sunken-strong"
          onClick={(event) => event.currentTarget.closest("dialog")?.close()}
          type="button"
        >
          <svg
            aria-hidden="true"
            className="h-5 w-5"
            fill="none"
            stroke="currentColor"
            strokeWidth={2}
            viewBox="0 0 24 24"
          >
            <path d="m6 6 12 12M18 6 6 18" strokeLinecap="round" />
          </svg>
        </button>
      </div>

      <div className="flex flex-1 flex-col gap-7 overflow-y-auto px-5 py-5">
        {areaOptions.length > 0 ? (
          <ChoiceGroup
            legend="Area"
            name="area"
            onChange={(area) => set({ area })}
            options={[
              { label: "All areas", value: "" },
              ...areaOptions.map((area) => ({ label: area, value: area })),
            ]}
            value={draft.area}
          />
        ) : null}

        <fieldset>
          <legend className="text-base font-semibold">Budget</legend>
          <div className="mt-3 flex flex-wrap gap-2">
            {PRICE_BANDS.map((band) => {
              const minPrice = band.minPrice ? String(band.minPrice) : "";
              const maxPrice = band.maxPrice ? String(band.maxPrice) : "";
              const isSelected =
                draft.minPrice === minPrice && draft.maxPrice === maxPrice;

              return (
                <button
                  aria-pressed={isSelected}
                  className={`h-11 rounded-full border px-4 text-sm font-medium ${
                    isSelected
                      ? "border-ink bg-ink text-on-action"
                      : "border-line-strong text-body hover:border-ink"
                  }`}
                  key={band.label}
                  onClick={() =>
                    set(
                      isSelected
                        ? { maxPrice: "", minPrice: "" }
                        : { maxPrice, minPrice },
                    )
                  }
                  type="button"
                >
                  {band.label}
                </button>
              );
            })}
          </div>
          <div className="mt-3 grid grid-cols-2 gap-3">
            <PriceField
              label="Lowest (₦)"
              onChange={(minPrice) => set({ minPrice })}
              value={draft.minPrice}
            />
            <PriceField
              label="Highest (₦)"
              onChange={(maxPrice) => set({ maxPrice })}
              value={draft.maxPrice}
            />
          </div>
        </fieldset>

        <ChoiceGroup
          legend="Property type"
          name="propertyType"
          onChange={(propertyType) => set({ propertyType })}
          options={listingPropertyTypeOptions}
          value={draft.propertyType}
        />
        <ChoiceGroup
          legend="Bedrooms"
          name="bedrooms"
          onChange={(bedrooms) => set({ bedrooms })}
          options={listingBedroomOptions}
          value={draft.bedrooms}
        />
        <ChoiceGroup
          legend="Rental period"
          name="rentalDuration"
          onChange={(rentalDuration) => set({ rentalDuration })}
          options={listingRentalDurationOptions}
          value={draft.rentalDuration}
        />
      </div>

      <div className="flex items-center justify-between gap-3 border-t border-line px-5 py-3">
        <button
          className="h-12 rounded-control px-2 text-base font-medium text-body underline underline-offset-4"
          onClick={() => setDraft(EMPTY_DRAFT)}
          type="button"
        >
          Clear all
        </button>
        <button
          className="h-12 rounded-control bg-action px-6 text-base font-semibold text-on-action hover:bg-action-hover"
          type="submit"
        >
          Show places
        </button>
      </div>
    </form>
  );
}

function ChoiceGroup({
  legend,
  name,
  onChange,
  options,
  value,
}: {
  legend: string;
  name: string;
  onChange: (value: string) => void;
  options: ReadonlyArray<{ label: string; value: string }>;
  value: string;
}) {
  return (
    <fieldset>
      <legend className="text-base font-semibold">{legend}</legend>
      <div className="mt-3 flex flex-wrap gap-2">
        {options.map((option) => (
          <label
            className="flex h-11 cursor-pointer items-center rounded-full border border-line-strong px-4 text-sm font-medium text-body hover:border-ink has-checked:border-ink has-checked:bg-ink has-checked:text-on-action has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-action"
            key={option.value || "any"}
          >
            <input
              checked={value === option.value}
              className="sr-only"
              name={name}
              onChange={() => onChange(option.value)}
              type="radio"
              value={option.value}
            />
            {option.label}
          </label>
        ))}
      </div>
    </fieldset>
  );
}

function PriceField({
  label,
  onChange,
  value,
}: {
  label: string;
  onChange: (value: string) => void;
  value: string;
}) {
  return (
    <label className="flex flex-col gap-1.5 text-sm text-muted">
      {label}
      {/* 16px text: anything smaller makes iOS zoom the page on focus. */}
      <input
        className="h-12 w-full rounded-field border border-line-strong bg-paper px-3 text-base text-ink placeholder:text-faint"
        inputMode="numeric"
        onChange={(event) => onChange(event.target.value.replace(/\D/g, ""))}
        placeholder="Any"
        type="text"
        value={value}
      />
    </label>
  );
}
