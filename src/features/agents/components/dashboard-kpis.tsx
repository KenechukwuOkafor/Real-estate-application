import { formatReplyTime } from "@/features/agents/dashboard/metrics";

type Kpis = {
  medianReply: { deltaPercent: number | null; value: number | null };
  newRequests: { deltaPercent: number | null; value: number };
  responseRate: {
    answerable: number;
    answered: number;
    deltaPercent: number | null;
    value: number | null;
  };
  views: { deltaPercent: number | null; value: number };
};

/**
 * A delta, or nothing at all. The service withholds one when the previous
 * period was too small to compare against (see comparableDelta).
 *
 * A fall is stated in grey, not red: red in this portal means "fix this", and
 * fewer views in a quiet month is not something an agent did wrong.
 */
function Delta({
  lowerIsBetter = false,
  percent,
}: {
  lowerIsBetter?: boolean;
  percent: number | null;
}) {
  if (percent === null) {
    return null;
  }

  const good = lowerIsBetter ? percent < 0 : percent > 0;

  return (
    <span
      className={`block text-sm ${good ? "font-medium text-verified" : "text-subtle"}`}
    >
      {percent > 0 ? "+" : ""}
      {percent}% vs previous
    </span>
  );
}

function Card({
  children,
  detail,
  label,
}: {
  children: React.ReactNode;
  detail?: React.ReactNode;
  label: string;
}) {
  return (
    <div className="bg-paper p-4 md:p-5">
      <p className="text-sm text-subtle">{label}</p>
      <p className="mt-1 text-2xl font-bold tracking-tight text-ink md:text-3xl">
        {children}
      </p>
      {detail ? <div className="mt-1">{detail}</div> : null}
    </div>
  );
}

export function DashboardKpis({ kpis }: { kpis: Kpis }) {
  return (
    <section aria-label="Performance" className="grid grid-cols-2 gap-px overflow-hidden rounded-card border border-line bg-line xl:grid-cols-4">
      <Card
        label="New requests"
        detail={<Delta percent={kpis.newRequests.deltaPercent} />}
      >
        {kpis.newRequests.value}
      </Card>

      <Card label="Listing views" detail={<Delta percent={kpis.views.deltaPercent} />}>
        {kpis.views.value}
      </Card>

      <Card
        label="Response rate"
        detail={
          <>
            {/*
              The raw fraction, always. "86%" means nothing without "12 of 14":
              one answered request out of one is also 100%, and an agent cannot
              tell those apart from the percentage alone.
            */}
            <span className="block text-sm text-muted">
              {kpis.responseRate.answerable === 0
                ? "Nothing needing an answer yet"
                : `${kpis.responseRate.answered} of ${kpis.responseRate.answerable} answered in time`}
            </span>
            <Delta percent={kpis.responseRate.deltaPercent} />
          </>
        }
      >
        {kpis.responseRate.value === null
          ? "—"
          : `${Math.round(kpis.responseRate.value * 100)}%`}
      </Card>

      <Card
        label="Median reply"
        detail={<Delta percent={kpis.medianReply.deltaPercent} lowerIsBetter />}
      >
        {formatReplyTime(kpis.medianReply.value)}
      </Card>
    </section>
  );
}
