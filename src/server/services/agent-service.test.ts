import { beforeEach, describe, expect, it, vi } from "vitest";

import { AppError } from "@/lib/api/app-error";

const createDraftListing = vi.fn();
const createVerificationSubmission = vi.fn();
const listUploadedListingImageObjects = vi.fn();
const listUploadedVerificationDocuments = vi.fn();
const insertVerificationDocuments = vi.fn();
const registerListingImages = vi.fn();
const updateListingCoverImage = vi.fn();
const getAgentProfileByUserId = vi.fn();
const getOwnAgentFreeListingQuota = vi.fn();
// getAgentOnboardingContext calls this whenever the profile is 'rejected', so
// the resubmission test reaches it. Defaults to null: the reason is rendered
// on /agent/verification, not consulted by any decision here.
const getOwnAgentRejectionReason = vi.fn().mockResolvedValue(null);
const getOwnAgentSuspensionReason = vi.fn().mockResolvedValue(null);
const getCurrentAppUser = vi.fn();
const getCurrentListingEntitlementSubscription = vi.fn();
const getOwnedListing = vi.fn();
const markAgentVerificationPending = vi.fn();
const updateAgentFreeListingQuota = vi.fn();
const updateListingStatus = vi.fn();
const updateDraftListing = vi.fn();

vi.mock("@/lib/db/supabase", () => ({
  createSupabaseAuthenticatedClient: vi.fn(async () => ({})),
  getSupabaseAdminClient: vi.fn(() => ({})),
}));

vi.mock("@/server/repositories/agents-repository", () => ({
  createDraftListing,
  createVerificationSubmission,
  insertVerificationDocuments,
  getAgentProfileByUserId,
  getOwnAgentFreeListingQuota,
  getOwnAgentRejectionReason,
  getOwnAgentSuspensionReason,
  getAgentProfileWithSubscriptionsByUserId: vi.fn(),
  getOwnedListing,
  listAgentListings: vi.fn(),
  markAgentVerificationPending,
  registerListingImages,
  updateAgentFreeListingQuota,
  updateDraftListing,
  updateListingCoverImage,
  updateListingStatus,
  upsertAgentProfile: vi.fn(),
}));

vi.mock("@/server/repositories/subscriptions-repository", () => ({
  getCurrentListingEntitlementSubscription,
}));

vi.mock("@/server/services/audit-service", () => ({
  writeAuditLog: vi.fn(async () => undefined),
}));

vi.mock("@/server/services/listing-media-service", () => ({
  createListingImageUploadTargets: vi.fn(),
  createVerificationDocumentUploadTargets: vi.fn(),
  listUploadedListingImageObjects,
  listUploadedVerificationDocuments,
}));

vi.mock("@/server/services/user-sync-service", () => ({ getCurrentAppUser }));

const {
  createCurrentAgentDraftListing,
  registerCurrentAgentListingImages,
  submitCurrentAgentListingForReview,
  submitCurrentAgentVerification,
  updateCurrentAgentDraftListing,
} = await import("@/server/services/agent-service");

const draftInput = {
  amenities: [],
  area: "Odenigbo",
  bathrooms: 1,
  bedrooms: 1,
  description: "A tidy self contain close to campus.",
  priceNaira: 250000,
  propertyType: "self_contain" as const,
  // Stated rather than defaulted. The type requires it because the column does,
  // and a fixture that omitted it would be testing a listing the database would
  // refuse to store.
  rentalDuration: "yearly" as const,
  subletMonths: null,
  title: "Self contain near UNN",
};

/**
 * The profile row as `authenticated` may read it.
 *
 * free_listing_quota is NOT on it, and the throw is deliberate. The column
 * left the grant in 0037 — it disclosed every verified agent's remaining
 * inventory to any signed-in caller — so the value now reaches the service
 * through own_agent_free_listing_quota(). A test that set it here would be
 * arranging a field nothing reads, and would go on passing while asserting
 * nothing. Use arrangeAgent.
 */
function agentProfile(overrides: Record<string, unknown> = {}) {
  if ("free_listing_quota" in overrides) {
    throw new Error(
      "free_listing_quota is not readable off the profile row. Use arrangeAgent({ quota }).",
    );
  }

  return {
    id: "agent_profile_1",
    user_id: "user_1",
    verification_status: "not_submitted",
    ...overrides,
  };
}

/** The profile and the quota, which no longer arrive from the same place. */
function arrangeAgent({
  quota = 0,
  ...profile
}: { quota?: number } & Record<string, unknown> = {}) {
  getAgentProfileByUserId.mockResolvedValue(agentProfile(profile));
  getOwnAgentFreeListingQuota.mockResolvedValue(quota);
}

function ownedListing(overrides: Record<string, unknown> = {}) {
  return {
    id: "listing_1",
    listing_images: [
      { deleted_at: null, id: "img_1", position: 0 },
      { deleted_at: null, id: "img_2", position: 1 },
      { deleted_at: null, id: "img_3", position: 2 },
    ],
    status: "draft",
    ...overrides,
  };
}

beforeEach(() => {
  vi.clearAllMocks();
  getCurrentAppUser.mockResolvedValue({
    roles: ["agent"],
    user: { id: "user_1" },
  });
  arrangeAgent();
  getCurrentListingEntitlementSubscription.mockResolvedValue(null);
  createDraftListing.mockResolvedValue({
    area: "Odenigbo",
    id: "listing_1",
    price_naira: 250000,
    status: "draft",
    title: "Self contain near UNN",
  });
  createVerificationSubmission.mockResolvedValue({ id: "submission_1" });
  markAgentVerificationPending.mockResolvedValue({
    id: "agent_profile_1",
    verification_status: "pending_review",
  });
  getOwnedListing.mockResolvedValue(ownedListing());
  updateListingStatus.mockResolvedValue({
    id: "listing_1",
    status: "pending_review",
    submitted_at: "2026-08-17T00:00:00.000Z",
  });
  updateAgentFreeListingQuota.mockImplementation(
    // Runs as service_role, which still selects the column. The shape is
    // spelled out rather than going through agentProfile(), which models the
    // narrower row an agent's own client sees.
    async (_client, _id, next: number) => ({
      ...agentProfile(),
      free_listing_quota: next,
    }),
  );
  registerListingImages.mockResolvedValue([{ id: "img_new_1" }]);
  updateListingCoverImage.mockResolvedValue({ id: "listing_1" });
  insertVerificationDocuments.mockResolvedValue([]);
  createVerificationSubmission.mockResolvedValue({ id: "submission_1" });
  listUploadedVerificationDocuments.mockResolvedValue(
    new Map([
      [
        "verification/agent_profile_1/doc.pdf",
        {
          mimeType: "application/pdf",
          sizeBytes: 2048,
          storagePath: "verification/agent_profile_1/doc.pdf",
        },
      ],
    ]),
  );
  listUploadedListingImageObjects.mockResolvedValue(
    new Map([
      [
        "listings/listing_1/abc-photo.webp",
        {
          mimeType: "image/webp",
          sizeBytes: 51_200,
          storagePath: "listings/listing_1/abc-photo.webp",
        },
      ],
    ]),
  );
});

describe("createCurrentAgentDraftListing", () => {
  it("lets an unverified agent with no quota create a draft", async () => {
    arrangeAgent({ quota: 0, verification_status: "not_submitted" });

    await expect(
      createCurrentAgentDraftListing(draftInput),
    ).resolves.toMatchObject({ listing: { status: "draft" } });

    expect(createDraftListing).toHaveBeenCalled();
  });

  it("never consumes quota to create a draft", async () => {
    arrangeAgent({ quota: 3, verification_status: "verified" });

    await createCurrentAgentDraftListing(draftInput);

    expect(updateAgentFreeListingQuota).not.toHaveBeenCalled();
  });

  it("still requires the agent role", async () => {
    getCurrentAppUser.mockResolvedValue({
      roles: ["student"],
      user: { id: "user_1" },
    });

    await expect(createCurrentAgentDraftListing(draftInput)).rejects.toThrow(
      "Agent role is required.",
    );
  });
});

describe("submitCurrentAgentListingForReview", () => {
  it("rejects an unverified agent even when they hold quota", async () => {
    arrangeAgent({ quota: 3, verification_status: "not_submitted" });

    await expect(
      submitCurrentAgentListingForReview("listing_1"),
    ).rejects.toMatchObject({ code: "AGENT_NOT_VERIFIED" });

    expect(updateListingStatus).not.toHaveBeenCalled();
  });

  it("lets a verified agent with quota submit and spends one slot", async () => {
    arrangeAgent({ quota: 3, verification_status: "verified" });

    await expect(
      submitCurrentAgentListingForReview("listing_1"),
    ).resolves.toMatchObject({ listing: { status: "pending_review" } });

    // next = 2, expected = 3 — the compare-and-set guard.
    expect(updateAgentFreeListingQuota).toHaveBeenCalledWith(
      {},
      "agent_profile_1",
      2,
      3,
    );
  });

  it("rejects a verified agent with no quota and no subscription", async () => {
    arrangeAgent({ quota: 0, verification_status: "verified" });

    await expect(
      submitCurrentAgentListingForReview("listing_1"),
    ).rejects.toMatchObject({ code: "SUBSCRIPTION_REQUIRED" });

    expect(updateListingStatus).not.toHaveBeenCalled();
  });

  it("passes the observed status as the compare-and-set guard", async () => {
    arrangeAgent({ quota: 3, verification_status: "verified" });
    getOwnedListing.mockResolvedValue(ownedListing({ status: "rejected" }));

    await submitCurrentAgentListingForReview("listing_1");

    expect(updateListingStatus).toHaveBeenCalledWith(
      {},
      "listing_1",
      "pending_review",
      "rejected",
      expect.objectContaining({ submitted_at: expect.any(String) }),
    );
  });

  it("does not spend a slot when the guarded status write loses a race", async () => {
    arrangeAgent({ quota: 3, verification_status: "verified" });
    // The AppError the repository actually throws, not a bare Error. A bare
    // Error here would resolve to 500 through a route while the real thing
    // resolves to 409, so the fixture has to carry the code or the test is
    // asserting against a failure mode that no longer exists.
    updateListingStatus.mockRejectedValue(
      new AppError(
        "LISTING_STATE_CONFLICT",
        "This listing changed while you were working on it. Reload and try again.",
      ),
    );

    await expect(
      submitCurrentAgentListingForReview("listing_1"),
    ).rejects.toMatchObject({ code: "LISTING_STATE_CONFLICT" });

    expect(updateAgentFreeListingQuota).not.toHaveBeenCalled();
  });
});

describe("registerCurrentAgentListingImages", () => {
  const uploadedPath = "listings/listing_1/abc-photo.webp";

  it("registers an image that was actually uploaded for this listing", async () => {
    await expect(
      registerCurrentAgentListingImages({
        images: [{ position: 0, storagePath: uploadedPath }],
        listingId: "listing_1",
      }),
    ).resolves.toMatchObject({ count: 4 });
  });

  it("persists storage metadata rather than anything the caller could claim", async () => {
    await registerCurrentAgentListingImages({
      images: [{ position: 0, storagePath: uploadedPath }],
      listingId: "listing_1",
    });

    expect(registerListingImages).toHaveBeenCalledWith(
      {},
      {
        images: [
          {
            mimeType: "image/webp",
            // After the three it already has, though the caller said 0.
            position: 3,
            sizeBytes: 51_200,
            storagePath: uploadedPath,
          },
        ],
        listingId: "listing_1",
      },
    );
  });

  /**
   * Every upload numbers its own photos from 0 and live positions are unique
   * per listing, so the second visit to a listing used to fail outright.
   */
  it("adds to a listing whose first photo was removed without reusing a position", async () => {
    getOwnedListing.mockResolvedValue(
      ownedListing({
        listing_images: [
          { deleted_at: "2026-01-01", id: "img_1", position: 9 },
          { deleted_at: null, id: "img_2", position: 1 },
          { deleted_at: null, id: "img_3", position: 4 },
        ],
      }),
    );

    await registerCurrentAgentListingImages({
      images: [{ position: 0, storagePath: uploadedPath }],
      listingId: "listing_1",
    });

    expect(registerListingImages.mock.calls[0][1].images[0].position).toBe(5);
  });

  it("rejects a path that was never uploaded", async () => {
    await expect(
      registerCurrentAgentListingImages({
        images: [
          { position: 0, storagePath: "listings/listing_1/never-uploaded.webp" },
        ],
        listingId: "listing_1",
      }),
    ).rejects.toMatchObject({
      code: "LISTING_IMAGE_NOT_UPLOADED",
      httpStatus: 422,
    });

    expect(registerListingImages).not.toHaveBeenCalled();
  });

  it("rejects a path belonging to another listing", async () => {
    await expect(
      registerCurrentAgentListingImages({
        images: [{ position: 0, storagePath: "listings/other_listing/x.webp" }],
        listingId: "listing_1",
      }),
    ).rejects.toMatchObject({ code: "LISTING_IMAGE_NOT_UPLOADED" });

    expect(registerListingImages).not.toHaveBeenCalled();
  });

  it("rejects an arbitrary storage path", async () => {
    await expect(
      registerCurrentAgentListingImages({
        images: [
          { position: 0, storagePath: "../../other-bucket/secret.png" },
        ],
        listingId: "listing_1",
      }),
    ).rejects.toMatchObject({ code: "LISTING_IMAGE_NOT_UPLOADED" });

    expect(registerListingImages).not.toHaveBeenCalled();
  });

  it("rejects the whole batch when any one path is unverifiable", async () => {
    await expect(
      registerCurrentAgentListingImages({
        images: [
          { position: 0, storagePath: uploadedPath },
          { position: 1, storagePath: "listings/listing_1/forged.webp" },
        ],
        listingId: "listing_1",
      }),
    ).rejects.toMatchObject({ code: "LISTING_IMAGE_NOT_UPLOADED" });

    expect(registerListingImages).not.toHaveBeenCalled();
  });
});

describe("submitCurrentAgentVerification", () => {
  const submission = {
    documents: [
      { documentType: "government_id", storagePath: "verification/agent_profile_1/doc.pdf" },
    ],
    fullLegalName: "Ada Obi",
  };

  it("allows a first submission", async () => {
    getAgentProfileByUserId.mockResolvedValue(
      agentProfile({ verification_status: "not_submitted" }),
    );

    await expect(
      submitCurrentAgentVerification(submission),
    ).resolves.toMatchObject({
      agentProfile: { verification_status: "pending_review" },
    });
  });

  it("allows resubmission after rejection", async () => {
    getAgentProfileByUserId.mockResolvedValue(
      agentProfile({ verification_status: "rejected" }),
    );

    await expect(submitCurrentAgentVerification(submission)).resolves.toBeTruthy();
  });

  it("blocks a verified agent from resubmitting", async () => {
    getAgentProfileByUserId.mockResolvedValue(
      agentProfile({ verification_status: "verified" }),
    );

    await expect(
      submitCurrentAgentVerification(submission),
    ).rejects.toMatchObject({ code: "AGENT_ALREADY_VERIFIED", httpStatus: 409 });

    // The bug this guards: markAgentVerificationPending would have written the
    // profile back to pending_review and hidden it from the public RLS policy.
    expect(markAgentVerificationPending).not.toHaveBeenCalled();
    expect(createVerificationSubmission).not.toHaveBeenCalled();
  });

  it("blocks resubmission while a review is already in progress", async () => {
    getAgentProfileByUserId.mockResolvedValue(
      agentProfile({ verification_status: "pending_review" }),
    );

    await expect(
      submitCurrentAgentVerification(submission),
    ).rejects.toMatchObject({ code: "VERIFICATION_REVIEW_IN_PROGRESS" });
  });

  it("blocks a suspended agent from clearing their own suspension", async () => {
    getAgentProfileByUserId.mockResolvedValue(
      agentProfile({ verification_status: "suspended" }),
    );

    await expect(
      submitCurrentAgentVerification(submission),
    ).rejects.toMatchObject({ code: "VERIFICATION_NOT_SUBMITTABLE" });
  });
});


/**
 * The duration pair on the EDIT path.
 *
 * Slice 1 established that rental_duration and sublet_months must be written
 * together: the CHECK refuses a month count on anything that is not a sublet, so
 * a partial update touching one and not the other fails the whole statement.
 * The create path derives the pair. These assert the edit path does too, and
 * that it does not hand the repository a raw partial the validator never saw.
 */
describe("updateCurrentAgentDraftListing — the duration pair", () => {
  function existingListing(overrides: Record<string, unknown> = {}) {
    return {
      amenities: [],
      area: "Odenigbo",
      bathrooms: 1,
      bedrooms: 1,
      city: "Nsukka",
      description: "An existing draft.",
      id: "listing_1",
      latitude: null,
      longitude: null,
      price_naira: 250000,
      property_type: "1_bedroom",
      rental_duration: "yearly",
      state: "Enugu",
      status: "draft",
      sublet_months: null,
      title: "Existing draft",
      ...overrides,
    };
  }

  beforeEach(() => {
    getCurrentAppUser.mockResolvedValue({ roles: ["agent"], user: { id: "user_1" } });
    arrangeAgent();
    updateDraftListing.mockResolvedValue(existingListing());
  });

  it("clears the month count in the same write when a sublet becomes yearly", async () => {
    getOwnedListing.mockResolvedValue(
      existingListing({ rental_duration: "sublet", sublet_months: 6 }),
    );

    await updateCurrentAgentDraftListing("listing_1", { rentalDuration: "yearly" });

    // The pair, together. Sending the duration alone would leave sublet_months
    // at 6 and violate the constraint.
    expect(updateDraftListing).toHaveBeenCalledWith(
      expect.anything(),
      expect.anything(),
      "listing_1",
      expect.objectContaining({ rentalDuration: "yearly", subletMonths: null }),
    );
  });

  it("carries the existing month count when a sublet is edited without touching it", async () => {
    getOwnedListing.mockResolvedValue(
      existingListing({ rental_duration: "sublet", sublet_months: 4 }),
    );

    await updateCurrentAgentDraftListing("listing_1", { title: "Renamed" });

    expect(updateDraftListing).toHaveBeenCalledWith(
      expect.anything(),
      expect.anything(),
      "listing_1",
      expect.objectContaining({ rentalDuration: "sublet", subletMonths: 4 }),
    );
  });

  /**
   * The defect these were written to catch.
   *
   * The validator ran against a merged object in which the month count had
   * already been nulled, so it never saw the value the caller sent — and the
   * repository was then handed the raw partial, which still carried it. A
   * caller could send a month count for a yearly listing, pass validation, and
   * have the write violate the CHECK and surface as a 500.
   *
   * The create path rejects this with a 422. The edit path must agree.
   */
  it("refuses a month count on a listing that is not a sublet", async () => {
    getOwnedListing.mockResolvedValue(existingListing());

    await expect(
      updateCurrentAgentDraftListing("listing_1", { subletMonths: 5 }),
    ).rejects.toMatchObject({ code: "VALIDATION_ERROR" });

    expect(updateDraftListing).not.toHaveBeenCalled();
  });

  it("refuses a month count when the edit switches away from sublet", async () => {
    getOwnedListing.mockResolvedValue(
      existingListing({ rental_duration: "sublet", sublet_months: 6 }),
    );

    await expect(
      updateCurrentAgentDraftListing("listing_1", {
        rentalDuration: "monthly",
        subletMonths: 6,
      }),
    ).rejects.toMatchObject({ code: "VALIDATION_ERROR" });
  });

  it("never hands the repository a month count the validator did not see", async () => {
    getOwnedListing.mockResolvedValue(
      existingListing({ rental_duration: "sublet", sublet_months: 6 }),
    );

    await updateCurrentAgentDraftListing("listing_1", {
      rentalDuration: "sublet",
      subletMonths: 9,
    });

    const [, , , written] = updateDraftListing.mock.calls.at(-1)!;
    expect(written.subletMonths).toBe(9);
    expect(written.rentalDuration).toBe("sublet");
  });
});
