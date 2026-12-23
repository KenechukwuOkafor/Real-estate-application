import Link from "next/link";
import { redirect } from "next/navigation";

import { AgentAvatarForm } from "@/features/agents/components/agent-avatar-form";
import { AgentProfileForm } from "@/features/agents/components/agent-profile-form";
import { getAgentOnboardingContext } from "@/server/services/agent-service";
import { signAgentAvatarPath } from "@/server/services/listing-media-service";
import { createSupabaseAuthenticatedClient } from "@/lib/db/supabase/authenticated";

export const dynamic = "force-dynamic";

export default async function AgentProfilePage() {
  const context = await getAgentOnboardingContext().catch(() => null);

  if (!context) {
    redirect("/dashboard");
  }

  const avatarUrl = context.agentProfile?.avatar_path
    ? await signAgentAvatarPath(
        await createSupabaseAuthenticatedClient(),
        context.agentProfile.avatar_path,
      )
    : null;

  return (
    <main className="px-page py-6 text-ink md:py-10">
      <div className="w-full">
        <p className="text-sm font-medium uppercase tracking-[0.24em] text-subtle">
          Agent profile
        </p>
        <h1 className="mt-3 text-4xl font-semibold tracking-tight">
          Set up your public agent identity.
        </h1>
        <p className="mt-4 max-w-[65ch] text-base leading-7 text-body">
          This is what a seeker sees when you send them your link.{" "}
          {context.agentProfile ? (
            <Link
              className="underline underline-offset-4"
              href={`/a/${context.agentProfile.handle}`}
            >
              See your page
            </Link>
          ) : null}
        </p>

        <div className="mt-8 grid items-start gap-8 lg:grid-cols-[20rem_minmax(0,1fr)] lg:gap-12">
          <section>
            <h2 className="mb-3 text-lg font-semibold">Photo</h2>
            {context.agentProfile ? (
              <AgentAvatarForm initialAvatarUrl={avatarUrl} />
            ) : (
              <p className="text-sm leading-6 text-body">
                Save your name below first — a photo needs a profile to belong
                to.
              </p>
            )}
          </section>

          <section>
            <h2 className="mb-3 text-lg font-semibold">Name and bio</h2>
            <AgentProfileForm
              initialBio={context.agentProfile?.bio}
              initialDisplayName={context.agentProfile?.display_name}
            />
          </section>
        </div>
      </div>
    </main>
  );
}
