"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { errorCopyForResponse } from "@/features/errors/error-copy";

type ChatMessage = {
  body: string;
  created_at: string;
  id: string;
  sender_user_id: string;
};

type ChatThreadProps = {
  chatId: string;
  counterpartyLabel: string;
  inspectionRequestId: string | null;
  inspectionStatus: string | null;
  introMessage: string | null;
  listingHref: string | null;
  listingTitle: string;
  messages: ChatMessage[];
  viewerIsAgent: boolean;
  viewerUserId: string;
};

function formatDateTime(value: string) {
  return new Intl.DateTimeFormat("en-NG", {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(new Date(value));
}

function formatInspectionStatus(status: string | null) {
  if (!status) {
    return "Unknown";
  }

  return status.replaceAll("_", " ");
}

export function ChatThread({
  chatId,
  counterpartyLabel,
  inspectionRequestId,
  inspectionStatus,
  introMessage,
  listingHref,
  listingTitle,
  messages,
  viewerIsAgent,
  viewerUserId,
}: ChatThreadProps) {
  const router = useRouter();
  const [messageBody, setMessageBody] = useState("");
  const [items, setItems] = useState(messages);
  const [currentInspectionStatus, setCurrentInspectionStatus] = useState(
    inspectionStatus,
  );
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [isSending, setIsSending] = useState(false);
  const [isResponding, setIsResponding] = useState(false);

  async function sendMessage(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    setMessage(null);
    setIsSending(true);

    const response = await fetch(`/api/chats/${chatId}/messages`, {
      body: JSON.stringify({ body: messageBody }),
      headers: { "Content-Type": "application/json" },
      method: "POST",
    });

    const payload = (await response.json().catch(() => null)) as
      | {
          data?: { body?: string; createdAt?: string; id?: string };
          error?: { message?: string };
        }
      | null;

    if (!response.ok || !payload?.data?.id || !payload.data.createdAt) {
      setError(errorCopyForResponse(payload));
      setIsSending(false);
      return;
    }

    const createdMessage = {
      body: payload.data.body ?? messageBody.trim(),
      created_at: payload.data.createdAt,
      id: payload.data.id,
      sender_user_id: viewerUserId,
    };

    setItems((current) => [
      ...current,
      createdMessage,
    ]);
    setMessageBody("");
    setMessage("Message sent.");
    setIsSending(false);
    router.refresh();
  }

  async function respondToInspectionRequest(decision: "accepted" | "declined") {
    if (!inspectionRequestId) {
      return;
    }

    setError(null);
    setMessage(null);
    setIsResponding(true);

    const response = await fetch(
      `/api/inspection-requests/${inspectionRequestId}/respond`,
      {
        body: JSON.stringify({ decision }),
        headers: { "Content-Type": "application/json" },
        method: "POST",
      },
    );

    const payload = (await response.json().catch(() => null)) as
      | {
          data?: { status?: string };
          error?: { message?: string };
        }
      | null;

    if (!response.ok) {
      setError(errorCopyForResponse(payload));
      setIsResponding(false);
      return;
    }

    setCurrentInspectionStatus(payload?.data?.status ?? decision);
    setMessage(
      decision === "accepted"
        ? "Inspection request accepted."
        : "Inspection request declined.",
    );
    setIsResponding(false);
    router.refresh();
  }

  return (
    <section>
      <div className="flex flex-wrap items-start justify-between gap-4 border-b border-line pb-5">
        <div>
          <h1 className="text-2xl font-bold tracking-tight md:text-4xl">
            {listingTitle}
          </h1>
          <p className="mt-1 text-base text-muted">Chat with {counterpartyLabel}</p>
        </div>
        {listingHref ? (
          <Link
            className="inline-flex h-11 items-center rounded-control border border-line-strong bg-paper px-4 text-base font-medium text-ink hover:bg-sunken"
            href={listingHref}
          >
            View listing
          </Link>
        ) : null}
      </div>

      <div className="mt-5 flex flex-wrap items-center gap-3">
        <span className="rounded-full bg-sunken px-3 py-1 text-sm font-medium text-body">
          Status: {formatInspectionStatus(currentInspectionStatus)}
        </span>
      </div>

      {introMessage ? (
        <div className="mt-5 rounded-card bg-sunken p-4 text-base leading-7 text-body">
          <p className="font-medium text-ink">Original inspection request</p>
          <p className="mt-2">{introMessage}</p>
        </div>
      ) : null}

      {viewerIsAgent &&
      inspectionRequestId &&
      currentInspectionStatus === "requested" ? (
        <div className="mt-5 flex flex-wrap gap-3">
          <button
            className="h-11 rounded-control bg-action px-4 text-base font-semibold text-on-action hover:bg-action-hover disabled:opacity-60"
            disabled={isResponding}
            onClick={() => respondToInspectionRequest("accepted")}
            type="button"
          >
            Accept inspection
          </button>
          <button
            className="h-11 rounded-control border border-line-strong bg-paper px-4 text-base font-medium text-ink hover:bg-sunken disabled:opacity-60"
            disabled={isResponding}
            onClick={() => respondToInspectionRequest("declined")}
            type="button"
          >
            Decline inspection
          </button>
        </div>
      ) : null}

      <div className="mt-6 flex max-h-[60dvh] flex-col gap-3 overflow-y-auto rounded-card bg-sunken p-4">
        {items.length === 0 ? (
          <p className="text-sm text-subtle">
            No messages yet. Send the first follow-up in this chat.
          </p>
        ) : (
          items.map((item) => {
            const isOwn = item.sender_user_id === viewerUserId;

            return (
              <div
                key={item.id}
                className={`max-w-[min(85%,42rem)] rounded-card px-4 py-3 text-base leading-7 ${
                  isOwn
                    ? "self-end bg-action text-on-action"
                    : "self-start bg-paper text-ink-soft"
                }`}
              >
                <p>{item.body}</p>
                <p
                  className={`mt-1 text-sm ${
                    isOwn ? "text-on-action/75" : "text-subtle"
                  }`}
                >
                  {formatDateTime(item.created_at)}
                </p>
              </div>
            );
          })
        )}
      </div>

      <form className="mt-5 flex flex-col gap-3" onSubmit={sendMessage}>
        <textarea
          className="min-h-24 rounded-control border border-line-strong bg-paper px-4 py-3 text-base text-ink"
          maxLength={2000}
          onChange={(event) => setMessageBody(event.target.value)}
          placeholder="Write a message"
          value={messageBody}
        />
        <div className="flex items-center justify-between gap-3">
          <p className="text-sm text-subtle">{messageBody.trim().length}/2000</p>
          <button
            className="inline-flex h-11 items-center rounded-control bg-action px-4 text-base font-semibold text-on-action hover:bg-action-hover disabled:opacity-60"
            disabled={isSending}
            type="submit"
          >
            {isSending ? "Sending..." : "Send message"}
          </button>
        </div>
      </form>

      {error ? <p className="mt-3 text-base text-fix">{error}</p> : null}
      {message ? <p className="mt-3 text-sm text-verified">{message}</p> : null}
    </section>
  );
}
