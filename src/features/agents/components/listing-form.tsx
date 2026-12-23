"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

import {
  DescribeFields,
  PlaceFields,
  PriceFields,
} from "@/features/agents/components/listing-fields";
import {
  draftFromListing,
  draftToBody,
  type ListingDraft,
} from "@/features/agents/listing-draft/draft";
import {
  errorCopyForResponse,
  FALLBACK_ERROR_COPY,
  fieldErrorsFrom,
} from "@/features/errors/error-copy";

export type EditableListing = Parameters<typeof draftFromListing>[0] & {
  id: string;
};

/**
 * Editing a draft or a rejected listing: every question on one page.
 *
 * Adding asks them one step at a time (add-listing.tsx). The fields themselves
 * are shared, so the only difference is the pace. An agent who came back to fix
 * one thing should not have to walk through five screens to reach it.
 *
 * City, state and coordinates are not sent. The server keeps whatever the
 * listing already has for anything a request leaves out.
 */
export function ListingForm({
  areas,
  listing,
}: {
  areas: string[];
  listing: EditableListing;
}) {
  const router = useRouter();
  const [draft, setDraft] = useState<ListingDraft>(() => draftFromListing(listing));
  const [isSaving, setIsSaving] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [errors, setErrors] = useState<Record<string, string>>({});

  function onChange(changes: Partial<ListingDraft>) {
    setDraft((current) => ({ ...current, ...changes }));
    setMessage(null);
  }

  async function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setIsSaving(true);
    setMessage(null);
    setError(null);
    setErrors({});

    const response = await fetch(`/api/agent/listings/${listing.id}`, {
      body: JSON.stringify(draftToBody(draft)),
      headers: { "Content-Type": "application/json" },
      method: "PATCH",
    }).catch(() => null);
    const payload = await response?.json().catch(() => null);

    setIsSaving(false);

    if (!response?.ok) {
      const fields = fieldErrorsFrom(payload);
      setErrors(fields);
      // The banner only says something the fields do not.
      setError(
        Object.keys(fields).length > 0
          ? null
          : response
            ? errorCopyForResponse(payload)
            : FALLBACK_ERROR_COPY,
      );
      return;
    }

    setMessage("Changes saved.");
    // So the status and any moderation note around this form reflect the write.
    router.refresh();
  }

  const fields = { draft, errors, onChange };

  return (
    <form className="flex flex-col gap-8" noValidate onSubmit={onSubmit}>
      <div className="grid items-start gap-8 xl:grid-cols-2 xl:gap-12">
        <div className="flex flex-col gap-8">
          <PlaceFields {...fields} areas={areas} />
          <PriceFields {...fields} />
        </div>
        <DescribeFields {...fields} />
      </div>

      <div className="flex flex-wrap items-center gap-4">
        <button
          className="h-12 rounded-control bg-action px-6 text-base font-semibold text-on-action hover:bg-action-hover disabled:opacity-60"
          disabled={isSaving}
          type="submit"
        >
          {isSaving ? "Saving…" : "Save changes"}
        </button>
        <p aria-live="polite" className="text-base">
          {error ? <span className="text-fix">{error}</span> : null}
          {message ? <span className="text-verified">{message}</span> : null}
          {Object.keys(errors).length > 0 ? (
            <span className="text-fix">Something above still needs an answer.</span>
          ) : null}
        </p>
      </div>
    </form>
  );
}
