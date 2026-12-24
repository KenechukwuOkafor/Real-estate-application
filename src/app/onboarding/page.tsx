import { redirect } from "next/navigation";

import { RoleSelectionForm } from "@/features/auth/components/role-selection-form";
import { getCurrentAppUser } from "@/server/services/user-sync-service";

export const dynamic = "force-dynamic";

export default async function OnboardingPage() {
  const appUser = await getCurrentAppUser().catch(() => null);

  if (appUser && appUser.roles.length > 0) {
    redirect("/dashboard");
  }

  return (
    <main className="min-h-screen bg-ground px-page py-6 md:py-10 text-ink">
      <div className="flex w-full flex-col gap-8">
        <header>
          <h1 className="text-2xl font-bold tracking-tight md:text-4xl">
            Choose how you want to use Ruvo.
          </h1>
          <p className="mt-2 text-base leading-7 text-muted md:text-lg">
            Look for a place, list places, or both.
          </p>
        </header>

        <RoleSelectionForm />
      </div>
    </main>
  );
}
