"use client";

import Link from "next/link";

import { SupportWhatsAppLink } from "@/components/support-whatsapp-link";
import { moderationHold } from "@/features/agents/moderation-hold";

import type { AgentListingCard as CardModel } from "@/features/agents/listing-cards";
import {
  MarkAvailableButton,
  MarkTakenButton,
} from "@/features/agents/components/listing-availability-buttons";
import { ListingThumbnail } from "@/features/agents/components/listing-thumbnail";
import { ListingImagesForm } from "@/features/agents/components/listing-images-form";
import { RemoveListingButton } from "@/features/agents/components/remove-listing-button";
import { SubmitListingReviewButton } from "@/features/agents/components/submit-listing-review-button";
import { SubmitReadinessChecklist } from "@/features/agents/components/submit-readiness-checklist";
import { submitReadiness } from "@/features/agents/submit-readiness";
import {
  isListingEditable,
  isListingRevisable,
} from "@/features/listings/editability";
import {
  buildListingHref,
  formatListingStatus,
  formatPriceNaira,
} from "@/features/listings/format";
import { formatPriceTerm } from "@/features/listings/rental-duration";

import type { SubmitReadinessInput } from "@/features/agents/submit-readiness";

/**
 * Narrowed from the service's raw string, so a status the checklist does not
 * understand is a build error here rather than a silently wrong checklist item.
 */
type Entitlement = {
  freeListingQuota: number;
  hasActiveSubscription: boolean;
  /** Who is writing, for the routes to a person. Loaded only when one can show. */
  supportAgent?: { displayName: string | null; handle: string | null } | null;
  /** Built on the server, and only for a suspended agent. */
  supportHref?: string | null;
  verificationStatus: SubmitReadinessInput["verificationStatus"];
};

/**
 * How the two numbers read together, in words.
 *
 * The same three situations the dashboard table separates, because the
 * inference is the whole value and it is not obvious from a pair of integers:
 *
 *   viewers, no requests  → price or photos. People are seeing it and passing.
 *   no viewers            → visibility. Nobody has been shown it at all.
 *   viewers and requests  → working.
 */
function reading(card: CardModel) {
  // A taken listing is not in search BY THE AGENT'S OWN DECISION, so a verdict
  // on its traffic is the page blaming them for something they chose. Its
  // numbers are still shown — they are real, and they cover the period before
  // it came off — but the reading is left to the "off the market" line below.
  if (card.status === "rented") {
    return null;
  }

  if (card.tooNew) {
    return { text: "Too new to judge", tone: "text-subtle" };
  }

  if (card.viewers === 0) {
    return { text: "Not being seen", tone: "text-muted" };
  }

  if (card.requests === 0) {
    return { text: "Seen, but not asked about", tone: "text-attention" };
  }

  return { text: "Converting", tone: "text-verified-strong" };
}

function daysSince(iso: string) {
  return Math.max(0, Math.floor((Date.now() - new Date(iso).getTime()) / 86_400_000));
}

const ROW_ACTION =
  "flex h-11 items-center justify-center rounded-control border border-line-strong bg-paper px-4 text-base font-medium text-ink hover:bg-sunken";

const PRIMARY_ACTION =
  "flex h-11 items-center justify-center rounded-control bg-action px-4 text-base font-semibold text-on-action hover:bg-action-hover";

const STATUS_TONE: Record<string, string> = {
  approved: "bg-verified-surface text-verified-strong",
  pending_review: "bg-action-surface text-action-hover",
  rejected: "bg-fix-surface text-fix-strong",
};

export function AgentListingCard({
  card,
  entitlement,
  focused,
}: {
  card: CardModel;
  entitlement: Entitlement;
  focused: boolean;
}) {
  const read = reading(card);
  const hold = moderationHold({
    dispute_reason: card.disputeReason,
    flag_reason: card.flagReason,
    status: card.status,
  });

  // Only where submission is the next step. An approved, taken or removed
  // listing has nothing outstanding.
  const readiness =
    card.status === "draft" || card.status === "rejected"
      ? submitReadiness({
          activeImageCount: card.imageCount,
          area: card.area,
          freeListingQuota: entitlement.freeListingQuota,
          hasActiveSubscription: entitlement.hasActiveSubscription,
          priceNaira: card.priceNaira,
          supportHref: entitlement.supportHref,
          verificationStatus: entitlement.verificationStatus,
        })
      : null;

  // A rented listing's public URL resolves to the honest-absence page, which is
  // exactly what a seeker sees — so "preview as seeker" is accurate there and
  // is deliberately offered. A draft has no public page at all.
  const previewable = isListingRevisable(card.status);

  const outstanding = readiness?.filter((item) => !item.met).length ?? 0;
  const editHref = `/agent/listings/${card.id}/edit`;

  return (
    <article
      className={`scroll-mt-4 p-4 md:p-5 lg:flex lg:items-start lg:gap-8 ${focused ? "bg-action-surface" : ""}`}
      id={card.id}
    >
      <div className="min-w-0 lg:flex-1">
        <div className="flex gap-4">
          <ListingThumbnail
            className="h-24 w-24 md:h-28 md:w-36"
            url={card.coverUrl}
          />

          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <span
                className={`rounded-full px-2.5 py-0.5 text-sm font-medium ${
                  STATUS_TONE[card.status] ?? "bg-sunken-strong text-body"
                }`}
              >
                {formatListingStatus(card.status)}
              </span>
              {card.tooNew ? (
                <span className="text-sm text-subtle">New</span>
              ) : null}
            </div>

            <h2 className="mt-1.5 text-base font-semibold leading-snug md:text-lg">
              {card.title}
            </h2>
            <p className="text-base text-muted">
              <span className="font-semibold text-ink">
                {formatPriceNaira(card.priceNaira)}
              </span>{" "}
              {formatPriceTerm(
                card.rentalDuration as "yearly" | "monthly" | "sublet",
                card.subletMonths,
              )}{" "}
              · {card.area}
            </p>

            {/*
              Shown only where numbers can exist. A row of zeros on a draft reads
              as failure rather than as absence.
            */}
            {card.status === "approved" || card.status === "rented" ? (
              <p className="mt-1 text-sm text-muted">
                {card.viewers} viewer{card.viewers === 1 ? "" : "s"} ·{" "}
                {card.requests} request{card.requests === 1 ? "" : "s"}
                {read ? (
                  <>
                    {" "}
                    · <span className={`font-medium ${read.tone}`}>{read.text}</span>
                  </>
                ) : null}
              </p>
            ) : null}
          </div>
        </div>

        <div className="mt-3 flex max-w-3xl flex-col gap-2 empty:hidden">
          {/* ---------------------------------------------------- signals */}

          {card.status === "rejected" && card.rejectionReason ? (
            <p className="rounded-tile bg-fix-surface px-3.5 py-2.5 text-base leading-6 text-fix-ink">
              Rejected: {card.rejectionReason}
            </p>
          ) : null}

          {/*
            FLAGGED OR DISPUTED: the reason a moderator wrote for the agent,
            beside what it costs and the one thing they can do about it. Not
            rose — a flag is a question, not something they must fix.
          */}
          {hold ? (
            <div className="rounded-tile border border-line-bold bg-sunken px-3.5 py-2.5 text-base leading-6 text-ink-soft">
              <p className="font-medium text-ink">{hold.heading}</p>
              <p className="mt-1">
                <span className="text-muted">{hold.reasonLabel}:</span> {hold.reason}
              </p>
              <p className="mt-1 text-body">{hold.consequence}</p>
              <SupportWhatsAppLink
                agent={entitlement.supportAgent}
                className="mt-2 inline-block font-medium text-ink underline underline-offset-4"
                listing={{ title: card.title }}
                topic={hold.supportTopic}
              />
            </div>
          ) : null}

          {/*
            THE SIGNAL WITH NO OTHER SYMPTOM. The listing is live and looks
            entirely normal; only the correction to it was refused. Before this
            it appeared solely in the dashboard action queue, so an agent
            looking at the listing itself saw nothing wrong with it.
          */}
          {card.revision?.status === "rejected" ? (
            <p className="rounded-tile bg-fix-surface px-3.5 py-2.5 text-base leading-6 text-fix-ink">
              Your change to this listing was refused
              {card.revision.reason ? `: ${card.revision.reason}` : "."} The
              listing is still live with the details a moderator approved.
            </p>
          ) : null}

          {card.revision?.status === "pending_review" ? (
            <p className="rounded-tile bg-sunken-strong px-3.5 py-2.5 text-base leading-6 text-body">
              A change to this listing is with a moderator. It stays live with
              its current details until they decide.
            </p>
          ) : null}

          {/*
            Says what it measures and nothing more. We do not know whether a
            tenancy started or ended — the parties agree that in chat — so this
            cannot claim the sublet is over, and nothing auto-hides on it.
          */}
          {card.subletTermPassed ? (
            <p className="rounded-tile bg-attention-surface px-3.5 py-2.5 text-base leading-6 text-attention-ink">
              {`This sublet has been live longer than the ${card.subletMonths}-month term it advertises.`}{" "}
              It is still in search. If it has gone, mark it as taken; if the
              dates have moved, change the details.
            </p>
          ) : null}

          {card.status === "rented" ? (
            <p className="rounded-tile bg-sunken-strong px-3.5 py-2.5 text-base leading-6 text-body">
              Off the market{card.rentedAt ? ` for ${daysSince(card.rentedAt)} days` : ""}.
              It is not in search and is not taking new requests, but you still
              have it and it is still using no submission slot.
            </p>
          ) : null}

          {card.status === "archived" ? (
            <p className="rounded-tile bg-sunken-strong px-3.5 py-2.5 text-base leading-6 text-body">
              Removed. This listing is no longer visible to seekers and cannot be
              restored — list the property again to bring it back.
            </p>
          ) : null}
        </div>
      </div>

      {/* ------------------------------------------------------ actions

        One button a row, for the likeliest next step. The rest sit behind
        "More", which is a <details> so they work before the page hydrates.
      */}
      <div className="mt-3 flex flex-wrap items-start gap-2 empty:hidden lg:mt-0 lg:w-96 lg:shrink-0 lg:justify-end">
        {isListingEditable(card.status) ? (
          <Link
            className={outstanding > 0 ? PRIMARY_ACTION : ROW_ACTION}
            href={editHref}
          >
            {card.status === "rejected" ? "Fix and edit" : "Edit"}
          </Link>
        ) : null}

        {isListingRevisable(card.status) ? (
          <Link className={ROW_ACTION} href={editHref}>
            Change details
          </Link>
        ) : null}

        {card.status === "rented" ? (
          <MarkAvailableButton listingId={card.id} />
        ) : null}

        {readiness && outstanding === 0 ? (
          <SubmitListingReviewButton listingId={card.id} />
        ) : null}

        {readiness ? (
          <Disclosure
            label={
              outstanding > 0
                ? `${outstanding} ${outstanding === 1 ? "thing" : "things"} left before review`
                : "Photos and checklist"
            }
          >
            <SubmitReadinessChecklist items={readiness} />
            <ListingImagesForm listingId={card.id} />
          </Disclosure>
        ) : null}

        {previewable ? (
          <Disclosure label="More">
            <Link
              className={ROW_ACTION}
              href={buildListingHref(card.slug, card.publicUuid)}
              rel="noreferrer"
              target="_blank"
            >
              Preview as seeker
            </Link>
            {card.status === "approved" ? (
              <>
                <MarkTakenButton listingId={card.id} listingTitle={card.title} />
                <RemoveListingButton
                  listingId={card.id}
                  listingTitle={card.title}
                />
              </>
            ) : null}
          </Disclosure>
        ) : null}
      </div>
    </article>
  );
}

function Disclosure({
  children,
  label,
}: {
  children: React.ReactNode;
  label: string;
}) {
  return (
    <details className="group open:basis-full">
      <summary className="flex h-11 w-fit cursor-pointer list-none items-center gap-1.5 rounded-control px-3 text-base font-medium text-body hover:bg-sunken-strong [&::-webkit-details-marker]:hidden">
        {label}
        <svg
          aria-hidden="true"
          className="h-4 w-4 transition-transform group-open:rotate-180 motion-reduce:transition-none"
          fill="none"
          stroke="currentColor"
          strokeWidth={2}
          viewBox="0 0 24 24"
        >
          <path d="m6 9 6 6 6-6" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </summary>
      <div className="mt-2 flex max-w-md flex-col gap-2">{children}</div>
    </details>
  );
}
