/* eslint-disable @next/next/no-img-element */
import { asksBathrooms, priceLine, type ListingDraft } from "@/features/agents/listing-draft/draft";
import { formatPropertyType } from "@/features/listings/format";
import { formatListingTypeLine } from "@/features/listings/rental-duration";

/**
 * The card a seeker will scroll past, filling in as the agent answers.
 *
 * Not ListingCard: that one links to a public page and carries a save button,
 * and this listing has neither yet. The words come from the same formatters.
 */
export function ListingPreview({
  coverUrl,
  draft,
}: {
  coverUrl: string | null;
  draft: ListingDraft;
}) {
  const bathrooms = asksBathrooms(draft.propertyType) ? draft.bathrooms : 1;
  const facts = [
    draft.propertyType
      ? formatListingTypeLine(
          formatPropertyType(draft.propertyType),
          draft.rentalDuration || "yearly",
        )
      : null,
    draft.propertyType ? `${bathrooms} ${bathrooms === 1 ? "bath" : "baths"}` : null,
    draft.area.trim() || null,
  ].filter(Boolean);

  return (
    <div>
      <div className="aspect-[4/3] overflow-hidden rounded-card bg-track">
        {coverUrl ? (
          <img alt="Cover photo" className="h-full w-full object-cover" src={coverUrl} />
        ) : (
          <p className="flex h-full items-center justify-center text-base text-subtle">
            Your cover photo
          </p>
        )}
      </div>
      <p className="mt-3 text-lg font-bold tracking-tight text-ink">
        {priceLine(draft) ?? <span className="font-medium text-subtle">Rent</span>}
      </p>
      <p className="line-clamp-2 text-base font-medium text-ink">
        {draft.title.trim() || <span className="text-subtle">Title</span>}
      </p>
      <p className="text-base text-subtle">
        {facts.length > 0 ? facts.join(" · ") : "Type · area"}
      </p>
    </div>
  );
}
