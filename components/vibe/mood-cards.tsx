"use client";

import { Check, Clock, Zap, Heart } from "lucide-react";
import { cn } from "@/lib/utils";

const moods = [
  {
    id: "nostalgic",
    name: "Nostalgic",
    phrase: "For the moments you never want to forget",
    icon: Clock,
    gradient:
      "from-[hsl(30,50%,25%)] via-[hsl(35,40%,18%)] to-[hsl(25,30%,12%)]",
    selectedBorder: "border-[hsl(35,60%,50%)]",
    selectedGlow: "0 0 30px -5px hsl(35, 60%, 50%)",
    accentText: "text-[hsl(35,70%,65%)]",
    iconBg: "bg-[hsl(35,50%,50%,0.15)]",
  },
  {
    id: "hype",
    name: "Hype",
    phrase: "Turn it up and let the energy take over",
    icon: Zap,
    gradient:
      "from-[hsl(0,0%,18%)] via-[hsl(220,30%,16%)] to-[hsl(180,20%,10%)]",
    selectedBorder: "border-[hsl(180,70%,50%)]",
    selectedGlow: "0 0 30px -5px hsl(180, 70%, 50%)",
    accentText: "text-[hsl(180,70%,60%)]",
    iconBg: "bg-[hsl(180,60%,50%,0.15)]",
  },
  {
    id: "romantic",
    name: "Romantic",
    phrase: "Soft light, slow dance, all yours",
    icon: Heart,
    gradient:
      "from-[hsl(340,40%,22%)] via-[hsl(335,30%,16%)] to-[hsl(330,20%,11%)]",
    selectedBorder: "border-[hsl(340,60%,55%)]",
    selectedGlow: "0 0 30px -5px hsl(340, 60%, 55%)",
    accentText: "text-[hsl(340,70%,70%)]",
    iconBg: "bg-[hsl(340,60%,55%,0.15)]",
  },
];

export function MoodCards({
  selected,
  onSelect,
}: {
  selected: string;
  onSelect: (id: string) => void;
}) {
  return (
    <section>
      <h2 className="text-2xl font-bold text-foreground tracking-tight mb-1 text-balance">
        Set the Mood
      </h2>
      <p className="text-sm text-muted-foreground mb-8">
        How should this song make them feel?
      </p>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-5">
        {moods.map((mood) => {
          const isSelected = selected === mood.id;

          return (
            <button
              type="button"
              key={mood.id}
              onClick={() => onSelect(mood.id)}
              aria-pressed={isSelected}
              className={cn(
                "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 focus-visible:ring-offset-background",
                "group relative flex items-center gap-5 overflow-hidden rounded-2xl border-2 p-6 transition-all duration-300 text-left cursor-pointer",
                isSelected
                  ? `${mood.selectedBorder} scale-[1.01]`
                  : "border-border/40 hover:border-border",
              )}
              style={isSelected ? { boxShadow: mood.selectedGlow } : undefined}
            >
              {/* Background gradient */}
              <div
                className={cn(
                  "absolute inset-0 bg-gradient-to-br transition-opacity duration-300",
                  mood.gradient,
                  isSelected
                    ? "opacity-100"
                    : "opacity-60 group-hover:opacity-80",
                )}
              />

              {/* Soft bloom effect for selected */}
              {isSelected && (
                <div
                  className="absolute inset-0 opacity-20 pointer-events-none"
                  style={{
                    background: `radial-gradient(ellipse at 20% 50%, ${mood.selectedGlow.replace("0 0 30px -5px ", "")}, transparent 70%)`,
                  }}
                  aria-hidden="true"
                />
              )}

              {/* Icon */}
              <div
                className={cn(
                  "relative z-10 flex items-center justify-center size-14 rounded-xl shrink-0 transition-all duration-300",
                  mood.iconBg,
                  isSelected && "scale-110",
                )}
              >
                <mood.icon
                  className={cn(
                    "size-6 transition-colors",
                    isSelected
                      ? mood.accentText
                      : "text-foreground/60 group-hover:text-foreground/80",
                  )}
                />
              </div>

              {/* Content */}
              <div className="relative z-10 flex-1 min-w-0">
                <div className="flex items-center gap-3">
                  <h3
                    className={cn(
                      "text-lg font-bold tracking-tight transition-colors",
                      isSelected ? mood.accentText : "text-foreground",
                    )}
                  >
                    {mood.name}
                  </h3>
                  {isSelected && (
                    <div
                      className={cn(
                        "flex items-center justify-center size-5 rounded-full",
                        mood.iconBg,
                      )}
                    >
                      <Check
                        className={cn("size-3", mood.accentText)}
                        strokeWidth={3}
                      />
                    </div>
                  )}
                </div>
                <p className="text-sm text-foreground/50 mt-1 leading-relaxed">
                  {mood.phrase}
                </p>
              </div>
            </button>
          );
        })}
      </div>
    </section>
  );
}
