import Link from "next/link";
import { redirect } from "next/navigation";

import { CancelInspectionRequest } from "@/features/inspections/components/cancel-inspection-request";
import { InspectionCountdown } from "@/features/inspections/components/inspection-countdown";
import { formatTimeRemaining } from "@/features/inspections/expiry";
import {
  SEEKER_STATUS_CLASSES,
  SEEKER_STATUS_LABEL,
  seekerStatusDetail,
} from "@/features/inspections/seeker-status";
import { listCurrentSeekerInspectionRequests } from "@/server/services/inspection-service";
import { getCurrentAppUser } from "@/server/services/user-sync-service";

export const dynamic = "force-dynamic";

function formatRequestedAt(value: string) {
  return new Date(value).toLocaleDateString("en-NG", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

function roleShortcut(roles: string[]) {
  if (roles.includes("admin")) {
    return { href: "/admin/verification", label: "Admin review" };
  }

  if (roles.includes("agent")) {
    return { href: "/agent", label: "Agent workspace" };
  }

  return null;
}

/**
 * The seeker's home.
 *
 * This page was a 96-line stub: a welcome line, role chips, and four shortcut
 * links duplicating navigation the header's account menu already provides. It
 * answered "where can I go", which nobody was asking.
 *
 * A seeker's real question is what happened to the things they asked for. An
 * agent has had an inbox with countdowns and honest expiry since the last
 * slice; a seeker learned an agent had accepted by noticing a new conversation
 * appear, and learned one had expired by never hearing anything at all. So the
 * dashboard becomes that list rather than a page linking to it — a second page
 * would have left this one empty of content.
 *
 * The role shortcut survives as one link, because an agent still needs a way
 * across to their workspace.
 */
export default async function DashboardPage() {
  const result = await getCurrentAppUser();

  if (!result || result.roles.length === 0) {
    redirect("/onboarding");
  }

  const requests = await listCurrentSeekerInspectionRequests();
  const waiting = requests.filter(
    (request) => request.effectiveStatus === "requested",
  );
  const shortcut = roleShortcut(result.roles);

  return (
    <main className="px-page py-6 text-ink md:py-10">
      <div className="flex w-full flex-col gap-6">
        <header>
          <h1 className="text-2xl font-bold tracking-tight md:text-4xl">
            {waiting.length === 0
              ? "Nothing waiting on an answer."
              : `${waiting.length} ${waiting.length === 1 ? "request is" : "requests are"} waiting for a reply.`}
          </h1>
          <p className="mt-2 max-w-[65ch] text-base leading-7 text-muted">
            An agent has 48 hours to answer. After that the request closes and
            you can ask again, or look elsewhere.
          </p>

          <div className="mt-6 flex flex-wrap gap-3">
            <Link
              className="inline-flex h-11 items-center rounded-control bg-action px-4 text-base font-semibold text-on-action hover:bg-action-hover"
              href="/"
            >
              Browse listings
            </Link>
            <Link
              className="inline-flex h-11 items-center rounded-control border border-line-strong bg-paper px-4 text-base font-medium text-ink hover:bg-sunken"
              href="/chats"
            >
              Chats
            </Link>
            {shortcut ? (
              <Link
                className="inline-flex h-11 items-center rounded-control border border-line-strong bg-paper px-4 text-base font-medium text-ink hover:bg-sunken"
                href={shortcut.href}
              >
                {shortcut.label}
              </Link>
            ) : null}
          </div>
        </header>

        {requests.length === 0 ? (
          <section className="rounded-card bg-sunken p-8 text-center">
            <p className="text-base font-medium text-ink">
              You have not asked to see anywhere yet.
            </p>
            <p className="mx-auto mt-2 max-w-md text-base leading-6 text-muted">
              Send an inspection request from any listing and it will appear
              here, with how long the agent has left to answer.
            </p>
            <Link
              className="mt-5 inline-flex h-11 items-center rounded-control bg-action px-4 text-base font-semibold text-on-action hover:bg-action-hover"
              href="/"
            >
              Find a place
            </Link>
          </section>
        ) : null}

        <ul className="grid items-start gap-4 xl:grid-cols-2">
          {requests.map((request) => {
            const isWaiting = request.effectiveStatus === "requested";
            const isExpired = request.effectiveStatus === "expired";
            const isAccepted = request.effectiveStatus === "accepted";
            const isLapsed = request.effectiveStatus === "lapsed";
            const isCompleted = request.effectiveStatus === "completed";

            return (
              <li
                className={`rounded-card border border-line p-4 md:p-5 ${
                  isExpired || isLapsed ? "bg-sunken" : "bg-paper"
                }`}
                key={request.id}
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-lg font-semibold text-ink">
                      {request.listingSlug ? (
                        <Link
                          className="underline underline-offset-4"
                          href={`/listings/${request.listingSlug}`}
                        >
                          {request.listingTitle}
                        </Link>
                      ) : (
                        request.listingTitle
                      )}
                    </p>
                    <p className="mt-1 text-base text-muted">
                      You asked {request.agentName}
                    </p>
                    <p className="mt-1 text-sm text-subtle">
                      Sent {formatRequestedAt(request.requestedAt)}
                    </p>
                  </div>

                  <div className="flex flex-col items-end gap-1.5">
                    <span
                      className={`rounded-full px-3 py-1 text-sm font-medium ${
                        SEEKER_STATUS_CLASSES[request.effectiveStatus]
                      }`}
                    >
                      {SEEKER_STATUS_LABEL[request.effectiveStatus]}
                    </span>

                    {/*
                      The countdown a seeker has never been shown. It is the
                      honest version of what happens today, which is silence:
                      the request really is live, and it really does run out.
                    */}
                    {isWaiting && request.expiresAt ? (
                      <InspectionCountdown
                        deadline={request.expiresAt}
                        initialLabel={
                          formatTimeRemaining(request.minutesRemaining) ??
                          "Expired"
                        }
                      />
                    ) : null}
                  </div>
                </div>

                {isExpired ? (
                  /*
                    What a seeker does with silence.
                    
                    Re-requesting is possible again now that blocksNewRequest
                    ignores expired requests, so "Ask again" is offered — but
                    not first. A seeker whose request went unanswered has
                    learned something about this agent, and leading with "ask
                    again" would ask them to ignore it. Leading with somewhere
                    else to look does not.
                  */
                  <div className="mt-5 border-t border-line pt-4">
                    <p className="text-base text-muted">
                      {seekerStatusDetail("expired", request.agentName)}
                    </p>
                    <div className="mt-3 flex flex-wrap gap-3">
                      <Link
                        className="inline-flex h-11 items-center rounded-control bg-action px-4 text-base font-semibold text-on-action hover:bg-action-hover"
                        href={`/?${request.similarListingsQuery}`}
                      >
                        See similar places
                      </Link>
                      {request.listingSlug ? (
                        <Link
                          className="inline-flex h-11 items-center rounded-control border border-line-strong bg-paper px-4 text-base font-medium text-ink hover:bg-sunken"
                          href={`/listings/${request.listingSlug}`}
                        >
                          Ask again
                        </Link>
                      ) : null}
                    </div>
                  </div>
                ) : null}

                {/*
                  The conversation outlives the inspection, in every direction
                  it can end. A lapse especially must not take it away: the
                  visit may well have been rearranged in this very thread, and
                  hiding it would punish the seeker for the agent's silence.
                  Whether a thread is worth offering is decided server-side —
                  see conversationExists.
                */}
                {request.hasConversation && request.chatId ? (
                  <div className="mt-5 border-t border-line pt-4">
                    <Link
                      className="inline-flex h-11 items-center gap-2 rounded-control bg-action px-4 text-base font-semibold text-on-action hover:bg-action-hover"
                      href={`/chats/${request.chatId}`}
                    >
                      Open the conversation
                      {request.unreadMessageCount > 0 ? (
                        <span className="rounded-full bg-paper/20 px-2 py-0.5 text-xs">
                          {request.unreadMessageCount} new
                        </span>
                      ) : null}
                    </Link>
                  </div>
                ) : null}

                {isWaiting || isAccepted ? (
                  /*
                    The seeker's own exit, and the reason it exists: without it
                    somebody who cannot attend leaves the row to lapse, and the
                    lapse count 0030 started keeping would record it against an
                    agent who did nothing wrong.
                  */
                  <div className="mt-5 border-t border-line pt-4">
                    <CancelInspectionRequest
                      agentName={request.agentName}
                      inspectionRequestId={request.id}
                      wasAccepted={isAccepted}
                    />
                  </div>
                ) : null}

                {isLapsed ? (
                  /*
                    Worded like the expired case, and for the same reason. The
                    seeker did nothing wrong, and nobody knows whether the visit
                    happened — only that the agent never said. "Ask again" is
                    offered because blocksNewRequest no longer blocks a lapsed
                    row, but it does not lead: somewhere else to look does.
                  */
                  <div className="mt-5 border-t border-line pt-4">
                    <p className="text-base text-muted">
                      {seekerStatusDetail("lapsed", request.agentName)}
                    </p>
                    <div className="mt-3 flex flex-wrap gap-3">
                      <Link
                        className="inline-flex h-11 items-center rounded-control bg-action px-4 text-base font-semibold text-on-action hover:bg-action-hover"
                        href={`/?${request.similarListingsQuery}`}
                      >
                        See similar places
                      </Link>
                      {request.listingSlug ? (
                        <Link
                          className="inline-flex h-11 items-center rounded-control border border-line-strong bg-paper px-4 text-base font-medium text-ink hover:bg-sunken"
                          href={`/listings/${request.listingSlug}`}
                        >
                          Ask again
                        </Link>
                      ) : null}
                    </div>
                  </div>
                ) : null}

                {isCompleted ? (
                  <div className="mt-5 border-t border-line pt-4">
                    <p className="text-base text-muted">
                      {seekerStatusDetail("completed", request.agentName)}
                    </p>
                  </div>
                ) : null}

                {request.effectiveStatus === "declined" ? (
                  <div className="mt-5 border-t border-line pt-4">
                    <p className="text-base text-muted">
                      {seekerStatusDetail("declined", request.agentName)}
                    </p>
                    <Link
                      className="mt-3 inline-flex h-11 items-center rounded-control bg-action px-4 text-base font-semibold text-on-action hover:bg-action-hover"
                      href={`/?${request.similarListingsQuery}`}
                    >
                      See similar places
                    </Link>
                  </div>
                ) : null}
              </li>
            );
          })}
        </ul>
      </div>
    </main>
  );
}
