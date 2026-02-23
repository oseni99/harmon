"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { toast } from "sonner";
import Link from "next/link";

type SongOption = {
  id: string;
  slug: string;
  title: string | null;
};

function bestMimeType() {
  const candidates = [
    "audio/webm;codecs=opus",
    "audio/webm",
    "audio/ogg;codecs=opus",
    "audio/ogg",
  ];
  for (const c of candidates) {
    if (typeof MediaRecorder !== "undefined" && MediaRecorder.isTypeSupported(c)) {
      return c;
    }
  }
  return "";
}

export function DedicationRecorder({
  songs,
}: {
  songs: SongOption[];
}) {
  const [songId, setSongId] = useState<string>(songs[0]?.id ?? "");
  const [recording, setRecording] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [blob, setBlob] = useState<Blob | null>(null);
  const [file, setFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);

  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const chunksRef = useRef<BlobPart[]>([]);

  const selectedSong = useMemo(
    () => songs.find((s) => s.id === songId) ?? null,
    [songs, songId],
  );

  useEffect(() => {
    const b = file ?? blob;
    if (!b) {
      setPreviewUrl(null);
      return;
    }

    const url = URL.createObjectURL(b);
    setPreviewUrl(url);
    return () => URL.revokeObjectURL(url);
  }, [blob, file]);

  useEffect(() => {
    return () => {
      const rec = mediaRecorderRef.current;
      if (rec && rec.state !== "inactive") rec.stop();

      const stream = streamRef.current;
      if (stream) {
        for (const t of stream.getTracks()) t.stop();
      }
    };
  }, []);

  async function stopRecording() {
    const rec = mediaRecorderRef.current;
    if (rec && rec.state !== "inactive") {
      rec.stop();
    }

    const stream = streamRef.current;
    if (stream) {
      for (const t of stream.getTracks()) t.stop();
      streamRef.current = null;
    }

    mediaRecorderRef.current = null;
    setRecording(false);
  }

  async function startRecording() {
    setFile(null);
    setBlob(null);
    chunksRef.current = [];

    const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
    streamRef.current = stream;

    const mimeType = bestMimeType();
    const rec = new MediaRecorder(stream, mimeType ? { mimeType } : undefined);
    mediaRecorderRef.current = rec;

    rec.ondataavailable = (e) => {
      if (e.data && e.data.size > 0) chunksRef.current.push(e.data);
    };

    rec.onstop = () => {
      const out = new Blob(chunksRef.current, { type: rec.mimeType || "audio/webm" });
      setBlob(out);
      chunksRef.current = [];
    };

    rec.start();
    setRecording(true);
  }

  async function uploadDedication() {
    if (!songId) {
      toast.error("Pick a song first.");
      return;
    }

    const b = file ?? blob;
    if (!b) {
      toast.error("Record or upload an audio file first.");
      return;
    }

    setUploading(true);
    try {
      const fd = new FormData();
      const f =
        b instanceof File
          ? b
          : new File([b], `dedication-${Date.now()}.webm`, { type: b.type || "audio/webm" });
      fd.append("file", f);

      const res = await fetch(`/api/songs/${songId}/dedication`, {
        method: "POST",
        body: fd,
      });

      const json = (await res.json().catch(() => null)) as any;
      if (!res.ok) {
        throw new Error(json?.error ?? `Upload failed (${res.status})`);
      }

      toast.success("Dedication uploaded!");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Upload failed.");
    } finally {
      setUploading(false);
    }
  }

  return (
    <div className="space-y-6">
      <div className="space-y-2">
        <label className="text-sm font-medium text-foreground">Song</label>
        <select
          className="w-full h-10 rounded-md border border-border bg-background px-3 text-sm"
          value={songId}
          onChange={(e) => setSongId(e.target.value)}
        >
          {songs.map((s) => (
            <option key={s.id} value={s.id}>
              {s.title ?? "Untitled"} ({s.slug})
            </option>
          ))}
        </select>
        {selectedSong ? (
          <p className="text-xs text-muted-foreground">
            Gift page:{" "}
            <Link href={`/s/${selectedSong.slug}`} className="underline">
              /s/{selectedSong.slug}
            </Link>
          </p>
        ) : null}
      </div>

      <div className="rounded-xl border border-border bg-card p-5 space-y-4">
        <div className="flex items-center justify-between gap-4">
          <div>
            <p className="text-sm font-semibold text-card-foreground">
              Record dedication
            </p>
            <p className="text-xs text-muted-foreground">
              Record a short voice message to attach to your gift.
            </p>
          </div>
          <div className="flex items-center gap-2">
            {!recording ? (
              <Button
                type="button"
                className="bg-primary text-primary-foreground hover:bg-primary/90"
                onClick={async () => {
                  try {
                    await startRecording();
                  } catch {
                    toast.error("Microphone permission denied.");
                  }
                }}
              >
                Start
              </Button>
            ) : (
              <Button type="button" variant="destructive" onClick={stopRecording}>
                Stop
              </Button>
            )}
          </div>
        </div>

        <div className="space-y-2">
          <p className="text-xs text-muted-foreground">Or upload an audio file</p>
          <Input
            type="file"
            accept="audio/*"
            onChange={(e) => {
              const f = e.target.files?.[0] ?? null;
              setFile(f);
              setBlob(null);
            }}
          />
        </div>

        {previewUrl ? (
          <div className="space-y-2">
            <p className="text-xs text-muted-foreground">Preview</p>
            <audio controls src={previewUrl} className="w-full" />
          </div>
        ) : null}

        <div className="flex items-center justify-end gap-2">
          <Button
            type="button"
            variant="outline"
            className="border-border text-muted-foreground hover:text-foreground hover:bg-secondary"
            disabled={uploading}
            onClick={() => {
              setBlob(null);
              setFile(null);
            }}
          >
            Clear
          </Button>
          <Button
            type="button"
            className="bg-primary text-primary-foreground hover:bg-primary/90"
            disabled={uploading}
            onClick={uploadDedication}
          >
            {uploading ? "Uploading…" : "Upload dedication"}
          </Button>
        </div>
      </div>
    </div>
  );
}
