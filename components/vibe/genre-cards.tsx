"use client";

import { useState } from "react";
import Image from "next/image";
import { Check, Play } from "lucide-react";
import { cn } from "@/lib/utils";

const genres = [
  {
    id: "afrobeat",
    name: "Afrobeat",
    description: "Rhythmic, joyful, and full of life",
    image: "/images/genre-afrobeat.jpg",
    glowColor: "hsl(25, 85%, 50%)",
  },
  {
    id: "rap",
    name: "Rap",
    description: "Raw, honest, and unapologetically real",
    image: "/images/genre-rap.jpg",
    glowColor: "hsl(215, 70%, 55%)",
  },
  {
    id: "rnb",
    name: "R&B",
    description: "Smooth, soulful, and deeply felt",
    image: "/images/genre-rnb.jpg",
    glowColor: "hsl(320, 60%, 45%)",
  },
  {
    id: "soul",
    name: "Soul",
    description: "Warm, raw, and from the heart",
    image: "/images/genre-soul.jpg",
    glowColor: "hsl(40, 90%, 50%)",
  },
];

export function GenreCards({
  selected,
  onSelect,
}: {
  selected: string;
  onSelect: (id: string) => void;
}) {
  const [hoveredId, setHoveredId] = useState<string | null>(null);

  return (
    <section>
      <h2 className="text-2xl font-bold text-foreground tracking-tight mb-1 text-balance">
        Choose Your Sound
      </h2>
      <p className="text-sm text-muted-foreground mb-8">
        Pick the genre that matches the feeling you want to give
      </p>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-5">
        {genres.map((genre) => {
          const isSelected = selected === genre.id;
          const isHovered = hoveredId === genre.id;
          const isDimmed = !isSelected && hoveredId !== null && !isHovered;

          return (
            <button
              type="button"
              key={genre.id}
              onClick={() => onSelect(genre.id)}
              onMouseEnter={() => setHoveredId(genre.id)}
              onMouseLeave={() => setHoveredId(null)}
              aria-pressed={isSelected}
              className={cn(
                "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 focus-visible:ring-offset-background",
                "group relative flex flex-col overflow-hidden rounded-2xl border-2 transition-all duration-300 text-left cursor-pointer aspect-[3/4]",
                isSelected
                  ? "border-primary shadow-[0_0_30px_-5px_var(--primary)] scale-[1.02] z-10"
                  : "border-border/50 hover:border-border",
                isDimmed && "opacity-60",
              )}
              style={
                isSelected
                  ? { boxShadow: `0 0 40px -8px ${genre.glowColor}` }
                  : undefined
              }
            >
              {/* Background image */}
              <div className="absolute inset-0">
                <Image
                  src={genre.image}
                  alt={`${genre.name} genre artwork`}
                  fill
                  className={cn(
                    "object-cover transition-all duration-500",
                    isSelected
                      ? "scale-105 brightness-75"
                      : "brightness-50 group-hover:brightness-65 group-hover:scale-105",
                  )}
                  sizes="25vw"
                />
              </div>

              {/* Dark overlay gradient */}
              <div className="absolute inset-0 bg-gradient-to-t from-[hsl(0,0%,5%,0.95)] via-[hsl(0,0%,5%,0.4)] to-transparent" />

              {/* Selected indicator */}
              {isSelected && (
                <div className="absolute top-4 right-4 z-20 flex items-center justify-center size-8 rounded-full bg-primary">
                  <Check
                    className="size-4 text-primary-foreground"
                    strokeWidth={3}
                  />
                </div>
              )}

              {/* Play preview hint */}
              <div
                className={cn(
                  "absolute top-4 left-4 z-20 flex items-center gap-1.5 rounded-full bg-[hsl(0,0%,0%,0.5)] backdrop-blur-sm px-3 py-1.5 transition-opacity duration-300",
                  isHovered || isSelected ? "opacity-100" : "opacity-0",
                )}
              >
                <Play className="size-3 text-foreground" fill="currentColor" />
                <span className="text-xs font-medium text-foreground">
                  Preview
                </span>
              </div>

              {/* Content */}
              <div className="relative z-10 mt-auto p-5">
                {/* Waveform decoration */}
                <div
                  className="flex items-end gap-[3px] mb-4 h-5"
                  aria-hidden="true"
                >
                  {Array.from({ length: 12 }).map((_, i) => {
                    // Pre-calculate and round to avoid hydration mismatch
                    const height = Math.round(
                      Math.max(
                        4,
                        Math.sin(i * 0.8 + genres.indexOf(genre) * 2) * 16 + 12,
                      ),
                    );
                    return (
                      <div
                        key={i}
                        className={cn(
                          "w-[3px] rounded-full transition-all duration-500",
                          isSelected
                            ? "bg-primary"
                            : "bg-foreground/30 group-hover:bg-foreground/50",
                        )}
                        style={{
                          height: `${height}px`,
                          transitionDelay: `${i * 30}ms`,
                        }}
                      />
                    );
                  })}
                </div>

                <h3
                  className={cn(
                    "text-xl font-bold tracking-tight transition-colors",
                    isSelected ? "text-primary" : "text-foreground",
                  )}
                >
                  {genre.name}
                </h3>
                <p className="text-sm text-foreground/70 mt-1 leading-relaxed">
                  {genre.description}
                </p>
              </div>
            </button>
          );
        })}
      </div>
    </section>
  );
}
