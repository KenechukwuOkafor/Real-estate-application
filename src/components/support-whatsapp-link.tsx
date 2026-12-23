import {
  type SupportContext,
  supportNumberProblem,
  supportWhatsappUrl,
} from "@/lib/support-contact";

type SupportWhatsAppLinkProps = SupportContext & {
  className?: string;
  label?: string;
};

/**
 * "Message us on WhatsApp", with the context already typed.
 *
 * One component so the label, the new-tab behaviour and the prefilled message
 * cannot drift between the places that offer it. Usable from server and client
 * components alike: the number is a NEXT_PUBLIC_ variable, inlined at build.
 *
 * In development only, a missing number is stated in the link's place instead
 * of thrown. Throwing here took down the whole page around the link, so an
 * unset variable hid the agent's Account page from whoever was working on it.
 * Everywhere else it still throws, and a production build still refuses to run
 * without a number: this must never become a quiet fallback in front of users.
 */
export function SupportWhatsAppLink({
  className = "text-sm font-medium underline underline-offset-4",
  label = "Message us on WhatsApp",
  ...context
}: SupportWhatsAppLinkProps) {
  if (process.env.NODE_ENV === "development") {
    const problem = supportNumberProblem(
      process.env.NEXT_PUBLIC_SUPPORT_WHATSAPP,
    );

    if (problem) {
      return (
        <span className="mt-3 block rounded-tile bg-attention-surface px-3 py-2 text-sm text-attention-ink">
          Development only: {problem}
        </span>
      );
    }
  }

  return (
    <a
      className={className}
      href={supportWhatsappUrl(context)}
      rel="noopener noreferrer"
      target="_blank"
    >
      {label}
    </a>
  );
}
