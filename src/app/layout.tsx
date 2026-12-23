import type { Metadata } from "next";
import { Public_Sans } from "next/font/google";
import { ClerkProvider } from "@clerk/nextjs";

import { AppShellHeader } from "@/components/app-shell-header";
import { CURRENT_MARKET } from "@/features/listings/market";
import "./globals.css";

/**
 * Any replacement must contain ₦ (U+20A6). Many popular families do not, and
 * the browser then borrows the sign from another font on every price.
 *
 * "latin-ext" is listed because that is the file ₦ lives in. Leaving it out
 * would not save the download, only delay it until after the prices draw.
 */
const publicSans = Public_Sans({
  subsets: ["latin", "latin-ext"],
  variable: "--font-sans",
  display: "swap",
});

/**
 * The default description for every route that does not set its own, which is
 * what link previews and search results show when a listing is forwarded.
 *
 * Every clause here must describe behaviour that exists. This block kept three
 * claims the homepage copy had already corrected: administrators review
 * listings, not agents; nothing is scheduled, because inspection_requests has
 * no scheduled-time column at all; and an agent is reviewed rather than
 * identity-verified.
 */
export const metadata: Metadata = {
  title: `Ruvo — Reviewed rentals in ${CURRENT_MARKET}`,
  description:
    `Browse rentals in ${CURRENT_MARKET}. Every listing is reviewed before publishing, priced upfront, and open for an inspection request in-app.`,
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className={`h-full antialiased ${publicSans.variable}`}>
      <body className="min-h-full flex flex-col">
        <ClerkProvider>
          <AppShellHeader />
          {children}
        </ClerkProvider>
      </body>
    </html>
  );
}
