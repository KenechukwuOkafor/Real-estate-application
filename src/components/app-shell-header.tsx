"use client";

import Link from "next/link";

import { AccountMenu } from "@/components/account-menu";

export function AppShellHeader() {
  return (
    <header className="border-b border-line bg-paper">
      <div className="mx-auto flex w-full max-w-7xl items-center justify-between gap-4 px-4 py-3 md:px-6">
        <Link
          className="text-2xl font-bold tracking-tight text-action"
          href="/"
        >
          Ruvo
        </Link>

        <div className="flex items-center gap-2">
          <Link
            className="hidden h-11 items-center rounded-control px-3 text-sm font-medium text-body transition-colors hover:bg-sunken-strong sm:flex"
            href="/listings"
          >
            Browse
          </Link>

          {/*
            The dev-auth harness must not appear in the product surface.
            /dev-login remains reachable by typing the URL.
          */}
          <AccountMenu />
        </div>
      </div>
    </header>
  );
}
