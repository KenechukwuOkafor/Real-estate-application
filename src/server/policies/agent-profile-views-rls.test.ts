/**
 * Who may record a view of an agent's public page.
 *
 * Every refusal here is paired with the same caller succeeding. Until 0045 the
 * policy RAISED for signed-out callers, which a suite of refusals alone would
 * have reported as working.
 */
import { randomUUID } from "node:crypto";

import { afterAll, beforeAll, describe, expect, it } from "vitest";

import { type CastMember, getCast } from "../../../test/helpers/cast";
import { mintFreshToken } from "../../../test/helpers/clerk-tokens";
import {
  asAnon,
  asServiceRole,
  asUser,
  rlsIntegrationEnabled,
} from "../../../test/helpers/rls-clients";

const suite = rlsIntegrationEnabled() ? describe : describe.skip;

suite("RLS: agent_profile_views", () => {
  const session = `rls-${randomUUID()}`;
  let svc: ReturnType<typeof asServiceRole>;
  let seeker: CastMember;
  let verifiedId: string;
  let unverifiedId: string;

  beforeAll(async () => {
    svc = asServiceRole();
    seeker = getCast().seeker;

    // Oldest first, so these are the seeded profiles and not another suite's.
    const profiles = await svc
      .from("agent_profiles")
      .select("id, verification_status")
      .is("deleted_at", null)
      .order("created_at");
    if (profiles.error) throw profiles.error;

    verifiedId = profiles.data.find((row) => row.verification_status === "verified")!.id;
    unverifiedId = profiles.data.find((row) => row.verification_status !== "verified")!.id;
  });

  afterAll(async () => {
    await svc.from("agent_profile_views").delete().like("session_id", `${session}%`);
  });

  async function recorded(sessionId: string) {
    const { data, error } = await svc
      .from("agent_profile_views")
      .select("agent_profile_id, viewer_user_id")
      .eq("session_id", sessionId);
    if (error) throw error;
    return data;
  }

  it("records a signed-out visitor, attributed to nobody", async () => {
    const sessionId = `${session}-anon`;
    const { error } = await asAnon()
      .from("agent_profile_views")
      .insert({ agent_profile_id: verifiedId, session_id: sessionId });

    expect(error).toBeNull();
    expect(await recorded(sessionId)).toEqual([
      { agent_profile_id: verifiedId, viewer_user_id: null },
    ]);
  });

  it("records a signed-in visitor as themselves", async () => {
    const sessionId = `${session}-seeker`;
    const { error } = await asUser(await mintFreshToken(seeker))
      .from("agent_profile_views")
      .insert({ agent_profile_id: verifiedId, session_id: sessionId });

    expect(error).toBeNull();
    expect(await recorded(sessionId)).toEqual([
      { agent_profile_id: verifiedId, viewer_user_id: seeker.userId },
    ]);
  });

  it("refuses a view of an unverified agent", async () => {
    const sessionId = `${session}-unverified`;
    const { error } = await asAnon()
      .from("agent_profile_views")
      .insert({ agent_profile_id: unverifiedId, session_id: sessionId });

    // The message separates the policy refusing from the policy raising: both
    // are 42501, and only the first is this rule working.
    expect(error?.code).toBe("42501");
    expect(error?.message).toContain("row-level security");
    expect(await recorded(sessionId)).toEqual([]);
  });

  it("refuses a caller naming the viewer", async () => {
    const sessionId = `${session}-forged`;
    const { error } = await asAnon().from("agent_profile_views").insert({
      agent_profile_id: verifiedId,
      session_id: sessionId,
      viewer_user_id: seeker.userId,
    } as never);

    expect(error?.code).toBe("42501");
    expect(await recorded(sessionId)).toEqual([]);
  });
});
