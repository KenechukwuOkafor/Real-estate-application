"use client";

import { useAuth, useClerk, useSignIn } from "@clerk/nextjs";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";

import { DEV_AUTH_USERS, type DevAuthUser } from "@/lib/auth/dev-auth";

export function DevLogin({ persona }: { persona: DevAuthUser | null }) {
  return persona ? <SigningIn persona={persona} /> : <PersonaLinks />;
}

function PersonaLinks() {
  return (
    <div className="w-full max-w-sm">
      <h1 className="text-xl font-semibold tracking-tight">Test accounts</h1>
      <ul className="mt-4 divide-y divide-line border-y border-line">
        {DEV_AUTH_USERS.map((user) => (
          <li key={user.key}>
            <Link
              className="flex h-14 items-center justify-between text-base font-medium hover:text-action"
              href={`/dev-login?as=${user.key}`}
            >
              {user.label}
              <span aria-hidden="true">→</span>
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}

/**
 * Two steps, both real.
 *
 * The server mints a Clerk sign-in token for the persona; the browser exchanges
 * it with Clerk's ticket flow. What comes out is an ordinary Clerk session, so
 * RLS policies see exactly what they would in production.
 *
 * Every failure surfaces a message. Nothing falls back to a fabricated session:
 * a persona that cannot get a real one must look broken, because the
 * alternative is empty result sets that read as "no data".
 */
function SigningIn({ persona }: { persona: DevAuthUser }) {
  const { isLoaded, userId } = useAuth();
  const clerk = useClerk();
  const { signIn } = useSignIn();
  const [error, setError] = useState<string | null>(null);
  // One attempt per signed-in state: effects run twice in development, and a
  // ticket can only be spent once.
  const attemptedForRef = useRef<string | null>(null);

  useEffect(() => {
    if (!isLoaded || !signIn) {
      return;
    }

    const attempt = userId ?? "signed-out";

    if (attemptedForRef.current === attempt) {
      return;
    }

    attemptedForRef.current = attempt;

    async function run() {
      if (userId === persona.clerkUserId) {
        window.location.assign(persona.home);
        return;
      }

      if (userId) {
        // Clerk refuses a ticket while someone else is signed in. This comes
        // back to the same URL signed out, and the effect carries on.
        await clerk.signOut({ redirectUrl: `/dev-login?as=${persona.key}` });
        return;
      }

      const response = await fetch("/api/dev-auth/login", {
        body: JSON.stringify({ clerkUserId: persona.clerkUserId }),
        headers: { "Content-Type": "application/json" },
        method: "POST",
      });
      const payload = (await response.json().catch(() => null)) as
        | { data?: { ticket?: string }; error?: { message?: string } }
        | null;

      if (!response.ok || !payload?.data?.ticket) {
        throw new Error(
          payload?.error?.message ??
            "Unable to mint a Clerk session for this persona.",
        );
      }

      const { error: ticketError } = await signIn.ticket({
        ticket: payload.data.ticket,
      });

      if (ticketError) {
        throw new Error(
          `Ticket exchange failed: ${ticketError.message ?? "unknown Clerk error"}. The persona ids in DEV_AUTH_USERS may belong to a different Clerk instance.`,
        );
      }

      window.location.assign(persona.home);
    }

    run().catch((cause: unknown) =>
      setError(cause instanceof Error ? cause.message : "Sign-in failed."),
    );
  }, [clerk, isLoaded, persona, signIn, userId]);

  if (error) {
    return (
      <div className="max-w-md" role="alert">
        <p className="text-base leading-7 text-fix">{error}</p>
        <button
          className="mt-4 h-12 rounded-control bg-action px-5 text-base font-semibold text-on-action hover:bg-action-hover"
          onClick={() => window.location.reload()}
          type="button"
        >
          Try again
        </button>
      </div>
    );
  }

  return (
    <p className="text-base text-muted" role="status">
      Signing in as {persona.fullName}…
    </p>
  );
}
