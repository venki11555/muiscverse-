"use client";

import React from "react";
import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import {
  AudioLines,
  Disc3,
  Flame,
  Globe2,
  Headphones,
  Heart,
  Mic2,
  Moon,
  Music2,
  Radio,
} from "lucide-react";
import { musicApi } from "@/lib/api";

const GENRE_ICONS: Record<string, React.ElementType> = {
  pop: Music2,
  "hip-hop": Mic2,
  rock: Flame,
  classical: Disc3,
  electronic: Radio,
  jazz: AudioLines,
  acoustic: Headphones,
  "rnb-soul": Heart,
  ambient: Moon,
  world: Globe2,
};

export function GenreSection() {
  const { data, isLoading, isError } = useQuery({
    queryKey: ["genres"],
    queryFn: () => musicApi.getGenres(),
  });

  const genres = data?.data ?? [];

  if (isLoading) {
    return (
      <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4 xl:grid-cols-5">
        {Array.from({ length: 5 }).map((_, i) => (
          <div key={i} className="h-32 animate-pulse rounded-lg bg-[var(--bg-card)]" />
        ))}
      </div>
    );
  }

  if (isError || genres.length === 0) {
    return (
      <div className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-card)] p-6 text-sm text-[var(--text-secondary)]">
        No genres available.
      </div>
    );
  }

  return (
    <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4 xl:grid-cols-5">
      {genres.map((genre) => {
        const GenreIcon = GENRE_ICONS[genre.slug] || Disc3;
        return (
          <Link key={genre.id} href={`/genre/${genre.slug}`}>
            <div
              style={{ backgroundColor: genre.accent_color }}
              className="group relative flex h-32 flex-col justify-between overflow-hidden rounded-xl p-4 shadow-md transition-transform hover:scale-[1.02]"
            >
              <span className="relative z-10 text-lg font-extrabold tracking-tight text-white drop-shadow">
                {genre.name}
              </span>
              <span className="relative z-10 line-clamp-1 max-w-[75%] text-[11px] font-medium text-white/85">
                {genre.tagline ?? "Browse genre"}
              </span>
              <div className="absolute -bottom-2 -right-3 flex h-16 w-16 rotate-[22deg] items-center justify-center rounded-xl bg-black/25 shadow-xl transition-transform group-hover:rotate-[12deg]">
                <GenreIcon className="h-8 w-8 text-white/85" />
              </div>
            </div>
          </Link>
        );
      })}
    </div>
  );
}
