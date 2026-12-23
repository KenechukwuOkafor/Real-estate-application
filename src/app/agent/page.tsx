import Link from "next/link";

import { DashboardChart } from "@/features/agents/components/dashboard-chart";
import { DashboardKpis } from "@/features/agents/components/dashboard-kpis";
import { DashboardListingsTable } from "@/features/agents/components/dashboard-listings-table";
import {
  DEFAULT_RANGE,
  RANGE_OPTIONS,
  type RangeDays,
} from "@/features/agents/dashboard/metrics";
import { formatTimeRemaining } from "@/features/inspections/expiry";
import { getAgentDashboard } from "@/server/services/agent-dashboard-service";

export const dynamic = "force-dynamic";

function parseRange(value: string | undefined): RangeDays {
  const parsed = Number(value);
  return RANGE_OPTIONS.includes(parsed as RangeDays)
    ? (parsed as RangeDays)
    : DEFAULT_RANGE;
}

/**
 * A small mark per kind, and the row itself stays white. Filling the whole row
 * with colour made three routine tasks look like three emergencies.
 */
const ACTION_MARK: Record<string, string> = {
  completion: "bg-attention-line-strong",
  // Not red: a flag is a question, not something the agent must fix.
  hold: "bg-track-strong",
  rejection: "bg-fix",
  request: "bg-action",
  revision: "bg-fix",
  slots: "bg-track-strong",
};

/**
 * Portal home: an agent's answer to "am I getting leads, and am I converting
 * them".
 *
 * ACTIONS ABOVE NUMBERS, on both breakpoints and in that order. An agent's
 * currency is inspection requests, and a request with two hours left on it
 * matters more than any KPI on the page. The previous version led with a
 * three-card status band, which said what state things were in but never what
 * to do about it.
 *
 * The mobile layout is the same content in the same order, not a reshuffle.
 */
export default async function AgentHomePage({
  searchParams,
}: {
  searchParams: Promise<{ range?: string }>;
}) {
  const { range: rangeParam } = await searchParams;
  const dashboard = await getAgentDashboard(parseRange(rangeParam));

  if (!dashboard) {
    return (
      <main className="px-5 py-8 md:px-8 md:py-10">
        <div className="w-full">
          <h1 className="text-2xl font-semibold">Create your agent profile</h1>
          <Link className="mt-3 inline-block underline underline-offset-4" href="/agent/profile">
            Set up your profile
          </Link>
        </div>
      </main>
    );
  }

  if (dashboard.state === "first_run") {
    return <FirstRun verificationStatus={dashboard.entitlement.verificationStatus} />;
  }

  const rangeLabel = `${dashboard.range} days`;

  return (
    <main className="px-page py-6 text-ink md:py-10">
      <div className="flex w-full flex-col gap-8">
        <header>
          <h1 className="text-2xl font-bold tracking-tight md:text-3xl">
            {dashboard.actions.length > 0
              ? "A few things need you."
              : dashboard.state === "dormant"
                ? "Nothing of yours is live."
                : "Everything is running."}
          </h1>
        </header>

        {dashboard.actions.length > 0 ? (
          <section aria-label="Needs you now" className="flex flex-col gap-3">
            <h2 className="text-lg font-semibold">Needs you now</h2>
            <ul className="divide-y divide-line rounded-card border border-line bg-paper">
              {dashboard.actions.map((action) => (
                <li
                  className="flex flex-wrap items-center gap-x-4 gap-y-3 p-4 md:flex-nowrap md:px-5"
                  key={`${action.kind}-${action.href ?? "none"}-${action.title}`}
                >
                  <div className="flex min-w-0 basis-full gap-3 md:flex-1 md:basis-auto">
                    <span
                      aria-hidden="true"
                      className={`mt-2 h-2 w-2 shrink-0 rounded-full ${ACTION_MARK[action.kind] ?? "bg-track-strong"}`}
                    />
                    <div className="min-w-0">
                      <p className="text-base font-semibold">{action.title}</p>
                      <p className="mt-0.5 text-base leading-6 text-muted">
                        {action.detail}
                      </p>
                      {action.minutesLeft !== null ? (
                        <p className="mt-1 text-sm font-medium text-attention">
                          {formatTimeRemaining(action.minutesLeft)}
                        </p>
                      ) : null}
                    </div>
                  </div>
                  {/*
                    No button when there is nowhere to go. An agent out of
                    submission slots has no destination, because there is no
                    billing surface yet, and a button leading somewhere
                    unhelpful is worse than the sentence beside it.
                  */}
                  {action.href && action.hrefLabel ? (
                    <Link
                      className={`ml-5 flex h-11 shrink-0 items-center rounded-control px-4 text-base font-semibold md:ml-0 ${
                        action.kind === "request"
                          ? "bg-action text-on-action hover:bg-action-hover"
                          : "border border-line-strong text-ink hover:bg-sunken"
                      }`}
                      href={action.href}
                    >
                      {action.hrefLabel}
                    </Link>
                  ) : null}
                </li>
              ))}
            </ul>
          </section>
        ) : null}

        {dashboard.state === "dormant" ? (
          <Dormant hasRented={dashboard.hasRentedListings} />
        ) : (
          <section className="flex flex-col gap-3">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h2 className="text-lg font-semibold">Last {rangeLabel}</h2>
              <nav aria-label="Period" className="flex gap-1">
                {RANGE_OPTIONS.map((option) => (
                  <Link
                    // "true", not "page". These are filters, not
                    // destinations — and the shell's rendered test counts
                    // aria-current="page" to prove exactly one nav tab is
                    // marked, so reusing it here would make a range filter
                    // look like a second current page.
                    aria-current={option === dashboard.range ? "true" : undefined}
                    className={`flex h-10 items-center rounded-full px-4 text-sm font-medium ${
                      option === dashboard.range
                        ? "bg-ink text-on-action"
                        : "border border-line-strong text-body hover:border-ink"
                    }`}
                    href={`/agent?range=${option}`}
                    key={option}
                    // The default is 30, not 90: 0033 measured the view
                    // aggregate at roughly 140ms over 30 days against 400ms
                    // over 90, and this runs on every page load.
                    prefetch={false}
                  >
                    {option}d
                  </Link>
                ))}
              </nav>
            </div>

            <DashboardKpis kpis={dashboard.kpis} />
          </section>
        )}

        {/* Side by side once there is room; on a phone, in this order. */}
        <div className="grid items-start gap-8 xl:grid-cols-2 xl:gap-6">
          <section aria-label="Per listing" className="rounded-card border border-line bg-paper p-4 md:p-5">
            <h2 className="text-lg font-semibold">
              {dashboard.state === "dormant" ? "How they did" : "Each listing"}
            </h2>
            <p className="mt-1 max-w-[65ch] text-sm leading-6 text-muted">
              Seen but not asked about usually means the price or the photos.
            </p>
            <div className="mt-2">
              <DashboardListingsTable rows={dashboard.perListing} />
            </div>
          </section>

          <div className="flex flex-col gap-8 empty:hidden xl:gap-6">
            {dashboard.state === "dormant" ? null : (
              <section aria-label="Over time" className="rounded-card border border-line bg-paper p-4 md:p-5">
                <h2 className="text-lg font-semibold">Views and requests</h2>
                <div className="mt-4">
                  <DashboardChart points={dashboard.chart} />
                </div>
              </section>
            )}

            {dashboard.activity.length > 0 ? (
              <section aria-label="Recent activity" className="rounded-card border border-line bg-paper p-4 md:p-5">
                <h2 className="text-lg font-semibold">Recently</h2>
                <ul className="mt-4 flex flex-col gap-3">
                  {dashboard.activity.slice(0, 5).map((item) => (
                    <li className="flex flex-col gap-0.5" key={`${item.kind}-${item.at}-${item.title}`}>
                      <div className="flex flex-wrap items-baseline justify-between gap-2">
                        <Link className="text-base font-medium hover:text-action" href={item.href}>
                          {item.title}
                        </Link>
                        <time className="text-xs text-subtle" dateTime={item.at}>
                          {new Date(item.at).toLocaleDateString("en-NG", {
                            day: "numeric",
                            month: "short",
                          })}
                        </time>
                      </div>
                      <p className="text-sm leading-6 text-muted">{item.detail}</p>
                    </li>
                  ))}
                </ul>
              </section>
            ) : null}
          </div>
        </div>

        <AccountStrip
          freeListingQuota={dashboard.entitlement.freeListingQuota}
          hasSubscription={Boolean(dashboard.entitlement.activeSubscription)}
          verificationStatus={dashboard.entitlement.verificationStatus}
        />
      </div>
    </main>
  );
}

/**
 * The third state, and the one that was unhandled.
 *
 * An agent whose listings are all archived or rejected is not new — there is
 * history worth reading — and not active, because nothing they own can receive
 * a view or a request. Their KPIs going forward are structurally zero, and
 * showing "0 views, down 100%" invites them to fix a listing problem when the
 * truth is that there is no listing.
 *
 * Archiving is terminal (0022: "relisting means creating a new listing"), so
 * there is no restore to offer. The only route out is a new listing, which is
 * what this says. The per-listing table stays visible below as history —
 * knowing how the archived one did is the most useful thing available before
 * writing the next.
 */
/**
 * Dormant, and the branch is the point.
 *
 * A rented listing cannot receive a view or a request, so an agent whose whole
 * portfolio is let is dormant by the only definition that matters here — the
 * numbers going forward are structurally zero. That is why 0036 did NOT put
 * rented into LIVE_OR_BECOMING_LIVE.
 *
 * But the WAY OUT is completely different, and the original copy asserted the
 * harder one for everybody: "archived listings cannot be brought back". For an
 * agent sitting on three let properties that is simply false, and it is false
 * in the expensive direction — it reads as an instruction to spend three
 * submission slots relisting things they already own. Turnover is the common
 * case in student housing, so this is the branch most agents will meet.
 */
function Dormant({ hasRented }: { hasRented: boolean }) {
  return (
    <section className="rounded-card border border-line bg-paper p-5">
      <h2 className="text-lg font-semibold">
        {hasRented ? "Everything you have is taken" : "No live listings"}
      </h2>
      <p className="mt-2 text-sm leading-6 text-body">
        {hasRented ? (
          <>
            Nothing of yours can be found by seekers right now, so there are no
            views or requests to report. That is expected while your properties
            are let — mark one available the moment it frees up and it goes
            straight back into search. It costs nothing and needs no review.
          </>
        ) : (
          <>
            Nothing of yours can be found by seekers right now, so there are no
            views or requests to report. Removed listings cannot be brought back
            — putting a property up again means creating a new listing.
          </>
        )}
      </p>
      <Link
        className="mt-4 inline-flex h-11 items-center rounded-control bg-action px-4 text-base font-semibold text-on-action hover:bg-action-hover"
        href={hasRented ? "/agent/listings" : "/agent/listings/new"}
      >
        {hasRented ? "Go to your listings" : "Start a new listing"}
      </Link>
    </section>
  );
}

/**
 * First run: a checklist instead of a wall of zeros.
 *
 * Every number on this page is zero for a brand-new agent, and zero reads as
 * failure rather than as absence. Three steps in order, because they are
 * genuinely sequential — a listing cannot be submitted before verification.
 */
function FirstRun({ verificationStatus }: { verificationStatus: string }) {
  const steps = [
    {
      done: true,
      href: "/agent/profile",
      label: "Create your agent profile",
    },
    {
      done: verificationStatus === "verified",
      href: "/agent/verification",
      label:
        verificationStatus === "pending_review"
          ? "Verification submitted — we are reviewing it"
          : "Get verified so you can submit listings",
    },
    { done: false, href: "/agent/listings/new", label: "Put up your first listing" },
  ];

  return (
    <main className="px-page py-6 text-ink md:py-10">
      <div className="flex w-full flex-col gap-6">
        <header>
          <h1 className="text-2xl font-bold tracking-tight md:text-3xl">
            Let&apos;s get your first listing up.
          </h1>
          <p className="mt-3 text-sm leading-6 text-body">
            Numbers appear here once you have a listing people can find. Three
            steps, in this order.
          </p>
        </header>

        <ol className="flex flex-col gap-3">
          {steps.map((step, index) => (
            <li
              className="flex items-start gap-3 rounded-tile border border-line bg-card p-4"
              key={step.href}
            >
              <span
                aria-hidden
                className={`mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-xs font-semibold ${
                  step.done ? "bg-verified-fill text-on-action" : "bg-track text-body"
                }`}
              >
                {step.done ? "✓" : index + 1}
              </span>
              <Link className="font-medium underline underline-offset-4" href={step.href}>
                {step.label}
              </Link>
            </li>
          ))}
        </ol>
      </div>
    </main>
  );
}

function AccountStrip({
  freeListingQuota,
  hasSubscription,
  verificationStatus,
}: {
  freeListingQuota: number;
  hasSubscription: boolean;
  verificationStatus: string;
}) {
  return (
    <section
      aria-label="Account"
      className="grid gap-3 rounded-card border border-line bg-paper p-4 md:p-5 sm:grid-cols-3"
    >
      <div>
        <p className="text-sm text-subtle">
          Verification
        </p>
        <p className="mt-0.5 text-base font-medium first-letter:uppercase">
          {verificationStatus === "verified" ? "Verified" : verificationStatus.replace(/_/g, " ")}
        </p>
        {verificationStatus !== "verified" ? (
          <Link className="text-sm underline underline-offset-4" href="/agent/verification">
            Continue
          </Link>
        ) : null}
      </div>
      <div>
        <p className="text-sm text-subtle">
          Submission slots
        </p>
        <p className="mt-0.5 text-base font-medium first-letter:uppercase">
          {hasSubscription ? "Included with your plan" : `${freeListingQuota} left`}
        </p>
      </div>
      <div>
        <p className="text-sm text-subtle">
          Public profile
        </p>
        <Link className="mt-0.5 inline-block text-base font-medium underline underline-offset-4" href="/agent/profile">
          Preview how seekers see you
        </Link>
      </div>
    </section>
  );
}
