import type { ListingListItem } from "@/features/listings/types";

import { ListingCard } from "@/features/listings/components/listing-card";

type ListingGridProps = {
  /** How many leading cards load their photo eagerly. */
  eagerCount?: number;
  listings: ListingListItem[];
};

export function ListingGrid({ eagerCount = 0, listings }: ListingGridProps) {
  return (
    <div className="grid grid-cols-1 gap-x-6 gap-y-8 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 2xl:grid-cols-5 min-[120rem]:grid-cols-6">
      {listings.map((listing, index) => (
        <ListingCard
          isPriority={index < eagerCount}
          key={listing.id}
          listing={listing}
        />
      ))}
    </div>
  );
}
