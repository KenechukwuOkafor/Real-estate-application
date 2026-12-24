"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { errorCopyForResponse } from "@/features/errors/error-copy";

export type ModerationListingStatus =
  | "approved"
  | "flagged"
  | "pending_review"
  | "rejected"
  | "under_dispute";

type ListingModerationActionsProps = {
  listingId: string;
  listingStatus: ModerationListingStatus;
};

export function ListingModerationActions({
  listingId,
  listingStatus,
}: ListingModerationActionsProps) {
  const router = useRouter();
  // Starts empty, deliberately. It used to start with a stock sentence per
  // status ("Ownership mismatch.", "Duplicate or invalid listing."), and the
  // agent reads this text verbatim — so a hurried click sent them a canned
  // phrase that explained nothing, and a required-reason check on the server
  // would have passed it. The placeholder says what to write instead.
  const [moderationReason, setModerationReason] = useState("");
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  async function submit(action: "approve" | "reject" | "flag" | "dispute") {
    setIsSubmitting(true);
    setMessage(null);
    setError(null);

    const requiresReason = action !== "approve";
    const response = await fetch(`/api/admin/listings/${listingId}/${action}`, {
      body: requiresReason ? JSON.stringify({ reason: moderationReason }) : undefined,
      headers: requiresReason ? { "Content-Type": "application/json" } : undefined,
      method: "POST",
    });

    const payload = (await response.json().catch(() => null)) as
      | { error?: { code?: string; message?: string } }
      | null;

    if (!response.ok) {
      // Moderators read copy too. An unmapped code here reports itself, which
      // is how we learn that a moderation path can fail in a way nobody wrote a
      // sentence for.
      setError(errorCopyForResponse(payload));
      setIsSubmitting(false);
      return;
    }

    setMessage(
      action === "approve"
        ? "Listing approved."
        : action === "reject"
          ? "Listing rejected."
          : action === "flag"
            ? "Listing flagged for review."
            : "Listing moved under dispute.",
    );
    setIsSubmitting(false);
    router.refresh();
  }

  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-wrap gap-3">
        {listingStatus !== "approved" ? (
          <button
            className="h-11 rounded-control bg-action px-4 text-base font-semibold text-on-action hover:bg-action-hover disabled:opacity-60"
            disabled={isSubmitting}
            onClick={() => submit("approve")}
            type="button"
          >
            Approve
          </button>
        ) : null}
        {listingStatus !== "rejected" ? (
          <button
            className="h-11 rounded-control border border-fix-line bg-paper px-4 text-base font-medium text-fix hover:bg-fix-surface disabled:opacity-60"
            disabled={isSubmitting}
            onClick={() => submit("reject")}
            type="button"
          >
            Reject
          </button>
        ) : null}
        {listingStatus === "pending_review" || listingStatus === "approved" ? (
          <button
            className="h-11 rounded-control border border-line-strong bg-paper px-4 text-base font-medium text-ink hover:bg-sunken disabled:opacity-60"
            disabled={isSubmitting}
            onClick={() => submit("flag")}
            type="button"
          >
            Flag
          </button>
        ) : null}
        {listingStatus === "approved" || listingStatus === "flagged" ? (
          <button
            className="h-11 rounded-control border border-line-strong bg-paper px-4 text-base font-medium text-ink hover:bg-sunken disabled:opacity-60"
            disabled={isSubmitting}
            onClick={() => submit("dispute")}
            type="button"
          >
            Dispute
          </button>
        ) : null}
      </div>

      <label className="flex flex-col gap-1.5 text-sm">
        <span className="font-medium text-ink-soft">
          Reason the agent will read
        </span>
        <textarea
          className="min-h-24 rounded-tile border border-line bg-paper px-4 py-3 text-sm"
          onChange={(event) => setModerationReason(event.target.value)}
          placeholder="Required for reject, flag and dispute. Say what you saw and what would resolve it — the agent sees exactly this."
          value={moderationReason}
        />
      </label>

      {error ? <p className="text-base text-fix">{error}</p> : null}
      {message ? <p className="text-base text-verified">{message}</p> : null}
    </div>
  );
}
