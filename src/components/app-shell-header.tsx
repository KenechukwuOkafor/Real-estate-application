"use client";

import Link from "next/link";

import { AccountMenu } from "@/components/account-menu";

export function AppShellHeader() {
  return (
    <header className="border-b border-line bg-paper">
      <div className="flex w-full items-center justify-between gap-4 px-page py-3">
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
