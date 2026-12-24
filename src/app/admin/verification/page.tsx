import { redirect } from "next/navigation";

import { VerificationReviewActions } from "@/features/admin/components/verification-review-actions";
import { formatSubmittedAt } from "@/features/admin/format";
import { getSupabaseAdminClient } from "@/lib/db/supabase";
import { listAdminVerificationQueue } from "@/server/services/admin-service";
import { listVerificationDocumentsForSubmissions } from "@/server/repositories/agents-repository";
import { signVerificationDocumentPaths } from "@/server/services/listing-media-service";

export const dynamic = "force-dynamic";

export default async function AdminVerificationPage() {
  const submissions = await listAdminVerificationQueue().catch(() => null);

  if (!submissions) {
    redirect("/dashboard");
  }

  // Documents are rows now, not a jsonb blob of agent-typed links, and they
  // live in a private bucket. Rendering them means minting short-lived signed
  // URLs — 60 seconds, because an admin review renders once and these are
  // government IDs. A public link would defeat BR-MEDIA-003 entirely.
  const adminClient = getSupabaseAdminClient();
  const documentRows = await listVerificationDocumentsForSubmissions(
    adminClient,
    submissions.map((submission) => submission.id),
  );
  const signedDocuments = await signVerificationDocumentPaths(
    adminClient,
    documentRows.map((row) => row.storage_path),
  );
  const documentsBySubmission = new Map<string, typeof documentRows>();
  for (const row of documentRows) {
    const existing = documentsBySubmission.get(row.agent_verification_submission_id) ?? [];
    existing.push(row);
    documentsBySubmission.set(row.agent_verification_submission_id, existing);
  }

  return (
    <main className="min-h-screen bg-ground px-page py-6 md:py-10 text-ink">
      <div className="flex w-full flex-col gap-6">
        <header>
          <h1 className="text-2xl font-bold tracking-tight md:text-4xl">
            Agents to verify
          </h1>
        </header>

        {submissions.length === 0 ? (
          <div className="rounded-card bg-sunken p-8 text-muted">
            No verification submissions currently require review.
          </div>
        ) : null}

        <section className="grid gap-5">
          {submissions.map((submission) => {
            const documents = documentsBySubmission.get(submission.id) ?? [];

            return (
              <article
                key={submission.id}
                className="rounded-card border border-line bg-paper p-4 md:p-5"
              >
                <div className="flex flex-col gap-6 lg:flex-row lg:items-start lg:justify-between">
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap gap-2 text-sm font-medium text-subtle">
                      <span>{submission.agent_profiles?.verification_status ?? "unknown"}</span>
                      <span>Submitted {formatSubmittedAt(submission.submitted_at)}</span>
                    </div>
                    <h2 className="mt-2 text-2xl font-semibold">
                      {submission.full_legal_name}
                    </h2>
                    <p className="mt-2 text-base text-body">
                      Agent: {submission.agent_profiles?.display_name ?? "Unknown"}
                    </p>
                    {submission.agent_profiles?.bio ? (
                      <p className="mt-3 text-base leading-7 text-body">
                        {submission.agent_profiles.bio}
                      </p>
                    ) : null}
                    {submission.notes ? (
                      <p className="mt-4 rounded-tile bg-sunken px-4 py-3 text-sm text-ink-soft">
                        Reviewer notes from agent: {submission.notes}
                      </p>
                    ) : null}

                    <div className="mt-5 grid gap-3 2xl:grid-cols-2">
                      {documents.length === 0 ? (
                        <p className="text-sm text-subtle">
                          No documents were uploaded with this submission.
                        </p>
                      ) : (
                        documents.map((document) => {
                          const signedUrl = signedDocuments.get(document.storage_path);

                          return (
                            <a
                              key={document.id}
                              className="rounded-tile border border-line bg-sunken px-4 py-3 text-sm text-ink-soft hover:bg-sunken-strong"
                              href={signedUrl ?? undefined}
                              rel="noreferrer"
                              target="_blank"
                            >
                              <span className="font-medium">
                                {document.document_type.replaceAll("_", " ")}
                              </span>
                              <span className="ml-2 text-subtle">
                                {document.mime_type} ·{" "}
                                {Math.round(document.size_bytes / 1024)} KB
                              </span>
                              {/*
                                The original filename is shown here and nowhere
                                else. BR-MEDIA-004 keeps it out of the storage
                                path and out of every URL; it survives only as
                                a database column so a reviewer has some human
                                context for what they are looking at.
                              */}
                              {document.original_filename ? (
                                <span className="mt-1 block text-xs text-subtle">
                                  uploaded as {document.original_filename}
                                </span>
                              ) : null}
                              <span className="mt-1 block text-xs text-subtle">
                                Link expires in 60 seconds
                              </span>
                            </a>
                          );
                        })
                      )}
                    </div>
                  </div>

                  <div className="min-w-[320px] lg:max-w-sm">
                    <VerificationReviewActions submissionId={submission.id} />
                  </div>
                </div>
              </article>
            );
          })}
        </section>
      </div>
    </main>
  );
}
