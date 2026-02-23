"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";

type ChatMessage = {
  id: string;
  role: "harmony" | "user";
  content: string;
  createdAt: string;
};

type MemoryObject = {
  recipientName?: string;
  occasionLabel?: string;
  relationship?: string;
  memories?: Array<{ text: string; tags?: string[]; traits?: string[] }>;
  traits?: string[];
  tags?: string[];
};

type SessionState = {
  sessionId: string | null;
  sessionName: string | null;
  messages: ChatMessage[];
  memoryObject: MemoryObject;
  memoriesCaptured: number;
  sending: boolean;
  error: string | null;
  loading: boolean;
  start: (name?: string) => Promise<void>;
  send: (message: string) => Promise<void>;
  loadSession: (id: string) => Promise<void>;
};

const BiographerSessionContext = createContext<SessionState | null>(null);

function newId() {
  return typeof crypto !== "undefined" && "randomUUID" in crypto
    ? crypto.randomUUID()
    : String(Date.now());
}

type BiographerSessionProviderProps = {
  children: React.ReactNode;
  initialSessionId?: string | null;
};

export function BiographerSessionProvider({
  children,
  initialSessionId,
}: BiographerSessionProviderProps) {
  const [sessionId, setSessionId] = useState<string | null>(null);
  const [sessionName, setSessionName] = useState<string | null>(null);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [memoryObject, setMemoryObject] = useState<MemoryObject>({});
  const [memoriesCaptured, setMemoriesCaptured] = useState(0);
  const [sending, setSending] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const startedRef = useRef(false);

  const loadSession = useCallback(async (id: string) => {
    setLoading(true);
    setError(null);

    const res = await fetch(`/api/biographer/sessions/${id}`);
    if (!res.ok) {
      const data = (await res.json().catch(() => null)) as any;
      setError(data?.error ?? "Failed to load session.");
      setLoading(false);
      return;
    }

    const data = (await res.json()) as {
      session: {
        id: string;
        name: string | null;
        finalized: boolean;
        memoriesCaptured: number;
        memoryObject: MemoryObject;
        messages: Array<{
          role: "harmony" | "user";
          content: string;
          createdAt: string;
        }>;
      };
    };

    setSessionId(data.session.id);
    setSessionName(data.session.name ?? null);
    setMemoriesCaptured(data.session.memoriesCaptured ?? 0);
    setMemoryObject(data.session.memoryObject ?? {});
    setMessages(
      (data.session.messages ?? []).map((m) => ({
        id: newId(),
        role: m.role,
        content: m.content,
        createdAt: m.createdAt,
      })),
    );
    setLoading(false);
    startedRef.current = true;
  }, []);

  const start = useCallback(async (name?: string) => {
    if (startedRef.current) return;
    startedRef.current = true;

    setError(null);
    const res = await fetch("/api/biographer/message", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ name: name || undefined }),
    });

    if (!res.ok) {
      const data = (await res.json().catch(() => null)) as any;
      setError(data?.error ?? "Failed to start biographer session.");
      return;
    }

    const data = (await res.json()) as {
      sessionId: string;
      reply: string;
      memoriesCaptured: number;
      memoryObject: MemoryObject;
    };

    setSessionId(data.sessionId);
    setSessionName(name || null);
    setMemoriesCaptured(data.memoriesCaptured ?? 0);
    setMemoryObject(data.memoryObject ?? {});
    setMessages([
      {
        id: newId(),
        role: "harmony",
        content: data.reply,
        createdAt: new Date().toISOString(),
      },
    ]);
  }, []);

  const send = useCallback(
    async (message: string) => {
      if (!sessionId) return;
      const trimmed = message.trim();
      if (!trimmed) return;

      setSending(true);
      setError(null);

      const userMsg: ChatMessage = {
        id: newId(),
        role: "user",
        content: trimmed,
        createdAt: new Date().toISOString(),
      };

      setMessages((prev) => [...prev, userMsg]);

      const res = await fetch("/api/biographer/message", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ sessionId, message: trimmed }),
      });

      if (!res.ok) {
        const data = (await res.json().catch(() => null)) as any;
        setError(data?.error ?? "Failed to send message.");
        setSending(false);
        return;
      }

      const data = (await res.json()) as {
        reply: string;
        memoriesCaptured: number;
        memoryObject: MemoryObject;
      };

      const harmonyMsg: ChatMessage = {
        id: newId(),
        role: "harmony",
        content: data.reply,
        createdAt: new Date().toISOString(),
      };

      setMessages((prev) => [...prev, harmonyMsg]);
      setMemoriesCaptured(data.memoriesCaptured ?? memoriesCaptured);
      setMemoryObject(data.memoryObject ?? memoryObject);
      setSending(false);
    },
    [memoryObject, memoriesCaptured, sessionId],
  );

  useEffect(() => {
    if (initialSessionId) {
      loadSession(initialSessionId);
    }
    // Don't auto-start - user needs to provide a name first
  }, [initialSessionId, loadSession]);

  const value = useMemo<SessionState>(
    () => ({
      sessionId,
      sessionName,
      messages,
      memoryObject,
      memoriesCaptured,
      sending,
      loading,
      error,
      start,
      send,
      loadSession,
    }),
    [
      error,
      loading,
      memoriesCaptured,
      memoryObject,
      messages,
      sending,
      sessionId,
      sessionName,
      start,
      send,
      loadSession,
    ],
  );

  return (
    <BiographerSessionContext.Provider value={value}>
      {children}
    </BiographerSessionContext.Provider>
  );
}

export function useBiographerSession() {
  const ctx = useContext(BiographerSessionContext);
  if (!ctx)
    throw new Error(
      "useBiographerSession must be used within BiographerSessionProvider",
    );
  return ctx;
}
