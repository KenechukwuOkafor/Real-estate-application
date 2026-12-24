"use client";

import { createBrowserClient } from "@supabase/ssr";

import { AppError } from "@/lib/api/app-error";
import type { Database } from "@/types/database";

/**
 * The Supabase client for code that runs in the browser.
 *
 * The two settings are written out in full, and must stay that way. Next.js
 * replaces the exact text `process.env.NEXT_PUBLIC_…` with its value when it
 * builds browser code; a lookup by name, which is how appEnv reads them, is
 * left alone and finds nothing. This used appEnv until December 2026, so every
 * upload from a real browser failed before it began: listing photos, agent
 * photos and verification documents. Server-side tests could not see it,
 * because on a server the lookup works.
 */
export function createSupabaseBrowserClient() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

  if (!url || !anonKey) {
    throw new AppError(
      "CONFIG_ENV_VAR_MISSING",
      "Missing NEXT_PUBLIC_SUPABASE_URL or NEXT_PUBLIC_SUPABASE_ANON_KEY in the browser build.",
    );
  }

  return createBrowserClient<Database>(url, anonKey);
}
