import Link from "next/link";

import { ListingThumbnail } from "@/features/agents/components/listing-thumbnail";
import type { PerListingRow } from "@/features/agents/dashboard/metrics";
import { formatListingStatus } from "@/features/listings/format";

/**
 * How each listing is doing, in words.
 *
 *   viewers, no requests  → price or photos. People are seeing it and passing.
 *   no viewers            → visibility. Nobody has been shown it at all.
 *   viewers and requests  → working.
 *
 * Only a live listing gets a verdict. "Not being seen" about a draft blames an
 * agent for something that cannot happen yet, so those show their status.
 */
function reading(row: PerListingRow) {
  if (row.status !== "approved") {
    return { text: formatListingStatus(row.status), tone: "text-subtle" };
  }

  if (row.viewers === 0) {
    return { text: "Not being seen", tone: "text-muted" };
  }

  if (row.requests === 0) {
    return { text: "Seen, but not asked about", tone: "text-attention" };
  }

  return { text: "Converting", tone: "text-verified-strong" };
}

export function DashboardListingsTable({
  rows,
}: {
  rows: Array<PerListingRow & { coverUrl: string | null }>;
}) {
  return (
    <ul className="divide-y divide-line">
      {rows.map((row) => {
        const read = reading(row);

        return (
          <li key={row.listingId}>
            {/*
              /agent/listings?focus=<id>, not /agent/listings/<id>, which has
              never existed: every action on a listing already fits on its card.
            */}
            <Link
              className="flex items-center gap-4 py-3 hover:bg-sunken"
              href={`/agent/listings?focus=${row.listingId}`}
            >
              <ListingThumbnail className="h-14 w-14" url={row.coverUrl} />
              <span className="min-w-0 flex-1">
                <span className="line-clamp-2 text-base font-medium leading-snug">
                  {row.title}
                </span>
                <span className={`block text-sm ${read.tone}`}>{read.text}</span>
              </span>
              {/* Zeros on a draft read as failure; it was never shown to anyone. */}
              {row.status === "approved" || row.viewers + row.requests > 0 ? (
                <span className="shrink-0 text-right text-sm tabular-nums text-muted">
                  <span className="block">
                    <strong className="font-semibold text-ink">{row.viewers}</strong>{" "}
                    {row.viewers === 1 ? "viewer" : "viewers"}
                  </span>
                  <span className="block">
                    <strong className="font-semibold text-ink">{row.requests}</strong>{" "}
                    {row.requests === 1 ? "request" : "requests"}
                  </span>
                </span>
              ) : null}
            </Link>
          </li>
        );
      })}
    </ul>
  );
}
