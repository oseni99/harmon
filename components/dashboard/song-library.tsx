"use client";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Play, MoreHorizontal, ExternalLink } from "lucide-react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import Link from "next/link";
import { Skeleton } from "@/components/ui/skeleton";

type SongStatus = "drafting" | "mastering" | "delivered";

export type DashboardSong = {
  id: string;
  title: string | null;
  slug: string;
  recipientName: string | null;
  occasionLabel: string | null;
  genre: string;
  status: SongStatus;
  coverHue: number;
  duration?: string | null;
};

function getStatusConfig(status: SongStatus) {
  switch (status) {
    case "drafting":
      return {
        label: "Drafting",
        className:
          "bg-[hsl(220,10%,22%)] text-[hsl(220,10%,55%)] border-[hsl(220,10%,30%)]",
      };
    case "mastering":
      return {
        label: "Mastering",
        className:
          "bg-[hsl(40,90%,50%,0.15)] text-[hsl(40,90%,60%)] border-[hsl(40,90%,50%,0.3)]",
      };
    case "delivered":
      return {
        label: "Delivered",
        className:
          "bg-[hsl(145,80%,38%,0.2)] text-[hsl(145,80%,55%)] border-[hsl(145,80%,38%,0.35)]",
      };
  }
}

function SongCover({ hue, title }: { hue: number; title: string }) {
  return (
    <div
      className="size-12 rounded-lg shrink-0 flex items-center justify-center text-lg font-bold"
      style={{
        background: `linear-gradient(135deg, hsl(${hue}, 60%, 25%), hsl(${hue + 30}, 50%, 15%))`,
        color: `hsl(${hue}, 70%, 75%)`,
      }}
    >
      {title.charAt(0)}
    </div>
  );
}

function SongSkeleton() {
  return (
    <div className="flex items-center gap-3 p-3">
      <Skeleton className="size-12 rounded-lg shrink-0" />
      <div className="flex-1 min-w-0 space-y-2">
        <div className="flex items-center gap-2">
          <Skeleton className="h-4 w-32" />
          <Skeleton className="h-5 w-16 rounded-full" />
        </div>
        <Skeleton className="h-3 w-48" />
      </div>
    </div>
  );
}

export function SongLibrary({
  songs,
  loading,
}: {
  songs: DashboardSong[];
  loading?: boolean;
}) {
  return (
    <Card className="bg-card border-border">
      <CardHeader className="flex flex-row items-center justify-between pb-4">
        <CardTitle className="text-base font-semibold text-card-foreground">
          Song Library
        </CardTitle>
        <Button
          variant="ghost"
          size="sm"
          className="text-muted-foreground hover:text-foreground"
          asChild
        >
          <Link href="/dashboard/songs">View All</Link>
        </Button>
      </CardHeader>
      <CardContent className="space-y-1 px-4 pb-4">
        {loading && (
          <>
            <SongSkeleton />
            <SongSkeleton />
            <SongSkeleton />
          </>
        )}
        {!loading && songs.length === 0 && (
          <p className="text-sm text-muted-foreground text-center py-6">
            No songs yet
          </p>
        )}
        {!loading &&
          songs.map((song) => {
            const statusConfig = getStatusConfig(song.status);
            return (
              <div
                key={song.id}
                className="flex items-center gap-3 p-3 rounded-lg hover:bg-secondary/50 transition-colors group"
              >
                <SongCover
                  hue={song.coverHue}
                  title={song.title ?? "Untitled"}
                />
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2">
                    <p className="text-sm font-medium text-card-foreground truncate">
                      {song.title ?? "Untitled"}
                    </p>
                    <Badge className={statusConfig.className}>
                      {statusConfig.label}
                    </Badge>
                  </div>
                  <p className="text-xs text-muted-foreground">
                    For {song.recipientName ?? "—"} &middot;{" "}
                    {song.occasionLabel ?? "—"} &middot; {song.genre}
                  </p>
                </div>
                {song.duration ? (
                  <span className="text-xs text-muted-foreground font-mono hidden sm:block">
                    {song.duration}
                  </span>
                ) : null}
                <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                  <Button
                    variant="ghost"
                    size="icon"
                    className="size-8 text-muted-foreground hover:text-foreground"
                  >
                    <Play className="size-3.5" />
                    <span className="sr-only">Play {song.title}</span>
                  </Button>
                  <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                      <Button
                        variant="ghost"
                        size="icon"
                        className="size-8 text-muted-foreground hover:text-foreground"
                      >
                        <MoreHorizontal className="size-3.5" />
                        <span className="sr-only">
                          More options for {song.title}
                        </span>
                      </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent
                      align="end"
                      className="bg-popover border-border"
                    >
                      <DropdownMenuItem
                        asChild
                        className="text-popover-foreground cursor-pointer"
                      >
                        <Link href={`/create/studio?songId=${song.id}`}>
                          Open in Studio
                        </Link>
                      </DropdownMenuItem>
                      <DropdownMenuItem
                        asChild
                        className="text-popover-foreground cursor-pointer"
                      >
                        <Link href={`/s/${song.slug}`}>
                          <ExternalLink className="size-3.5 mr-2" />
                          View Gift Page
                        </Link>
                      </DropdownMenuItem>
                      <DropdownMenuItem
                        asChild
                        className="text-popover-foreground cursor-pointer"
                      >
                        <Link href={`/api/songs/${song.id}/qr`}>
                          Download QR Code
                        </Link>
                      </DropdownMenuItem>
                    </DropdownMenuContent>
                  </DropdownMenu>
                </div>
              </div>
            );
          })}
      </CardContent>
    </Card>
  );
}
