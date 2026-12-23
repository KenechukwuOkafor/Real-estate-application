/**
 * A missing number may be tolerated in development and nowhere else.
 */
import { afterEach, describe, expect, it, vi } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";

import { SupportWhatsAppLink } from "@/components/support-whatsapp-link";

afterEach(() => {
  vi.unstubAllEnvs();
});

function render(nodeEnv: string, number: string) {
  vi.stubEnv("NODE_ENV", nodeEnv);
  vi.stubEnv("NEXT_PUBLIC_SUPPORT_WHATSAPP", number);
  return renderToStaticMarkup(<SupportWhatsAppLink topic="general" />);
}

describe("SupportWhatsAppLink", () => {
  it.each(["development", "production"])("links to the number in %s", (env) => {
    expect(render(env, "+234 803 000 0000")).toContain(
      "https://wa.me/2348030000000",
    );
  });

  it("names the missing variable in development, and offers no link", () => {
    const html = render("development", "");

    expect(html).toContain("NEXT_PUBLIC_SUPPORT_WHATSAPP");
    expect(html).not.toContain("<a");
  });

  it("throws in production rather than showing a dead end", () => {
    expect(() => render("production", "")).toThrow(/CONFIG_ENV_VAR_MISSING/);
  });
});
