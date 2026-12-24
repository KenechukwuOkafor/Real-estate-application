import Link from "next/link";

import { SupportWhatsAppLink } from "@/components/support-whatsapp-link";
import { CURRENT_MARKET } from "@/features/listings/market";

const LINK_CLASS =
  "flex h-11 items-center text-base text-muted transition-colors hover:text-ink";

/**
 * Who is behind the page, and how to reach a person.
 *
 * Only links that lead somewhere are listed. Terms and privacy pages do not
 * exist yet, so they are not named here.
 */
export function HomeFooter() {
  return (
    <footer className="mt-16 border-t border-line pt-8 pb-6 md:mt-24">
      <div className="flex flex-col gap-6 md:flex-row md:items-start md:justify-between">
        <div>
          <p className="text-xl font-bold tracking-tight text-action">Ruvo</p>
          <p className="mt-1 max-w-sm text-base text-muted">
            Rentals reviewed by a person before you see them. Open in{" "}
            {CURRENT_MARKET} today.
          </p>
        </div>

        <nav aria-label="Footer" className="flex flex-col md:flex-row md:gap-8">
          <Link className={LINK_CLASS} href="/listings">
            Browse rentals
          </Link>
          <SupportWhatsAppLink
            className={LINK_CLASS}
            label="Message us on WhatsApp"
            topic="general"
          />
        </nav>
      </div>

      <p className="mt-8 text-sm text-subtle">© {new Date().getFullYear()} Ruvo</p>
    </footer>
  );
}
