import Link from "next/link";

export default function AgentProfileNotFoundPage() {
  return (
    <main className="flex flex-1 items-center justify-center bg-ground px-4 py-16">
      <div className="max-w-lg text-center">
        <p className="text-sm font-medium text-subtle">
          Agent unavailable
        </p>
        <h1 className="mt-2 text-3xl font-bold tracking-tight text-ink">
          There is no agent at this link.
        </h1>
        {/*
          Says nothing about which case this is, because the database does not
          tell us either: an unverified agent's row is invisible to everyone
          but themselves, so "no such handle" and "not yet verified" arrive
          here identically. That is the right behaviour to keep — whether a
          given handle belongs to an agent awaiting review is not a public
          fact.
        */}
        <p className="mt-3 text-base leading-7 text-body">
          The link may be mistyped, or this agent may no longer be listing on
          Ruvo.
        </p>
        <Link
          className="mt-6 inline-flex h-12 items-center rounded-control bg-action px-5 text-base font-semibold text-on-action hover:bg-action-hover"
          href="/listings"
        >
          Browse listings
        </Link>
      </div>
    </main>
  );
}
