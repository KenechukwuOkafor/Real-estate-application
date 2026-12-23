"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";

import {
  DescribeFields,
  PlaceFields,
  PriceFields,
} from "@/features/agents/components/listing-fields";
import { ListingPreview } from "@/features/agents/components/listing-preview";
import { PhotoPicker, type PickedPhoto } from "@/features/agents/components/photo-picker";
import { SubmitReadinessChecklist } from "@/features/agents/components/submit-readiness-checklist";
import {
  draftToBody,
  EMPTY_DRAFT,
  firstUnfinishedStep,
  parseStep,
  parseStoredDraft,
  priceLine,
  stepForField,
  stepProblems,
  STEPS,
  type ListingDraft,
  type Step,
} from "@/features/agents/listing-draft/draft";
import {
  MAX_LISTING_PHOTOS,
  PhotoUploadError,
  uploadListingPhotos,
} from "@/features/agents/listing-draft/photos";
import { preparePhoto } from "@/features/agents/prepare-photo";
import {
  isReadyToSubmit,
  submitReadiness,
  type VerificationStatus,
} from "@/features/agents/submit-readiness";
import {
  errorCopyForResponse,
  FALLBACK_ERROR_COPY,
  fieldErrorsFrom,
} from "@/features/errors/error-copy";
import { formatPropertyType } from "@/features/listings/format";

type AddListingProps = {
  areas: string[];
  freeListingQuota: number;
  hasActiveSubscription: boolean;
  supportHref: string | null;
  verificationStatus: VerificationStatus;
};

const HEADINGS: Record<Step, { hint: string; title: string }> = {
  check: { hint: "This is what a moderator will review.", title: "Check it over" },
  describe: { hint: "Plain words are best.", title: "Describe it" },
  photos: {
    hint: "Photos are what people look at first. Add at least 3, up to 10.",
    title: "Start with photos",
  },
  place: { hint: "Two quick answers.", title: "What is it, and where?" },
  price: { hint: "Seekers always see the real price.", title: "What does it cost?" },
};

const OFFLINE = "We could not reach Ruvo. Check your connection, then try again.";

/*
 * Answers survive a reload, for this tab only. Opening the camera is enough for
 * a phone short on memory to throw the page away and load it again.
 */
const STORAGE_KEY = "ruvo:add-listing";
const subscribeToNothing = () => () => {};

type Outcome = { id: string; kind: "draft" | "review"; refusal?: string };

/**
 * Adding a listing, one short step at a time, photos first.
 *
 * Nothing reaches the server until the last step. A listing row needs a title,
 * a price and an area, so saving earlier would mean storing placeholders, and a
 * photo needs a listing to belong to. The final step does it in order: save the
 * draft, send the photos, then ask for review if the agent chose to. Each part
 * remembers that it finished, so trying again never makes a second listing.
 */
export function AddListing({
  areas,
  freeListingQuota,
  hasActiveSubscription,
  supportHref,
  verificationStatus,
}: AddListingProps) {
  // In the address, so a phone's Back button goes back one step, not out.
  const step = parseStep(useSearchParams().get("step"));
  const position = STEPS.indexOf(step);

  const stored = useSyncExternalStore(
    subscribeToNothing,
    () => window.sessionStorage.getItem(STORAGE_KEY),
    () => null,
  );
  const [edited, setEdited] = useState<ListingDraft | null>(null);
  const restored = edited === null ? parseStoredDraft(stored) : null;
  const draft = edited ?? restored ?? EMPTY_DRAFT;

  const [photos, setPhotos] = useState<PickedPhoto[]>([]);
  const [isPreparing, setIsPreparing] = useState(false);
  const [photoNote, setPhotoNote] = useState<string | null>(null);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [error, setError] = useState<string | null>(null);
  const [progress, setProgress] = useState<string | null>(null);
  const [outcome, setOutcome] = useState<Outcome | null>(null);

  const headingRef = useRef<HTMLHeadingElement>(null);
  const listingId = useRef<string | null>(null);
  const uploaded = useRef(new Map<string, string>());
  const shownStep = useRef(step);

  const readiness = submitReadiness({
    activeImageCount: photos.length,
    area: draft.area,
    freeListingQuota,
    hasActiveSubscription,
    priceNaira: Number(draft.price || 0),
    supportHref,
    verificationStatus,
  });
  const isReady = isReadyToSubmit(readiness);
  const hasUnsaved = outcome === null && (photos.length > 0 || edited !== null);

  // A new step is a new screen: start at its top, and tell a screen reader.
  useEffect(() => {
    if (shownStep.current === step && !outcome) return;
    shownStep.current = step;
    window.scrollTo({ top: 0 });
    headingRef.current?.focus({ preventScroll: true });
  }, [step, outcome]);

  useEffect(() => {
    if (!hasUnsaved) return;
    const warn = (event: BeforeUnloadEvent) => event.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [hasUnsaved]);

  function go(next: Step) {
    window.history.pushState(null, "", `?step=${next}`);
  }

  function onChange(changes: Partial<ListingDraft>) {
    const next = { ...draft, ...changes };
    setEdited(next);
    window.sessionStorage.setItem(STORAGE_KEY, JSON.stringify(next));

    // An answered question stops being marked at once, not on the next attempt.
    setErrors((current) => {
      const changed = Object.keys(changes).map((key) => (key === "price" ? "priceNaira" : key));
      return Object.fromEntries(
        Object.entries(current).filter(([field]) => !changed.includes(field)),
      );
    });
  }

  async function onAddPhotos(files: File[]) {
    const room = MAX_LISTING_PHOTOS - photos.length;
    setIsPreparing(true);
    setPhotoNote(null);
    let unreadable = 0;

    // One by one. Decoding ten camera photos at once is enough to make a small
    // phone close the page.
    for (const file of files.slice(0, room)) {
      const blob = await preparePhoto(file);
      if (blob) {
        const photo = { blob, id: crypto.randomUUID(), url: URL.createObjectURL(blob) };
        setPhotos((current) => [...current, photo]);
      } else {
        unreadable += 1;
      }
    }

    const notes = [
      files.length > room ? `Only the first ${room} were added; 10 is the most a listing can have.` : null,
      unreadable > 0
        ? `${unreadable} could not be opened. Try saving ${unreadable === 1 ? "it" : "them"} as JPG or PNG.`
        : null,
    ].filter(Boolean);
    setPhotoNote(notes.join(" ") || null);
    setIsPreparing(false);
  }

  function onRemovePhoto(id: string) {
    const removed = photos.find((photo) => photo.id === id);
    if (removed) URL.revokeObjectURL(removed.url);
    setPhotos((current) => current.filter((photo) => photo.id !== id));
  }

  function onNext() {
    const problems = stepProblems(step, draft);
    setErrors(problems);
    if (Object.keys(problems).length === 0) go(STEPS[position + 1]);
  }

  async function finish(sendForReview: boolean) {
    const unfinished = firstUnfinishedStep(draft);
    if (unfinished) {
      setErrors(stepProblems(unfinished, draft));
      go(unfinished);
      return;
    }

    setError(null);
    setProgress("Saving your listing…");

    const existing = listingId.current;
    const response = await fetch(
      existing ? `/api/agent/listings/${existing}` : "/api/agent/listings",
      {
        body: JSON.stringify(draftToBody(draft)),
        headers: { "Content-Type": "application/json" },
        method: existing ? "PATCH" : "POST",
      },
    ).catch(() => null);
    const payload = await response?.json().catch(() => null);

    if (!response?.ok) {
      const fields = fieldErrorsFrom(payload);
      const [first] = Object.keys(fields);
      setErrors(fields);
      setProgress(null);
      if (first) go(stepForField(first));
      else setError(response ? errorCopyForResponse(payload) : OFFLINE);
      return;
    }

    const id = existing ?? (payload as { data: { id: string } }).data.id;
    listingId.current = id;
    window.sessionStorage.removeItem(STORAGE_KEY);

    if (photos.length > 0) {
      try {
        await uploadListingPhotos({
          listingId: id,
          onProgress: (done) =>
            setProgress(`Sending photos: ${done} of ${photos.length}…`),
          photos,
          uploaded: uploaded.current,
        });
      } catch (cause) {
        setError(
          `Your listing is saved as a draft. ${
            cause instanceof PhotoUploadError ? cause.message : FALLBACK_ERROR_COPY
          }`,
        );
        setProgress(null);
        return;
      }
    }

    if (!sendForReview) {
      setOutcome({ id, kind: "draft" });
      return;
    }

    setProgress("Sending it for review…");
    const submitted = await fetch(`/api/agent/listings/${id}/submit`, {
      method: "POST",
    }).catch(() => null);

    setOutcome(
      submitted?.ok
        ? { id, kind: "review" }
        : {
            id,
            kind: "draft",
            refusal: submitted
              ? errorCopyForResponse(await submitted.json().catch(() => null))
              : OFFLINE,
          },
    );
  }

  if (outcome) {
    const isInReview = outcome.kind === "review";

    return (
      <section className="max-w-[65ch] py-6 md:py-12">
        <h1
          className="text-2xl font-bold tracking-tight outline-none md:text-4xl"
          ref={headingRef}
          tabIndex={-1}
        >
          {isInReview ? "Sent for review" : "Saved as a draft"}
        </h1>
        <p className="mt-3 text-base leading-7 text-body md:text-lg">
          {isInReview
            ? "A moderator checks every listing before seekers see it. Its status is in your listings."
            : outcome.refusal
              ? `Your listing and photos are safe, but it has not gone for review. ${outcome.refusal}`
              : "Only you can see it. Send it for review from your listings when you are ready."}
        </p>
        <div className="mt-6 flex flex-wrap gap-3">
          <Link
            className="flex h-12 items-center rounded-control bg-action px-5 text-base font-semibold text-on-action hover:bg-action-hover"
            href={`/agent/listings?focus=${outcome.id}`}
          >
            See your listings
          </Link>
          {/* A full load, so the next listing starts with nothing carried over. */}
          <a
            className="flex h-12 items-center rounded-control border border-line-strong px-5 text-base font-semibold hover:bg-sunken"
            href="/agent/listings/new"
          >
            Add another
          </a>
        </div>
      </section>
    );
  }

  const fields = { draft, errors, onChange };
  const heading = HEADINGS[step];
  const isBusy = progress !== null;
  const skipsPhotos = step === "photos" && photos.length === 0 && !isPreparing;

  return (
    <div className="grid items-start gap-12 xl:grid-cols-[minmax(0,1fr)_22rem] 2xl:grid-cols-[minmax(0,1fr)_28rem] 2xl:gap-20">
      <div className="min-w-0">
        <div className="flex items-center justify-between gap-4">
          <p className="text-base font-medium text-muted">
            Step {position + 1} of {STEPS.length}
          </p>
          <Link
            className="-mr-3 flex h-11 items-center rounded-control px-3 text-base font-medium text-body hover:bg-sunken-strong"
            href="/agent/listings"
          >
            Close
          </Link>
        </div>
        <div aria-hidden="true" className="mt-1 flex gap-1.5">
          {STEPS.map((name, index) => (
            <span
              className={`h-1.5 flex-1 rounded-full ${index <= position ? "bg-action" : "bg-sunken-strong"}`}
              key={name}
            />
          ))}
        </div>

        <h1
          className="mt-7 text-2xl font-bold tracking-tight outline-none md:text-4xl"
          ref={headingRef}
          tabIndex={-1}
        >
          {heading.title}
        </h1>
        <p className="mt-1.5 text-base text-muted md:text-lg">{heading.hint}</p>

        <div className="mt-7 md:mt-9">
          {step === "photos" ? (
            <>
              {restored ? (
                <p className="mb-5 rounded-tile bg-sunken-strong px-4 py-3 text-base text-body">
                  We kept your answers from before. Photos need adding again.
                </p>
              ) : null}
              <PhotoPicker
                isPreparing={isPreparing}
                onAdd={onAddPhotos}
                onMakeCover={(id) =>
                  setPhotos((current) => [
                    ...current.filter((photo) => photo.id === id),
                    ...current.filter((photo) => photo.id !== id),
                  ])
                }
                onRemove={onRemovePhoto}
                photos={photos}
              />
              {photoNote ? (
                <p className="mt-3 text-base text-attention" role="status">
                  {photoNote}
                </p>
              ) : null}
            </>
          ) : null}
          {step === "place" ? <PlaceFields {...fields} areas={areas} /> : null}
          {step === "price" ? <PriceFields {...fields} /> : null}
          {step === "describe" ? <DescribeFields {...fields} /> : null}
          {step === "check" ? (
            <div className="flex flex-col gap-7">
              <div className="max-w-sm xl:hidden">
                <ListingPreview coverUrl={photos[0]?.url ?? null} draft={draft} />
              </div>
              <dl className="divide-y divide-line rounded-card border border-line">
                <Answer label="Photos" onChange={() => go("photos")}>
                  {photos.length > 0 ? `${photos.length} added` : null}
                </Answer>
                <Answer label="The place" onChange={() => go("place")}>
                  {draft.propertyType && draft.area.trim()
                    ? `${formatPropertyType(draft.propertyType)}, ${draft.area.trim()}`
                    : null}
                </Answer>
                <Answer label="Rent" onChange={() => go("price")}>
                  {priceLine(draft)}
                </Answer>
                <Answer label="Description" onChange={() => go("describe")}>
                  {draft.description.trim() || null}
                </Answer>
              </dl>
              {isReady ? (
                <p className="text-base text-muted">
                  {hasActiveSubscription
                    ? "Your plan covers this listing."
                    : `Sending it for review uses 1 of your ${freeListingQuota} submission ${freeListingQuota === 1 ? "slot" : "slots"}. Saving a draft is free.`}
                </p>
              ) : (
                <SubmitReadinessChecklist items={readiness} />
              )}
            </div>
          ) : null}
        </div>

        {/*
          Always in reach. On a phone it sits just above the portal's own fixed
          bar, which is 3.5rem plus the home-indicator inset.
        */}
        <div className="sticky bottom-[calc(3.5rem+env(safe-area-inset-bottom))] z-10 -mx-page mt-8 border-t border-line bg-paper px-page py-3 md:bottom-0 md:mt-10 md:py-4">
          {error ? (
            <p className="mb-3 text-base text-fix" role="alert">
              {error}
            </p>
          ) : null}
          {progress ? (
            <p aria-live="polite" className="mb-3 text-base text-muted">
              {progress} Keep this page open.
            </p>
          ) : null}
          <div className="flex items-center gap-3">
            {position > 0 ? (
              <button
                // On the last step a phone needs the room, and every answer above
                // has its own way back.
                className={`h-12 rounded-control px-4 text-base font-semibold text-body hover:bg-sunken-strong disabled:opacity-50 ${
                  step === "check" ? "hidden sm:block" : ""
                }`}
                disabled={isBusy}
                onClick={() => go(STEPS[position - 1])}
                type="button"
              >
                Back
              </button>
            ) : null}
            <div
              className={`flex gap-3 ${step === "check" ? "w-full *:flex-1 sm:ml-auto sm:w-auto sm:*:flex-none" : "ml-auto"}`}
            >
              {step === "check" ? (
                <>
                  <button
                    className={`h-12 rounded-control px-5 text-base font-semibold disabled:opacity-50 ${
                      isReady
                        ? "border border-line-strong text-ink hover:bg-sunken"
                        : "bg-action text-on-action hover:bg-action-hover"
                    }`}
                    disabled={isBusy}
                    onClick={() => finish(false)}
                    type="button"
                  >
                    Save draft
                  </button>
                  {isReady ? (
                    <button
                      className="h-12 rounded-control bg-action px-5 text-base font-semibold text-on-action hover:bg-action-hover disabled:opacity-50"
                      disabled={isBusy}
                      onClick={() => finish(true)}
                      type="button"
                    >
                      Send for review
                    </button>
                  ) : null}
                </>
              ) : (
                <button
                  className={`h-12 min-w-28 rounded-control px-6 text-base font-semibold disabled:opacity-50 ${
                    skipsPhotos
                      ? "border border-line-strong text-ink hover:bg-sunken"
                      : "bg-action text-on-action hover:bg-action-hover"
                  }`}
                  disabled={isPreparing}
                  onClick={onNext}
                  type="button"
                >
                  {skipsPhotos ? "Add photos later" : "Next"}
                </button>
              )}
            </div>
          </div>
        </div>
      </div>

      <aside aria-label="Preview" className="sticky top-10 hidden xl:block">
        <p className="mb-3 text-base font-semibold">What seekers will see</p>
        <ListingPreview coverUrl={photos[0]?.url ?? null} draft={draft} />
      </aside>
    </div>
  );
}

function Answer({
  children,
  label,
  onChange,
}: {
  children: string | null;
  label: string;
  onChange: () => void;
}) {
  return (
    <div className="flex items-start justify-between gap-4 p-4">
      <div className="min-w-0">
        <dt className="text-sm text-muted">{label}</dt>
        <dd className="mt-0.5 line-clamp-3 text-base font-medium whitespace-pre-line">
          {children ?? <span className="font-normal text-subtle">Not added yet</span>}
        </dd>
      </div>
      <button
        aria-label={`${children ? "Change" : "Add"} ${label.toLowerCase()}`}
        className="-my-1 -mr-2 h-11 shrink-0 rounded-control px-3 text-base font-medium text-action hover:bg-action-surface"
        onClick={onChange}
        type="button"
      >
        {children ? "Change" : "Add"}
      </button>
    </div>
  );
}
