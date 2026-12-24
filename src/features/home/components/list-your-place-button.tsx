"use client";

import { SignUpButton } from "@clerk/nextjs";

/**
 * The agent's way in from the home page.
 *
 * Sign-up lands on /onboarding, which is where a new account chooses to list
 * places. There is no separate agent sign-up to link to.
 */
export function ListYourPlaceButton() {
  return (
    <SignUpButton forceRedirectUrl="/onboarding" mode="modal">
      <button
        className="h-12 whitespace-nowrap rounded-control bg-ink px-5 text-base font-semibold text-ground transition-colors hover:bg-ink-soft"
        type="button"
      >
        List your place
      </button>
    </SignUpButton>
  );
}
