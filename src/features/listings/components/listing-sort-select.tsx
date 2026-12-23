"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { useTransition } from "react";

import { listingSortOptions } from "@/features/listings/options";
import { updateFilterQuery } from "@/features/listings/search-params";
import type { ListingSort } from "@/features/listings/types";

export function ListingSortSelect({ sort }: { sort: ListingSort }) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [isPending, startTransition] = useTransition();

  return (
    <select
      aria-label="Sort places"
      className="h-11 shrink-0 rounded-control border border-line-strong bg-paper px-3 text-sm font-medium text-ink disabled:opacity-60"
      disabled={isPending}
      onChange={(event) => {
        const query = updateFilterQuery(
          new URLSearchParams(searchParams.toString()),
          { sort: event.target.value },
        );
        startTransition(() => router.push(`?${query}`, { scroll: false }));
      }}
      value={sort}
    >
      {listingSortOptions.map((option) => (
        <option key={option.value} value={option.value}>
          {option.label}
        </option>
      ))}
    </select>
  );
}
