import Link from "next/link";
import { notFound, redirect } from "next/navigation";

import { ChatThread } from "@/features/chats/components/chat-thread";
import { getCurrentUserChatThread } from "@/server/services/chat-service";
import { markChatRead } from "@/server/services/inspection-service";
import { getCurrentAppUser } from "@/server/services/user-sync-service";

export const dynamic = "force-dynamic";

type ChatThreadPageProps = {
  params: Promise<{ chatId: string }>;
};

export default async function ChatThreadPage({ params }: ChatThreadPageProps) {
  const user = await getCurrentAppUser();

  if (!user) {
    redirect("/sign-in");
  }

  const { chatId } = await params;
  const result = await getCurrentUserChatThread(chatId).catch((error: unknown) => {
    // Branch on the code, not the sentence. Matching "Chat not found." meant
    // rewording that message would silently turn a 404 into an unhandled throw,
    // which is the coupling this slice exists to remove.
    if ((error as { code?: string })?.code === "CHAT_NOT_FOUND") {
      return null;
    }

    throw error;
  });

  if (!result) {
    notFound();
  }

  /**
   * Opening the thread is what "read" means here.
   *
   * After the fetch, so a chat the caller cannot see is never written to, and
   * awaited so the unread badge on the inspection inbox is already clear by the
   * time the agent navigates back. markChatRead swallows its own failures — see
   * the service — because a badge that fails to clear must not take the
   * conversation down with it.
   */
  await markChatRead(chatId);

  const listingTitle = result.chat.listings?.title ?? "Listing";
  const listingHref = result.chat.listings?.slug
    ? `/listings/${result.chat.listings.slug}`
    : result.chat.listings?.id
      ? `/listings/${result.chat.listings.id}`
      : null;
  const counterpartyLabel = user.roles.includes("agent")
    ? result.counterpartyName ?? "the seeker"
    : "the agent";

  return (
    <main className="min-h-screen bg-ground px-page py-6 md:py-10 text-ink">
      <div className="flex w-full flex-col gap-2">
        <Link
          className="-ml-2 flex h-11 items-center gap-1.5 self-start rounded-control px-2 text-base font-medium text-body hover:bg-sunken-strong"
          href="/chats"
        >
          <span aria-hidden="true">←</span> All chats
        </Link>

        <ChatThread
          chatId={result.chat.id}
          counterpartyLabel={counterpartyLabel}
          inspectionRequestId={result.chat.inspection_requests?.id ?? null}
          inspectionStatus={result.chat.inspection_requests?.status ?? null}
          introMessage={result.chat.inspection_requests?.message ?? null}
          listingHref={listingHref}
          listingTitle={listingTitle}
          messages={result.messages}
          viewerIsAgent={user.roles.includes("agent")}
          viewerUserId={result.viewerUserId}
        />
      </div>
    </main>
  );
}
