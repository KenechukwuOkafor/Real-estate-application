/**
 * Paths a signed-out visitor is turned away from before anything else runs.
 *
 * `(.*)` continues a word as happily as it starts a new segment. `/api/agent(.*)`
 * also matched `/api/agents/<handle>/views`, the PUBLIC page's view counter, so
 * no signed-out visit to an agent's page was ever counted. Where a public path
 * shares the opening letters, end the pattern with a slash.
 * `protected-routes.test.ts` sorts every API route into one side or the other.
 */
export const PROTECTED_ROUTES = [
  "/agent(.*)",
  "/dashboard(.*)",
  "/onboarding(.*)",
  "/admin(.*)",
  "/api/agent/(.*)",
  "/api/admin(.*)",
  "/api/chats(.*)",
  "/api/inspection-requests(.*)",
  "/api/me(.*)",
  "/api/reports(.*)",
  "/api/saved-listings(.*)",
];
