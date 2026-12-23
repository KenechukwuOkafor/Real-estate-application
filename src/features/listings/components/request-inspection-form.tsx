"use client";

import { SignInButton } from "@clerk/nextjs";
import Link from "next/link";
import { useState } from "react";

import { useEffectiveAuth } from "@/lib/auth/use-effective-auth";
import { errorCopyForResponse } from "@/features/errors/error-copy";

type RequestInspectionFormProps = {
  listingId: string;
};

export function RequestInspectionForm({
  listingId,
}: RequestInspectionFormProps) {
  const { isSignedIn } = useEffectiveAuth();
  const [message, setMessage] = useState(
    "Hi, I want to inspect this property. Please let me know your next available time.",
  );
  const [chatId, setChatId] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  async function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (!isSignedIn) {
      setError("Sign in to request an inspection.");
      return;
    }

    setIsSubmitting(true);
    setChatId(null);
    setSuccess(null);
    setError(null);

    let response: Response;

    try {
      response = await fetch("/api/inspection-requests", {
        body: JSON.stringify({ listingId, message }),
        headers: { "Content-Type": "application/json" },
        method: "POST",
      });
    } catch {
      // The request never arrived. Without this the button stayed on
      // "Sending…" for good, on exactly the connections our seekers have.
      setError("We could not send that. Check your connection and try again.");
      setIsSubmitting(false);
      return;
    }

    const payload = (await response.json().catch(() => null)) as
      | {
          data?: {
            chat?: { id?: string };
            inspectionRequest?: { expiresAt?: string };
          };
          error?: { message?: string };
        }
      | null;

    if (!response.ok) {
      setError(errorCopyForResponse(payload));
      setIsSubmitting(false);
      return;
    }

    const expiresAt = payload?.data?.inspectionRequest?.expiresAt;
    const expiryLabel = expiresAt
      ? new Intl.DateTimeFormat("en-NG", { dateStyle: "medium", timeStyle: "short" }).format(new Date(expiresAt))
      : null;

    setChatId(payload?.data?.chat?.id ?? null);
    setSuccess(
      expiryLabel
        ? `Inspection requested. The agent has until ${expiryLabel} to respond.`
        : "Inspection requested. The agent will respond in-app.",
    );
    setIsSubmitting(false);
  }

  if (success) {
    return (
      <div role="status">
        <h2 className="text-lg font-semibold text-ink">Request sent</h2>
        <p className="mt-1 text-base leading-7 text-body">{success}</p>
        {chatId ? (
          <Link
            className="mt-4 flex h-12 items-center justify-center rounded-control bg-action px-5 text-base font-semibold text-on-action hover:bg-action-hover"
            href={`/chats/${chatId}`}
          >
            Open chat
          </Link>
        ) : null}
      </div>
    );
  }

  return (
    <div>
      <h2 className="text-lg font-semibold text-ink">Ask to see this place</h2>
      <p className="mt-1 text-base leading-7 text-muted">
        The agent has 48 hours to answer. A chat opens when you send.
      </p>

      {!isSignedIn ? (
        <SignInButton mode="modal">
          <button
            className="mt-4 h-12 w-full rounded-control bg-action px-5 text-base font-semibold text-on-action hover:bg-action-hover"
            type="button"
          >
            Sign in to request inspection
          </button>
        </SignInButton>
      ) : (
        <form className="mt-4 flex flex-col gap-3" onSubmit={onSubmit}>
          <label className="flex flex-col gap-1.5 text-sm font-medium text-body">
            Your message
            <textarea
              className="min-h-28 rounded-field border border-line-strong bg-paper px-3 py-2.5 text-base font-normal leading-6 text-ink"
              maxLength={500}
              onChange={(event) => setMessage(event.target.value)}
              value={message}
            />
          </label>
          <button
            className="h-12 w-full rounded-control bg-action px-5 text-base font-semibold text-on-action hover:bg-action-hover disabled:opacity-60"
            disabled={isSubmitting}
            type="submit"
          >
            {isSubmitting ? "Sending…" : "Request inspection"}
          </button>
        </form>
      )}

      {error ? (
        <p className="mt-3 text-base text-fix" role="alert">
          {error}
        </p>
      ) : null}
    </div>
  );
}
