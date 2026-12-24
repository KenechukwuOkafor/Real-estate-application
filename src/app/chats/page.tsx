import Link from "next/link";
import { redirect } from "next/navigation";

import { listCurrentUserChats } from "@/server/services/chat-service";
import { getCurrentAppUser } from "@/server/services/user-sync-service";

export const dynamic = "force-dynamic";

function formatDateTime(value: string | null) {
  if (!value) {
    return "No messages yet";
  }

  return new Intl.DateTimeFormat("en-NG", {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(new Date(value));
}

function formatInspectionStatus(status: string | null | undefined) {
  if (!status) {
    return "unknown";
  }

  return status.replaceAll("_", " ");
}

export default async function ChatsPage() {
  const user = await getCurrentAppUser();

  if (!user) {
    redirect("/sign-in");
  }

  const chats = await listCurrentUserChats().catch(() => null);

  if (!chats) {
    redirect("/dashboard");
  }

  return (
    <main className="min-h-screen bg-ground px-page py-6 md:py-10 text-ink">
      <div className="flex w-full flex-col gap-6">
        <header>
          <h1 className="text-2xl font-bold tracking-tight md:text-4xl">Chats</h1>
          <p className="mt-2 max-w-[65ch] text-base leading-7 text-muted">
            Every inspection request opens its own chat, so you can agree the visit
            in one place.
          </p>
        </header>

        {chats.length === 0 ? (
          <section className="rounded-card bg-sunken p-8 text-muted">
            No chats yet. Inspection conversations will appear here after a request
            is created from a listing.
          </section>
        ) : null}

        <section className="divide-y divide-line overflow-hidden rounded-card border border-line empty:hidden">
          {chats.map((chat) => {
            const listingTitle = chat.listings?.title ?? "Listing";
            const counterparty = user.roles.includes("agent")
              ? chat.counterpartyName ?? "the seeker"
              : "the agent";

            return (
              <Link
                key={chat.id}
                className="block p-4 hover:bg-sunken md:p-5"
                href={`/chats/${chat.id}`}
              >
                <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
                  <h2 className="text-base font-semibold md:text-lg">{listingTitle}</h2>
                  <p className="text-sm text-subtle">
                    {formatDateTime(chat.last_message_at ?? chat.created_at)}
                  </p>
                </div>
                <p className="mt-0.5 text-base text-muted">
                  Chat with {counterparty} · inspection{" "}
                  {formatInspectionStatus(chat.inspection_requests?.status)}
                </p>
                {chat.inspection_requests?.message ? (
                  <p className="mt-1.5 line-clamp-2 max-w-[75ch] text-base text-body">
                    {chat.inspection_requests.message}
                  </p>
                ) : null}
              </Link>
            );
          })}
        </section>
      </div>
    </main>
  );
}
