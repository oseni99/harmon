"use client";

import { useState, useRef, useEffect } from "react";
import { Send, AudioLines, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";
import { useBiographerSession } from "@/components/biographer/session-context";

const totalMemories = 6;

function HarmonyAvatar() {
  return (
    <div className="flex items-center justify-center size-8 rounded-full bg-primary/15 ring-1 ring-primary/25 shrink-0">
      <AudioLines className="size-4 text-primary" />
    </div>
  );
}

function MessageBubble({
  message,
}: {
  message: { role: "harmony" | "user"; content: string };
}) {
  const isHarmony = message.role === "harmony";

  return (
    <div
      className={cn(
        "flex gap-3 max-w-[85%]",
        isHarmony ? "self-start" : "self-end flex-row-reverse",
      )}
    >
      {isHarmony && <HarmonyAvatar />}
      <div
        className={cn(
          "rounded-2xl px-4 py-3 text-sm leading-relaxed",
          isHarmony
            ? "bg-secondary text-secondary-foreground rounded-tl-sm"
            : "bg-primary/10 text-card-foreground border border-primary/20 rounded-tr-sm",
        )}
      >
        {message.content}
      </div>
    </div>
  );
}

function ProgressTracker({ capturedMemories }: { capturedMemories: number }) {
  return (
    <div className="flex items-center gap-3 px-1 py-2">
      <span className="text-xs font-medium text-muted-foreground">
        Memory {capturedMemories} of {totalMemories}
      </span>
      <div className="flex gap-1.5">
        {Array.from({ length: totalMemories }).map((_, i) => (
          <div
            key={i}
            className={cn(
              "h-1.5 rounded-full transition-all",
              i < capturedMemories ? "w-6 bg-primary" : "w-3 bg-border",
            )}
          />
        ))}
      </div>
    </div>
  );
}

export function ChatPanel() {
  const [inputValue, setInputValue] = useState("");
  const [songName, setSongName] = useState("");
  const [starting, setStarting] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);
  const {
    sessionId,
    sessionName,
    messages,
    memoriesCaptured,
    sending,
    error,
    send,
    start,
    loading,
  } = useBiographerSession();

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages.length]);

  const handleStartSession = async () => {
    if (starting) return;
    setStarting(true);
    await start(songName.trim() || undefined);
    setStarting(false);
  };

  // Show start screen if no session exists yet
  if (!sessionId && !loading) {
    return (
      <div className="flex flex-col h-full items-center justify-center px-6">
        <div className="max-w-md w-full space-y-6 text-center">
          <div className="flex justify-center">
            <div className="flex items-center justify-center size-16 rounded-full bg-primary/15 ring-1 ring-primary/25">
              <Sparkles className="size-8 text-primary" />
            </div>
          </div>
          <div className="space-y-2">
            <h2 className="text-2xl font-semibold text-foreground">
              Start a New Song
            </h2>
            <p className="text-muted-foreground text-sm">
              Give your song a name to help you remember who it&apos;s for.
            </p>
          </div>
          <div className="space-y-4">
            <Input
              value={songName}
              onChange={(e) => setSongName(e.target.value)}
              placeholder="e.g., Mom's Birthday Song, Anniversary Gift..."
              className="text-center"
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  e.preventDefault();
                  handleStartSession();
                }
              }}
            />
            <Button
              size="lg"
              className="w-full"
              onClick={handleStartSession}
              disabled={starting}
            >
              {starting ? "Starting..." : "Begin Session"}
            </Button>
            <p className="text-xs text-muted-foreground">
              You can leave this blank and we&apos;ll figure it out together.
            </p>
          </div>
          {error && (
            <div className="rounded-xl border border-destructive/30 bg-destructive/10 px-4 py-3 text-sm text-destructive">
              {error}
            </div>
          )}
        </div>
      </div>
    );
  }

  // Show loading state
  if (loading) {
    return (
      <div className="flex flex-col h-full items-center justify-center">
        <div className="flex items-center gap-2 text-muted-foreground">
          <div className="size-2 rounded-full bg-primary animate-pulse" />
          <span className="text-sm">Loading session...</span>
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col h-full">
      {/* Header */}
      <div className="flex items-center gap-3 px-6 py-4 border-b border-border">
        <HarmonyAvatar />
        <div>
          <h2 className="text-sm font-semibold text-foreground">Harmony</h2>
          <p className="text-xs text-muted-foreground">
            {sessionName ? `Working on: ${sessionName}` : "Listening..."}
          </p>
        </div>
        <div className="ml-auto flex items-center gap-1.5">
          <div className="size-2 rounded-full bg-primary animate-pulse" />
          <span className="text-xs text-muted-foreground font-mono">
            {sending ? "Thinking..." : "Session active"}
          </span>
        </div>
      </div>

      {/* Messages */}
      <div ref={scrollRef} className="flex-1 overflow-y-auto px-6 py-6">
        <div className="flex flex-col gap-5">
          {messages.map((msg) => (
            <MessageBubble key={msg.id} message={msg} />
          ))}
          {error && (
            <div className="rounded-xl border border-destructive/30 bg-destructive/10 px-4 py-3 text-sm text-destructive">
              {error}
            </div>
          )}
        </div>
      </div>

      {/* Input area */}
      <div className="px-6 pb-5 pt-2">
        <ProgressTracker capturedMemories={memoriesCaptured} />
        <div className="relative mt-2">
          <textarea
            value={inputValue}
            onChange={(e) => setInputValue(e.target.value)}
            placeholder="Share a memory..."
            rows={2}
            className="w-full resize-none rounded-xl border border-border bg-secondary px-4 py-3 pr-14 text-sm text-foreground placeholder:text-muted-foreground/60 focus:outline-none focus:ring-2 focus:ring-primary/40 focus:border-primary/50 transition-all"
            onKeyDown={async (e) => {
              if (e.key === "Enter" && !e.shiftKey) {
                e.preventDefault();
                const msg = inputValue;
                setInputValue("");
                await send(msg);
              }
            }}
          />
          <Button
            size="icon"
            className="absolute right-3 bottom-3 size-8 rounded-lg bg-primary text-primary-foreground hover:bg-primary/90"
            disabled={sending || inputValue.trim().length === 0}
            onClick={async () => {
              const msg = inputValue;
              setInputValue("");
              await send(msg);
            }}
          >
            <Send className="size-4" />
            <span className="sr-only">Send message</span>
          </Button>
        </div>
      </div>
    </div>
  );
}
