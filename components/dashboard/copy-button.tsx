"use client";

import { Button } from "@/components/ui/button";
import { Copy } from "lucide-react";
import { toast } from "sonner";

async function copyText(text: string) {
  if (navigator.clipboard?.writeText) {
    await navigator.clipboard.writeText(text);
    return;
  }

  const el = document.createElement("textarea");
  el.value = text;
  el.style.position = "fixed";
  el.style.left = "-9999px";
  document.body.appendChild(el);
  el.focus();
  el.select();
  document.execCommand("copy");
  document.body.removeChild(el);
}

export function CopyButton({
  text,
  label = "Copy link",
}: {
  text: string;
  label?: string;
}) {
  return (
    <Button
      type="button"
      variant="outline"
      size="sm"
      className="h-7 text-xs border-border text-muted-foreground hover:text-foreground hover:bg-secondary"
      onClick={async () => {
        try {
          await copyText(text);
          toast.success("Copied!");
        } catch {
          toast.error("Failed to copy.");
        }
      }}
    >
      <Copy className="size-3.5 mr-1.5" />
      {label}
    </Button>
  );
}

