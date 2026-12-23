import Link from "next/link";
import { redirect } from "next/navigation";

import { AddListing } from "@/features/agents/components/add-listing";
import { supportWhatsappUrl } from "@/lib/support-contact";
import {
  getCurrentAgentContext,
  getCurrentAgentListingEntitlement,
} from "@/server/services/agent-service";
import { listAreaChoices } from "@/server/services/area-choices-service";

export const dynamic = "force-dynamic";

export default async function NewAgentListingPage() {
  const [context, entitlement, areas] = await Promise.all([
    getCurrentAgentContext().catch(() => null),
    getCurrentAgentListingEntitlement().catch(() => null),
    listAreaChoices(),
  ]);

  if (!context || !entitlement) {
    redirect("/dashboard");
  }

  const { agentProfile } = context;

  /*
   * Asked before, not after. The server refuses a draft from an agent with no
   * profile, and learning that on the last step means five screens for nothing.
   */
  if (!agentProfile) {
    return (
      <main className="px-page py-6 text-ink md:py-10">
        <h1 className="text-2xl font-bold tracking-tight md:text-4xl">
          First, add your name
        </h1>
        <p className="mt-3 max-w-[65ch] text-base leading-7 text-body md:text-lg">
          Every listing shows who is behind it. It takes a minute, and then you can
          add your first one.
        </p>
        <Link
          className="mt-6 inline-flex h-12 items-center rounded-control bg-action px-5 text-base font-semibold text-on-action hover:bg-action-hover"
          href="/agent/profile"
        >
          Add your name
        </Link>
      </main>
    );
  }

  const isSuspended = agentProfile.verification_status === "suspended";

  return (
    <main className="px-page py-4 text-ink md:py-8">
      <AddListing
        areas={areas}
        freeListingQuota={entitlement.freeListingQuota}
        hasActiveSubscription={Boolean(entitlement.activeSubscription)}
        supportHref={
          isSuspended
            ? supportWhatsappUrl({
                agent: {
                  displayName: agentProfile.display_name,
                  handle: agentProfile.handle,
                },
                topic: "account_suspended",
              })
            : null
        }
        verificationStatus={agentProfile.verification_status}
      />
    </main>
  );
}
