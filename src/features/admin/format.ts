/** "14 Nov 2026, 11:32" in Nigerian time, whichever clock the server keeps. */
export function formatSubmittedAt(value: string | null) {
  return value
    ? new Date(value).toLocaleString("en-NG", {
        day: "numeric",
        hour: "2-digit",
        hourCycle: "h23",
        minute: "2-digit",
        month: "short",
        timeZone: "Africa/Lagos",
        year: "numeric",
      })
    : "not yet";
}
