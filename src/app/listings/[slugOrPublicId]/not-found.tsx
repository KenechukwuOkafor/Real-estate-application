import Link from "next/link";

export default function ListingNotFoundPage() {
  return (
    <main className="flex flex-1 items-center justify-center bg-ground px-4 py-16">
      <div className="max-w-lg text-center">
        <p className="text-sm font-medium text-subtle">
          Listing unavailable
        </p>
        <h1 className="mt-2 text-3xl font-bold tracking-tight text-ink">
          This property is no longer available.
        </h1>
        <p className="mt-3 text-base leading-7 text-body">
          The listing may have been removed, archived, or is no longer public.
        </p>
        <Link
          className="mt-6 inline-flex h-12 items-center rounded-control bg-action px-5 text-base font-semibold text-on-action hover:bg-action-hover"
          href="/listings"
        >
          Browse other listings
        </Link>
      </div>
    </main>
  );
}
