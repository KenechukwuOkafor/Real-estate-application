"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { SupportWhatsAppLink } from "@/components/support-whatsapp-link";
import {
  errorCopyForResponse,
  supportTopicForResponse,
} from "@/features/errors/error-copy";
import type { SupportTopic } from "@/lib/support-contact";

const roleOptions = [
  {
    description: "Browse listings, save homes, and request inspections.",
    label: "Student",
    value: "student",
  },
  {
    description:
      "Create drafts and manage inquiries right away. Publishing a listing needs identity verification first.",
    label: "Agent",
    value: "agent",
  },
] as const;

export function RoleSelectionForm() {
  const router = useRouter();
  const [selectedRoles, setSelectedRoles] = useState<string[]>(["student"]);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [supportTopic, setSupportTopic] = useState<SupportTopic | null>(null);

  function toggleRole(role: string) {
    setSelectedRoles((current) => {
      if (current.includes(role)) {
        return current.filter((item) => item !== role);
      }

      return [...current, role];
    });
  }

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (selectedRoles.length === 0) {
      setError("Select at least one role to continue.");
      return;
    }

    setIsSubmitting(true);
    setError(null);
    setSupportTopic(null);

    const response = await fetch("/api/me/bootstrap", {
      body: JSON.stringify({
        roles: selectedRoles,
      }),
      headers: {
        "Content-Type": "application/json",
      },
      method: "POST",
    });

    if (!response.ok) {
      const payload = (await response.json().catch(() => null)) as
        | { error?: { code?: string; message?: string } }
        | null;

      setError(errorCopyForResponse(payload));
      setSupportTopic(supportTopicForResponse(payload));
      setIsSubmitting(false);
      return;
    }

    router.push("/dashboard");
    router.refresh();
  }

  return (
    <form className="flex flex-col gap-6" onSubmit={handleSubmit}>
      <div className="grid gap-4 md:grid-cols-2">
        {roleOptions.map((role) => {
          const active = selectedRoles.includes(role.value);

          return (
            <button
              key={role.value}
              className={`rounded-card border p-6 text-left transition-colors ${
                active
                  ? "border-ink bg-ink text-on-action"
                  : "border-line-strong bg-paper text-ink hover:border-ink"
              }`}
              aria-pressed={active}
              onClick={() => toggleRole(role.value)}
              type="button"
            >
              <p className="text-lg font-semibold">{role.label}</p>
              <p className="mt-2 text-base leading-7 opacity-80">{role.description}</p>
            </button>
          );
        })}
      </div>

      {error ? (
        <div className="rounded-tile border border-fix-line bg-fix-surface px-4 py-3 text-sm text-fix">
          {error}
          {supportTopic ? (
            <SupportWhatsAppLink
              className="mt-2 block font-medium text-fix-strong underline underline-offset-4"
              topic={supportTopic}
            />
          ) : null}
        </div>
      ) : null}

      <div className="flex items-center justify-between gap-4">
        <p className="text-base text-muted">
          You can update or expand your roles later.
        </p>
        <button
          className="inline-flex h-11 items-center rounded-control bg-action px-4 text-base font-semibold text-on-action hover:bg-action-hover disabled:cursor-not-allowed disabled:opacity-60"
          disabled={isSubmitting}
          type="submit"
        >
          {isSubmitting ? "Saving..." : "Continue"}
        </button>
      </div>
    </form>
  );
}
