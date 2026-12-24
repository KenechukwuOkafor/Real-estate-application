import { readdirSync } from "node:fs";
import path from "node:path";

import { createRouteMatcher } from "@clerk/nextjs/server";
import { NextRequest } from "next/server";
import { describe, expect, it } from "vitest";

import { PROTECTED_ROUTES } from "./protected-routes";

/**
 * Every API route a signed-out caller may reach. A new one is added here on
 * purpose; anything not listed must be behind the sign-in check.
 */
const PUBLIC_API_ROUTES = [
  "/api/agents/[handle]/views",
  "/api/dev-auth/login",
  "/api/dev-auth/logout",
  "/api/jobs/drain",
  "/api/listings",
  "/api/listings/[slugOrPublicId]",
  "/api/listings/[slugOrPublicId]/views",
  "/api/monitoring/absence",
];

const appDirectory = path.resolve(__dirname, "../../app");

const apiRoutes = readdirSync(path.join(appDirectory, "api"), { recursive: true })
  .map(String)
  .filter((file) => path.basename(file) === "route.ts")
  .map((file) => `/api/${path.dirname(file)}`)
  .sort();

const isProtected = createRouteMatcher(PROTECTED_ROUTES);
const isPathProtected = (route: string) =>
  isProtected(
    new NextRequest(`http://localhost${route.replace(/\[[^\]]+\]/g, "sample-value")}`),
  );

describe("PROTECTED_ROUTES", () => {
  it("leaves exactly the public API routes open", () => {
    expect(apiRoutes.filter((route) => !isPathProtected(route))).toEqual(
      PUBLIC_API_ROUTES,
    );
  });

  it.each(["/agent", "/agent/listings", "/dashboard", "/onboarding", "/admin/listings"])(
    "protects %s",
    (page) => {
      expect(isPathProtected(page)).toBe(true);
    },
  );

  it.each(["/", "/a/prime-homes-nsukka", "/listings/some-place"])(
    "leaves %s open",
    (page) => {
      expect(isPathProtected(page)).toBe(false);
    },
  );
});
