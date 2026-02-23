import { BiographerHeader } from "@/components/biographer/biographer-header";
import { ChatPanel } from "@/components/biographer/chat-panel";
import { MemoryPanel } from "@/components/biographer/memory-panel";
import { BiographerSessionProvider } from "@/components/biographer/session-context";
import { BiographerSessionPicker } from "@/components/biographer/session-picker";

export const metadata = {
  title: "HarmonyGift — Biographer Session",
  description:
    "Share your memories and we'll turn them into a personalized song.",
};

type Props = {
  searchParams: Promise<{ sessionId?: string }>;
};

export default async function BiographerPage({ searchParams }: Props) {
  const { sessionId } = await searchParams;

  return (
    <div className="flex flex-col h-dvh bg-background">
      <BiographerHeader />
      <BiographerSessionProvider initialSessionId={sessionId || null}>
        <div className="flex flex-1 min-h-0">
          {/* Left column: Conversation - 60% */}
          <div className="flex-[3] min-w-0 relative">
            <ChatPanel />
            {/* Previous sessions picker (dev tool) */}
            <BiographerSessionPicker />
          </div>
          {/* Right column: Memory sidebar - 40% */}
          <div className="hidden md:flex flex-[2] min-w-0">
            <MemoryPanel />
          </div>
        </div>
      </BiographerSessionProvider>
    </div>
  );
}
