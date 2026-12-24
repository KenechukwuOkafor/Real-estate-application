"use client";

import { useLayoutEffect, useRef } from "react";

import {
  asksBathrooms,
  digitsOnly,
  groupDigits,
  priceLine,
  suggestedTitle,
  type ListingDraft,
} from "@/features/agents/listing-draft/draft";
import { amenityOptions } from "@/features/listings/amenities";
import { formatAmenity } from "@/features/listings/format";
import { CURRENT_MARKET, CURRENT_STATE } from "@/features/listings/market";
import { listingPropertyTypeOptions } from "@/features/listings/options";
import { subletLengthWarning } from "@/features/listings/rental-duration";

/**
 * The questions about a listing, grouped the way an agent thinks of them.
 *
 * Adding shows one group at a time and editing shows them all, but there is one
 * copy of each. Two copies is two places to drift: an edit form missing a field
 * the add form gained is noticed only when an agent cannot change something
 * they could set.
 */
type FieldsProps = {
  draft: ListingDraft;
  /** Keyed by the server's field names, so its refusals land here too. */
  errors: Record<string, string>;
  onChange: (changes: Partial<ListingDraft>) => void;
};

const INPUT =
  "w-full rounded-control border border-line-strong bg-paper text-ink placeholder:text-subtle hover:border-ink focus:border-action focus:outline-2 focus:-outline-offset-1 focus:outline-action aria-invalid:border-fix";

const CHOICE =
  "flex cursor-pointer items-center border border-line-strong bg-paper text-base font-medium text-body hover:border-ink has-checked:border-ink has-checked:bg-ink has-checked:text-on-action has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-action";

const CHIP =
  "h-10 rounded-full border border-line-strong bg-paper px-4 text-sm font-medium text-body hover:border-ink aria-pressed:border-ink aria-pressed:bg-ink aria-pressed:text-on-action";

function FieldError({ id, message }: { id: string; message?: string }) {
  return message ? (
    <p className="mt-2 text-base text-fix" id={`${id}-error`}>
      {message}
    </p>
  ) : null;
}

function describedBy(id: string, error: string | undefined, hint?: boolean) {
  return (
    [hint ? `${id}-hint` : null, error ? `${id}-error` : null]
      .filter(Boolean)
      .join(" ") || undefined
  );
}

function RadioCards({
  className,
  error,
  id,
  legend,
  onChange,
  options,
  value,
}: {
  className: string;
  error?: string;
  id: string;
  legend: string;
  onChange: (value: string) => void;
  options: ReadonlyArray<{ label: string; value: string }>;
  value: string;
}) {
  return (
    <fieldset aria-describedby={describedBy(id, error)}>
      <legend className="text-base font-semibold">{legend}</legend>
      <div className={`mt-3 grid gap-2 ${className}`}>
        {options.map((option) => (
          <label
            className={`${CHOICE} relative min-h-14 justify-center rounded-control px-3 text-center`}
            key={option.value}
          >
            <input
              checked={value === option.value}
              className="sr-only"
              name={id}
              onChange={() => onChange(option.value)}
              type="radio"
              value={option.value}
            />
            {option.label}
          </label>
        ))}
      </div>
      <FieldError id={id} message={error} />
    </fieldset>
  );
}

export function PlaceFields({
  areas,
  draft,
  errors,
  onChange,
}: FieldsProps & { areas: string[] }) {
  const typed = draft.area.trim().toLowerCase();
  const matches = areas.filter((area) => area.toLowerCase().includes(typed));
  // Once an area is chosen, offer the others again rather than only itself.
  const shown = areas.some((area) => area.toLowerCase() === typed) ? areas : matches;

  return (
    <div className="flex flex-col gap-8">
      <RadioCards
        className="grid-cols-2 md:grid-cols-3"
        error={errors.propertyType}
        id="propertyType"
        legend="What kind of place is it?"
        onChange={(propertyType) => onChange({ propertyType })}
        options={listingPropertyTypeOptions.filter((option) => option.value)}
        value={draft.propertyType}
      />

      {asksBathrooms(draft.propertyType) ? (
        <div>
          <div className="flex items-center justify-between gap-4">
            <p className="text-base font-semibold" id="bathrooms-label">
              Bathrooms
            </p>
            <div
              aria-labelledby="bathrooms-label"
              className="flex items-center gap-2"
              role="group"
            >
              <StepperButton
                disabled={draft.bathrooms <= 0}
                label="One fewer bathroom"
                onClick={() => onChange({ bathrooms: draft.bathrooms - 1 })}
                sign="−"
              />
              <output className="w-10 text-center text-lg font-semibold tabular-nums">
                {draft.bathrooms}
              </output>
              <StepperButton
                disabled={draft.bathrooms >= 10}
                label="One more bathroom"
                onClick={() => onChange({ bathrooms: draft.bathrooms + 1 })}
                sign="+"
              />
            </div>
          </div>
          <FieldError id="bathrooms" message={errors.bathrooms ?? errors.bedrooms} />
        </div>
      ) : null}

      <div>
        <label className="text-base font-semibold" htmlFor="area">
          Which area?
        </label>
        <p className="mt-0.5 text-base text-muted" id="area-hint">
          In {CURRENT_MARKET}, {CURRENT_STATE}. Pick one, or type it if it is not
          here.
        </p>
        <input
          aria-describedby={describedBy("area", errors.area, true)}
          aria-invalid={Boolean(errors.area)}
          autoComplete="off"
          className={`${INPUT} mt-3 h-12 px-4 text-base`}
          id="area"
          onChange={(event) => onChange({ area: event.target.value })}
          placeholder="e.g. Odenigbo"
          value={draft.area}
        />
        <FieldError id="area" message={errors.area} />
        {shown.length > 0 ? (
          <div className="mt-3 flex flex-wrap gap-2">
            {shown.map((area) => (
              <button
                aria-pressed={area.toLowerCase() === typed}
                className={CHIP}
                key={area}
                onClick={() => onChange({ area })}
                type="button"
              >
                {area}
              </button>
            ))}
          </div>
        ) : null}
      </div>
    </div>
  );
}

function StepperButton({
  disabled,
  label,
  onClick,
  sign,
}: {
  disabled: boolean;
  label: string;
  onClick: () => void;
  sign: string;
}) {
  return (
    <button
      aria-label={label}
      className="flex h-11 w-11 items-center justify-center rounded-full border border-line-strong text-xl text-ink hover:border-ink disabled:opacity-35"
      disabled={disabled}
      onClick={onClick}
      type="button"
    >
      {sign}
    </button>
  );
}

const DURATION_CHOICES = [
  { label: "A year", value: "yearly" },
  { label: "A month", value: "monthly" },
  { label: "A sublet", value: "sublet" },
] as const;

export function PriceFields({ draft, errors, onChange }: FieldsProps) {
  const priceRef = useRef<HTMLInputElement>(null);
  const line = priceLine(draft);
  const months = Number(draft.subletMonths);
  const warning =
    draft.rentalDuration === "sublet" ? subletLengthWarning(months || null) : null;

  /**
   * Regrouping the commas moves the cursor to the end. Put it back after the
   * same digit, so fixing one in the middle does not scatter the rest. Before
   * paint, not after: a fast typist's next key would land in the wrong place.
   */
  const digitsBeforeCursor = useRef<number | null>(null);

  useLayoutEffect(() => {
    const target = digitsBeforeCursor.current;
    const input = priceRef.current;
    digitsBeforeCursor.current = null;
    if (target === null || !input) return;

    let position = 0;
    for (let seen = 0; seen < target && position < input.value.length; position += 1) {
      if (input.value[position] !== ",") seen += 1;
    }
    input.setSelectionRange(position, position);
  });

  function onPriceChange(event: React.ChangeEvent<HTMLInputElement>) {
    const { selectionStart, value } = event.target;
    digitsBeforeCursor.current = digitsOnly(
      value.slice(0, selectionStart ?? value.length),
    ).length;
    onChange({ price: digitsOnly(value).slice(0, 12) });
  }

  return (
    <div className="flex flex-col gap-8">
      <div>
        <label className="text-base font-semibold" htmlFor="priceNaira">
          Rent
        </label>
        <p className="mt-0.5 text-base text-muted" id="priceNaira-hint">
          The full amount. If there are other fees, say so in the description.
        </p>
        <div className="relative mt-3">
          <span
            aria-hidden="true"
            className="pointer-events-none absolute inset-y-0 left-4 flex items-center text-2xl font-semibold text-muted"
          >
            ₦
          </span>
          <input
            aria-describedby={describedBy("priceNaira", errors.priceNaira, true)}
            aria-invalid={Boolean(errors.priceNaira)}
            autoComplete="off"
            className={`${INPUT} h-16 pr-4 pl-11 text-2xl font-semibold tabular-nums`}
            id="priceNaira"
            inputMode="numeric"
            onChange={onPriceChange}
            ref={priceRef}
            value={groupDigits(draft.price)}
          />
        </div>
        <FieldError id="priceNaira" message={errors.priceNaira} />
      </div>

      <RadioCards
        className="grid-cols-3"
        error={errors.rentalDuration}
        id="rentalDuration"
        legend="That pays for…"
        onChange={(value) =>
          onChange({ rentalDuration: value as ListingDraft["rentalDuration"] })
        }
        options={DURATION_CHOICES}
        value={draft.rentalDuration}
      />

      {/*
        Only for a sublet. The database refuses a month count on anything else,
        so asking would invite a refusal the agent could not have predicted.
      */}
      {draft.rentalDuration === "sublet" ? (
        <div>
          <label className="text-base font-semibold" htmlFor="subletMonths">
            How many months does the sublet run?
          </label>
          <input
            aria-describedby={describedBy("subletMonths", errors.subletMonths)}
            aria-invalid={Boolean(errors.subletMonths)}
            autoComplete="off"
            className={`${INPUT} mt-3 h-12 max-w-32 px-4 text-base`}
            id="subletMonths"
            inputMode="numeric"
            onChange={(event) =>
              onChange({ subletMonths: digitsOnly(event.target.value).slice(0, 3) })
            }
            value={draft.subletMonths}
          />
          <FieldError id="subletMonths" message={errors.subletMonths} />
          {warning ? <p className="mt-2 text-base text-attention">{warning}</p> : null}
        </div>
      ) : null}

      {line ? (
        <p className="text-base text-muted">
          Seekers will see <span className="font-semibold text-ink">{line}</span>.
        </p>
      ) : null}
    </div>
  );
}

export function DescribeFields({ draft, errors, onChange }: FieldsProps) {
  const suggestion = suggestedTitle(draft);

  return (
    <div className="flex flex-col gap-8">
      <div>
        <label className="text-base font-semibold" htmlFor="title">
          Title
        </label>
        <input
          aria-describedby={describedBy("title", errors.title)}
          aria-invalid={Boolean(errors.title)}
          autoComplete="off"
          className={`${INPUT} mt-3 h-12 px-4 text-base`}
          id="title"
          onChange={(event) => onChange({ title: event.target.value })}
          placeholder={suggestion ?? "e.g. Self contain in Odenigbo"}
          value={draft.title}
        />
        <FieldError id="title" message={errors.title} />
        {suggestion && !draft.title.trim() ? (
          <button
            className={`${CHIP} mt-3`}
            onClick={() => onChange({ title: suggestion })}
            type="button"
          >
            Use “{suggestion}”
          </button>
        ) : null}
      </div>

      <div>
        <label className="text-base font-semibold" htmlFor="description">
          Description
        </label>
        <p className="mt-0.5 max-w-[65ch] text-base text-muted" id="description-hint">
          Answer what people ask on the phone: how the water and light are, how far
          it is from campus, and any fees on top of the rent.
        </p>
        <textarea
          aria-describedby={describedBy("description", errors.description, true)}
          aria-invalid={Boolean(errors.description)}
          className={`${INPUT} mt-3 min-h-40 px-4 py-3 text-base leading-7`}
          id="description"
          onChange={(event) => onChange({ description: event.target.value })}
          value={draft.description}
        />
        <FieldError id="description" message={errors.description} />
      </div>

      <fieldset>
        <legend className="text-base font-semibold">What does it have?</legend>
        <p className="mt-0.5 text-base text-muted">Tick only what is really there.</p>
        <div className="mt-3 flex flex-wrap gap-2">
          {amenityOptions(draft.amenities).map((amenity) => (
            <label
              className={`${CHOICE} relative h-11 rounded-full px-4`}
              key={amenity}
            >
              <input
                checked={draft.amenities.includes(amenity)}
                className="sr-only"
                onChange={(event) =>
                  onChange({
                    amenities: event.target.checked
                      ? [...draft.amenities, amenity]
                      : draft.amenities.filter((item) => item !== amenity),
                  })
                }
                type="checkbox"
              />
              {formatAmenity(amenity)}
            </label>
          ))}
        </div>
      </fieldset>
    </div>
  );
}
