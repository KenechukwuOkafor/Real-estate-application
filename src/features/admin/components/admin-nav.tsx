"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const ITEMS = [
  { href: "/admin/listings", label: "Listing queue" },
  { href: "/admin/verification", label: "Verification" },
] as const;

/**
 * The two admin pages, linked to each other.
 *
 * Until this existed nothing linked to /admin/listings at all: the dashboard's
 * admin shortcut went to /admin/verification, which linked nowhere. The listing
 * moderation queue — the surface the product's promise rests on — was reachable
 * only by typing its URL, and suspension (ADR-017-A1) lives on it. A suspension
 * control behind an unreachable page would have been a second unreachable page.
 */
export function AdminNav() {
  const pathname = usePathname();

  return (
    <nav
      aria-label="Admin"
      className="border-b border-line bg-paper px-page py-3 text-base"
    >
      <div className="flex w-full flex-wrap items-center gap-x-5 gap-y-2">
        <span className="font-semibold text-muted">Admin</span>
        {ITEMS.map((item) => {
          const active = pathname === item.href || pathname.startsWith(`${item.href}/`);

          return (
            <Link
              aria-current={active ? "page" : undefined}
              className={
                active
                  ? "font-semibold text-ink underline underline-offset-4"
                  : "font-medium text-muted hover:text-ink"
              }
              href={item.href}
              key={item.href}
            >
              {item.label}
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
