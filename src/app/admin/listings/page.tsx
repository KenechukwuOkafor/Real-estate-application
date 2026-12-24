/* eslint-disable @next/next/no-img-element */
import { redirect } from "next/navigation";

import { AgentSuspensionControl } from "@/features/admin/components/agent-suspension-control";
import {
  ListingModerationActions,
  type ModerationListingStatus,
} from "@/features/admin/components/listing-moderation-actions";
import { formatSubmittedAt } from "@/features/admin/format";
import {
  formatAmenity,
  formatListingStatus,
  formatPriceNaira,
} from "@/features/listings/format";
import { formatRentalDuration } from "@/features/listings/rental-duration";
import { ListingRevisionActions } from "@/features/admin/components/listing-revision-actions";
import { listingRevisionDiff } from "@/features/admin/listing-revision-diff";
import {
  listAdminListingRevisionQueue,
  listAdminModerationQueue,
  listSuspendedAgentsForAdmin,
} from "@/server/services/admin-service";
import { getSupabaseAdminClient } from "@/lib/db/supabase";
import { signListingImagePaths } from "@/server/services/listing-media-service";

export const dynamic = "force-dynamic";

const moderationSections = [
  {
    description: "New submissions waiting for an approval decision.",
    status: "pending_review",
    title: "Pending review",
  },
  {
    description: "Listings that need additional manual review before they can return live.",
    status: "flagged",
    title: "Flagged",
  },
  {
    description: "Listings hidden while ownership or trust concerns are resolved.",
    status: "under_dispute",
    title: "Under dispute",
  },
] as const;

export default async function AdminListingsPage() {
  const listings = await listAdminModerationQueue().catch(() => null);

  if (!listings) {
    redirect("/dashboard");
  }

  // Moderation reviews listings before they are approved, so these images are
  // exactly the ones the public storage policy withholds. Signed with the
  // service-role client because that is what admin-service already uses for
  // the queue itself; the admin storage policy would permit it either way.
  // A separate queue, deliberately. Reviewing a change is a different task from
  // reviewing a listing, and mixing them would make a moderator re-read
  // listings they already approved to find the line that moved.
  const pendingRevisions = await listAdminListingRevisionQueue().catch(() => []);

  // Every suspended agent, whether or not they still have a listing here. Without
  // this, Suspend on a queue row would be a one-way door: once the agent's
  // listings left the queue there would be no Reinstate button anywhere.
  const suspendedAgents = await listSuspendedAgentsForAdmin().catch(() => []);

  const signedImages = await signListingImagePaths(
    getSupabaseAdminClient(),
    listings.flatMap((listing) =>
      (listing.listing_images ?? []).map((image) => image.storage_path),
    ),
  );

  const listingsByStatus = Object.fromEntries(
    moderationSections.map((section) => [
      section.status,
      listings
        .filter((listing) => listing.status === section.status)
        .sort((a, b) => {
          const left = a.submitted_at ? new Date(a.submitted_at).getTime() : 0;
          const right = b.submitted_at ? new Date(b.submitted_at).getTime() : 0;
          return left - right;
        }),
    ]),
  ) as Record<(typeof moderationSections)[number]["status"], typeof listings>;

  return (
    <main className="min-h-screen bg-ground px-page py-6 md:py-10 text-ink">
      <div className="flex w-full flex-col gap-6">
        <header>
          <h1 className="text-2xl font-bold tracking-tight md:text-4xl">
            Listings to review
          </h1>
        </header>

        {suspendedAgents.length > 0 ? (
          <section className="rounded-card border border-fix-line bg-paper p-6">
            <p className="text-sm font-medium text-fix-ink">
              Suspended agents
            </p>
            <p className="mt-2 text-base leading-6 text-body">
              Hidden from seekers and unable to submit. Their conversations and
              inspections continue. Reinstating returns them to verified.
            </p>
            <ul className="mt-4 flex flex-col gap-3">
              {suspendedAgents.map((agent) => (
                <li key={agent.id}>
                  <AgentSuspensionControl
                    agentName={agent.display_name}
                    agentProfileId={agent.id}
                    suspensionReason={agent.suspension_reason}
                    verificationStatus="suspended"
                  />
                </li>
              ))}
            </ul>
          </section>
        ) : null}

        {listings.length === 0 ? (
          <div className="rounded-card bg-sunken p-8 text-muted">
            No listings currently require moderation.
          </div>
        ) : null}

        {pendingRevisions.length > 0 ? (
          <section className="rounded-card border border-attention-line bg-attention-surface p-6">
            <p className="text-sm font-medium text-attention-ink">
              Changes awaiting review
            </p>
            <h2 className="mt-2 text-2xl font-semibold">
              {pendingRevisions.length} proposed change
              {pendingRevisions.length === 1 ? "" : "s"}
            </h2>
            <p className="mt-2 text-base leading-6 text-attention-ink">
              These listings are live and showing their current details. Only
              what changed is listed below.
            </p>

            <div className="mt-5 grid gap-4">
              {pendingRevisions.map((revision) => {
                const current = revision.listings;
                const changes = listingRevisionDiff(
                  {
                    amenities: (current?.amenities as string[]) ?? [],
                    description: current?.description ?? "",
                    priceNaira: current?.price_naira ?? 0,
                    rentalDuration: current?.rental_duration ?? "yearly",
                    subletMonths: current?.sublet_months ?? null,
                    title: current?.title ?? "",
                  },
                  {
                    amenities: (revision.amenities as string[]) ?? [],
                    description: revision.description,
                    priceNaira: revision.price_naira,
                    rentalDuration: revision.rental_duration,
                    subletMonths: revision.sublet_months,
                    title: revision.title,
                  },
                );

                return (
                  <article
                    key={revision.id}
                    className="rounded-tile border border-line bg-paper p-5"
                  >
                    <p className="text-sm text-muted">
                      {current?.agent_profiles?.display_name ?? "Unknown agent"}
                    </p>
                    <h3 className="mt-1 text-lg font-semibold">{current?.title}</h3>

                    {changes.length === 0 ? (
                      <p className="mt-3 text-sm text-muted">
                        Nothing differs from the live listing.
                      </p>
                    ) : (
                      <dl className="mt-4 grid gap-3">
                        {changes.map((change) => (
                          <div key={change.label} className="text-sm">
                            <dt className="font-medium text-ink">
                              {change.label}
                            </dt>
                            <dd className="mt-1 flex flex-col gap-1 sm:flex-row sm:gap-3">
                              <span className="text-subtle line-through">
                                {change.before}
                              </span>
                              <span className="text-verified">{change.after}</span>
                            </dd>
                          </div>
                        ))}
                      </dl>
                    )}

                    <div className="mt-5">
                      <ListingRevisionActions revisionId={revision.id} />
                    </div>
                  </article>
                );
              })}
            </div>
          </section>
        ) : null}

        {moderationSections.map((section) => {
          const sectionListings = listingsByStatus[section.status];

          return (
            <section key={section.status} className="flex flex-col gap-4">
              <div className="mt-4 border-t border-line pt-6">
                <div className="flex items-center justify-between gap-4">
                  <div>
                    <h2 className="text-2xl font-semibold tracking-tight">{section.title}</h2>
                    <p className="mt-1 text-sm text-muted">{section.description}</p>
                  </div>
                  <p className="rounded-full shrink-0 bg-sunken-strong px-3 py-1 text-sm font-medium text-body">
                    {sectionListings.length} listing
                    {sectionListings.length === 1 ? "" : "s"}
                  </p>
                </div>
              </div>

              {sectionListings.length === 0 ? (
                <div className="rounded-card bg-sunken p-6 text-sm text-subtle">
                  Nothing in this queue right now.
                </div>
              ) : null}

              {sectionListings.map((listing) => {
                const activeImages = (listing.listing_images ?? [])
                  .filter((image) => !image.deleted_at)
                  .sort((left, right) => left.position - right.position);

                return (
                  <article
                    key={listing.id}
                    className="rounded-card border border-line bg-paper p-4 md:p-5"
                  >
                    <div className="flex flex-col gap-6 lg:flex-row lg:items-start lg:justify-between">
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap gap-2 text-sm font-medium text-subtle">
                          <span>{formatListingStatus(listing.status)}</span>
                          <span>{listing.property_type.replaceAll("_", " ")}</span>
                          {/*
                            Called out rather than left to be read off the price.
                            A moderator approving a sublet is approving a
                            materially different offer — someone else's lease for
                            a fixed run of months — and the decision should not
                            depend on noticing a suffix further down the card.
                          */}
                          {listing.rental_duration === "sublet" ? (
                            <span className="rounded-full bg-attention-surface px-2.5 py-0.5 font-medium text-attention-ink">
                              Sublet
                              {listing.sublet_months
                                ? ` · ${listing.sublet_months} month${
                                    listing.sublet_months === 1 ? "" : "s"
                                  }`
                                : ""}
                            </span>
                          ) : null}
                          <span>{listing.bedrooms} bed</span>
                          <span>{listing.bathrooms} bath</span>
                          <span>{activeImages.length} image{activeImages.length === 1 ? "" : "s"}</span>
                        </div>
                        <h3 className="mt-2 text-2xl font-semibold">{listing.title}</h3>
                        <p className="mt-2 max-w-[75ch] whitespace-pre-line text-base leading-7 text-body">
                          {listing.description}
                        </p>
                        <div className="mt-4 flex flex-wrap gap-x-6 gap-y-2 text-base text-muted">
                          <span>
                            Agent: {listing.agent_profiles?.display_name ?? "Unknown"}
                          </span>
                          <span>Area: {listing.area}</span>
                          <span>
                            Location: {listing.city}, {listing.state}
                          </span>
                          <span>
                            Price: {formatPriceNaira(listing.price_naira)}{" "}
                            {formatRentalDuration(
                              listing.rental_duration,
                              listing.sublet_months,
                            )}
                          </span>
                          <span>
                            Submitted: {formatSubmittedAt(listing.submitted_at)}
                          </span>
                        </div>
                        {/*
                          Reviewed because it is published. Seekers read these as
                          facts about the place, and a moderator who is not shown
                          one cannot be said to have checked it. The same goes for
                          photos below: every one, never the first few.
                        */}
                        <p className="mt-2 text-base text-muted">
                          Amenities:{" "}
                          {((listing.amenities as string[]) ?? [])
                            .map(formatAmenity)
                            .join(", ") || "None listed"}
                        </p>
                        {listing.rejection_reason ? (
                          <p className="mt-4 rounded-tile bg-fix-surface px-4 py-3 text-sm text-fix-strong">
                            Rejection reason: {listing.rejection_reason}
                          </p>
                        ) : null}
                        {listing.flag_reason ? (
                          <p className="mt-4 rounded-tile bg-attention-surface px-4 py-3 text-sm text-attention-ink">
                            Flag reason: {listing.flag_reason}
                          </p>
                        ) : null}
                        {listing.dispute_reason ? (
                          <p className="mt-4 rounded-tile bg-sunken px-4 py-3 text-sm text-ink-soft">
                            Dispute reason: {listing.dispute_reason}
                          </p>
                        ) : null}
                        {activeImages.length > 0 ? (
                          <div className="mt-5 grid grid-cols-2 gap-3 md:grid-cols-3 2xl:grid-cols-5">
                            {/*
                              A plain img, for the same reason listing-card.tsx
                              uses one: these are short-lived signed URLs into a
                              private bucket.

                              next/image was throwing outright — the Supabase
                              host is not in next.config's remotePatterns, and
                              there is no images block at all — which returned
                              500 for the whole moderation queue whenever a
                              listing had a cover image, which is all of them.
                              An admin could not moderate.

                              Configuring the host would have fixed the crash
                              and left something worse: next/image proxies
                              through /_next/image and caches the optimised
                              copy, so a private object would be served from
                              that cache after its 60-second signature expired.
                              ADR-033 made these buckets private on purpose.

                              Images that failed to sign are skipped rather than
                              rendered with src="", which is itself invalid.
                            */}
                            {activeImages
                              .map((image) => ({
                                id: image.id,
                                url: signedImages.get(image.storage_path) ?? null,
                              }))
                              .filter(
                                (image): image is { id: string; url: string } =>
                                  image.url !== null,
                              )
                              .map((image) => (
                                <a
                                  key={image.id}
                                  className="block overflow-hidden rounded-tile bg-track focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-action"
                                  href={image.url}
                                  rel="noreferrer"
                                  target="_blank"
                                >
                                  <img
                                    alt={`${listing.title}, open full size`}
                                    className="aspect-[4/3] w-full object-cover"
                                    loading="lazy"
                                    src={image.url}
                                  />
                                </a>
                              ))}
                          </div>
                        ) : null}
                      </div>

                      <div className="flex min-w-[320px] flex-col gap-4 lg:max-w-sm">
                        <ListingModerationActions
                          listingId={listing.id}
                          listingStatus={listing.status as ModerationListingStatus}
                        />
                        {listing.agent_profiles ? (
                          <AgentSuspensionControl
                            agentName={listing.agent_profiles.display_name}
                            agentProfileId={listing.agent_profiles.id}
                            suspensionReason={listing.agent_profiles.suspension_reason}
                            verificationStatus={listing.agent_profiles.verification_status}
                          />
                        ) : null}
                      </div>
                    </div>
                  </article>
                );
              })}
            </section>
          );
        })}
      </div>
    </main>
  );
}
