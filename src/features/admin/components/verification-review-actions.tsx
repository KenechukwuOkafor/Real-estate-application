"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { errorCopyForResponse } from "@/features/errors/error-copy";

type VerificationReviewActionsProps = {
  submissionId: string;
};

export function VerificationReviewActions({
  submissionId,
}: VerificationReviewActionsProps) {
  const router = useRouter();
  const [reason, setReason] = useState("Verification evidence was insufficient.");
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  async function submit(action: "approve" | "reject") {
    setIsSubmitting(true);
    setMessage(null);
    setError(null);

    const response = await fetch(
      `/api/admin/verification-submissions/${submissionId}/${action}`,
      {
        body: action === "reject" ? JSON.stringify({ reason }) : undefined,
        headers: action === "reject" ? { "Content-Type": "application/json" } : undefined,
        method: "POST",
      },
    );

    const payload = (await response.json().catch(() => null)) as
      | { error?: { code?: string; message?: string } }
      | null;

    if (!response.ok) {
      setError(errorCopyForResponse(payload));
      setIsSubmitting(false);
      return;
    }

    setMessage(
      action === "approve"
        ? "Agent verification approved."
        : "Agent verification rejected.",
    );
    setIsSubmitting(false);
    router.refresh();
  }

  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-wrap gap-3">
        <button
          className="h-11 rounded-control bg-action px-4 text-base font-semibold text-on-action hover:bg-action-hover disabled:opacity-60"
          disabled={isSubmitting}
          onClick={() => submit("approve")}
          type="button"
        >
          Approve
        </button>
        <button
          className="h-11 rounded-control border border-fix-line bg-paper px-4 text-base font-medium text-fix hover:bg-fix-surface disabled:opacity-60"
          disabled={isSubmitting}
          onClick={() => submit("reject")}
          type="button"
        >
          Reject
        </button>
      </div>

      <textarea
        className="min-h-24 rounded-tile border border-line bg-paper px-4 py-3 text-sm"
        onChange={(event) => setReason(event.target.value)}
        value={reason}
      />

      {error ? <p className="text-base text-fix">{error}</p> : null}
      {message ? <p className="text-base text-verified">{message}</p> : null}
    </div>
  );
}
