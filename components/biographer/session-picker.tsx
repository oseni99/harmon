"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import {
  History,
  Loader2,
  MessageSquare,
  ChevronDown,
  Plus,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { useBiographerSession } from "./session-context";

type SessionSummary = {
  id: string;
  name: string | null;
  finalized: boolean;
  memoriesCaptured: number;
  recipientName: string | null;
  occasionLabel: string | null;
  createdAt: string;
  updatedAt: string;
};

export function BiographerSessionPicker() {
  const router = useRouter();
  const { sessionId, loadSession } = useBiographerSession();
  const [sessions, setSessions] = useState<SessionSummary[]>([]);
  const [loading, setLoading] = useState(false);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (!open) return;

    async function fetchSessions() {
      setLoading(true);
      try {
        const res = await fetch("/api/biographer/sessions");
        if (res.ok) {
          const data = await res.json();
          setSessions(data.sessions ?? []);
        }
      } catch {
        // ignore
      } finally {
        setLoading(false);
      }
    }

    fetchSessions();
  }, [open]);

  function formatDate(dateStr: string) {
    const date = new Date(dateStr);
    const now = new Date();
    const diff = now.getTime() - date.getTime();
    const days = Math.floor(diff / (1000 * 60 * 60 * 24));

    if (days === 0) {
      return `Today at ${date.toLocaleTimeString([], { hour: "numeric", minute: "2-digit" })}`;
    }
    if (days === 1) {
      return "Yesterday";
    }
    if (days < 7) {
      return `${days} days ago`;
    }
    return date.toLocaleDateString();
  }

  function handleSelect(id: string) {
    setOpen(false);
    if (id === sessionId) return;
    // Update URL and load session
    router.push(`/create/biographer?sessionId=${id}`);
    loadSession(id);
  }

  function handleNewSession() {
    setOpen(false);
    router.push("/create/biographer");
    window.location.reload();
  }

  return (
    <div className="absolute bottom-4 left-4 z-50">
      <DropdownMenu open={open} onOpenChange={setOpen}>
        <DropdownMenuTrigger asChild>
          <Button variant="outline" size="sm" className="gap-2">
            <History className="size-4" />
            Previous Sessions
            <ChevronDown className="size-3" />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="start" className="w-80">
          <DropdownMenuLabel className="flex items-center justify-between">
            <span>Your Sessions</span>
            <Button
              variant="ghost"
              size="sm"
              className="h-6 px-2 text-xs"
              onClick={handleNewSession}
            >
              <Plus className="size-3 mr-1" />
              New
            </Button>
          </DropdownMenuLabel>
          <DropdownMenuSeparator />

          {loading ? (
            <div className="flex items-center justify-center py-4">
              <Loader2 className="size-4 animate-spin text-muted-foreground" />
            </div>
          ) : sessions.length === 0 ? (
            <div className="py-4 text-center text-sm text-muted-foreground">
              No previous sessions
            </div>
          ) : (
            sessions.map((s) => (
              <DropdownMenuItem
                key={s.id}
                onClick={() => handleSelect(s.id)}
                className="flex flex-col items-start gap-1 py-2 cursor-pointer"
              >
                <div className="flex items-center gap-2 w-full">
                  <MessageSquare className="size-3 text-muted-foreground shrink-0" />
                  <span className="font-medium truncate flex-1">
                    {s.name || s.recipientName || "Untitled"}
                    {s.occasionLabel && (
                      <span className="text-muted-foreground font-normal">
                        {" "}
                        · {s.occasionLabel}
                      </span>
                    )}
                  </span>
                  {s.id === sessionId && (
                    <span className="text-xs text-primary">Current</span>
                  )}
                </div>
                <div className="flex items-center gap-2 text-xs text-muted-foreground pl-5">
                  <span>{s.memoriesCaptured} memories</span>
                  <span>·</span>
                  <span>{formatDate(s.updatedAt)}</span>
                  {s.finalized && (
                    <>
                      <span>·</span>
                      <span className="text-green-600">Finalized</span>
                    </>
                  )}
                </div>
              </DropdownMenuItem>
            ))
          )}
        </DropdownMenuContent>
      </DropdownMenu>
    </div>
  );
}
