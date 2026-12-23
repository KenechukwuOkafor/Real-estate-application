import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";

import { describe, expect, it } from "vitest";

/**
 * Browser code may not read settings through appEnv.
 *
 * Next.js inlines the literal text `process.env.NEXT_PUBLIC_…` into browser
 * bundles. appEnv looks its values up by name, which works on a server and in
 * these tests and returns nothing in a browser, so running the code here cannot
 * reveal the mistake. Reading the source can.
 */
function sourceFiles(directory: string): string[] {
  return readdirSync(directory, { withFileTypes: true }).flatMap((entry) => {
    const path = join(directory, entry.name);
    if (entry.isDirectory()) return sourceFiles(path);
    return /\.tsx?$/.test(entry.name) && !entry.name.includes(".test.") ? [path] : [];
  });
}

const clientFiles = sourceFiles(join(process.cwd(), "src")).filter((path) =>
  /^\s*["']use client["']/.test(readFileSync(path, "utf8")),
);

describe("settings in browser code", () => {
  it("finds the client files it is meant to check", () => {
    expect(clientFiles.length).toBeGreaterThan(20);
    expect(clientFiles.some((path) => path.endsWith("supabase/browser.ts"))).toBe(true);
  });

  it("never goes through appEnv or a lookup by name", () => {
    const offenders = clientFiles.filter((path) =>
      /@\/lib\/env["']|process\.env\[/.test(readFileSync(path, "utf8")),
    );

    expect(offenders).toEqual([]);
  });
});
