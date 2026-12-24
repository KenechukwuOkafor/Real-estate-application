import { notFound } from "next/navigation";

import { DevLogin } from "@/features/auth/components/dev-login";
import { findDevPersona, isDevAuthEnabled } from "@/lib/auth/dev-auth";

export const dynamic = "force-dynamic";

type DevLoginPageProps = {
  searchParams: Promise<{ as?: string | string[] }>;
};

/**
 * Local only. `/dev-login?as=agent` signs in as that test account and goes to
 * its home page. With no name it lists the four links, because someone has to
 * be able to find out what they are.
 */
export default async function DevLoginPage({ searchParams }: DevLoginPageProps) {
  if (!isDevAuthEnabled()) {
    notFound();
  }

  const { as } = await searchParams;
  const persona = findDevPersona(typeof as === "string" ? as : null);

  return (
    <main className="flex flex-1 items-center justify-center bg-ground px-4 py-16 text-ink">
      <DevLogin key={persona?.key ?? "list"} persona={persona} />
    </main>
  );
}
