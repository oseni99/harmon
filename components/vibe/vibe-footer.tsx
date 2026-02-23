import { ArrowRight, User, Calendar, Brain } from "lucide-react";
import { Button } from "@/components/ui/button";

export function VibeFooter({
  canGenerate,
  recipientName,
  occasionLabel,
  memoriesCaptured,
  onGenerate,
  generating,
}: {
  canGenerate: boolean;
  recipientName: string;
  occasionLabel: string;
  memoriesCaptured: number;
  onGenerate: () => void;
  generating: boolean;
}) {
  return (
    <footer className="border-t border-border bg-card/60 backdrop-blur-sm">
      <div className="max-w-6xl mx-auto px-4 sm:px-8 py-4 sm:py-6 flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-4 sm:gap-6">
        {/* Context strip - hidden on mobile, visible on sm+ */}
        <div className="hidden sm:flex items-center gap-5 text-sm text-muted-foreground">
          <div className="flex items-center gap-2">
            <User className="size-3.5" />
            <span>
              Creating for{" "}
              <span className="text-foreground font-medium">
                {recipientName || "—"}
              </span>
            </span>
          </div>
          <div className="h-4 w-px bg-border" aria-hidden="true" />
          <div className="flex items-center gap-2">
            <Calendar className="size-3.5" />
            <span className="text-foreground font-medium">
              {occasionLabel || "—"}
            </span>
          </div>
          <div className="h-4 w-px bg-border" aria-hidden="true" />
          <div className="flex items-center gap-2">
            <Brain className="size-3.5" />
            <span>
              <span className="text-foreground font-medium">
                {memoriesCaptured}
              </span>{" "}
              memories captured
            </span>
          </div>
        </div>

        {/* CTA */}
        <div className="flex flex-col items-stretch sm:items-end gap-1.5 shrink-0">
          <Button
            type="button"
            size="lg"
            disabled={!canGenerate || generating}
            className="w-full sm:w-auto bg-primary text-primary-foreground hover:bg-primary/90 text-base font-semibold px-8 h-12 rounded-xl gap-2 disabled:opacity-40"
            onClick={onGenerate}
            aria-busy={generating}
          >
            {generating ? "Generating..." : "Generate My Song"}
            <ArrowRight className="size-4" />
          </Button>
          <p className="text-xs text-muted-foreground/60 text-center sm:text-right">
            {"We'll create 3 versions for you to choose from"}
          </p>
        </div>
      </div>
    </footer>
  );
}
