"use client";

import { useState } from "react";
import { errorCopyForResponse } from "@/features/errors/error-copy";

type AgentProfileFormProps = {
  initialBio?: string | null;
  initialDisplayName?: string;
};

export function AgentProfileForm({
  initialBio,
  initialDisplayName,
}: AgentProfileFormProps) {
  const [displayName, setDisplayName] = useState(initialDisplayName ?? "");
  const [bio, setBio] = useState(initialBio ?? "");
  const [isSaving, setIsSaving] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setIsSaving(true);
    setMessage(null);
    setError(null);

    const response = await fetch("/api/agent/profile", {
      body: JSON.stringify({ bio, displayName }),
      headers: { "Content-Type": "application/json" },
      method: "PUT",
    });

    const payload = (await response.json().catch(() => null)) as
      | { error?: { message?: string } }
      | null;

    if (!response.ok) {
      setError(errorCopyForResponse(payload));
      setIsSaving(false);
      return;
    }

    setMessage("Agent profile saved.");
    setIsSaving(false);
  }

  return (
    <form className="flex flex-col gap-5" onSubmit={onSubmit}>
      <label className="flex flex-col gap-2 text-sm text-body">
        <span>Display name</span>
        <input
          className="h-12 rounded-field border border-line bg-paper px-4"
          onChange={(event) => setDisplayName(event.target.value)}
          placeholder="Prime Homes Nsukka"
          value={displayName}
        />
      </label>

      <label className="flex flex-col gap-2 text-sm text-body">
        <span>Bio</span>
        <textarea
          className="min-h-32 rounded-field border border-line bg-paper px-4 py-3"
          onChange={(event) => setBio(event.target.value)}
          placeholder="Briefly describe your rental focus and service area."
          value={bio}
        />
      </label>

      {error ? <p className="text-sm text-fix">{error}</p> : null}
      {message ? <p className="text-sm text-verified">{message}</p> : null}

      <div className="flex justify-end">
        <button
          className="h-11 rounded-control bg-action px-4 text-base font-semibold text-on-action hover:bg-action-hover disabled:opacity-60"
          disabled={isSaving}
          type="submit"
        >
          {isSaving ? "Saving..." : "Save profile"}
        </button>
      </div>
    </form>
  );
}
