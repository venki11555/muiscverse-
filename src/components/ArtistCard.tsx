"use client";

import React from "react";
import Link from "next/link";
import { Play } from "lucide-react";
import { Artist } from "@/types/music";
import { ArtworkImage } from "./ArtworkImage";

export function ArtistCard({ artist }: { artist: Artist }) {
  return (
    <Link
      href={`/artist/${encodeURIComponent(artist.slug || String(artist.id))}`}
      className="group flex flex-col rounded-xl border border-transparent bg-[var(--bg-card)]/60 p-3 transition-all duration-200 hover:border-[var(--border-subtle)] hover:bg-[var(--bg-card-hover)]"
    >
      <div className="relative aspect-square w-full">
        <div className="h-full w-full overflow-hidden rounded-full bg-[var(--bg-card)] shadow-lg ring-1 ring-[var(--border-subtle)]">
          <ArtworkImage
            src={artist.avatar_path}
            alt={artist.name}
            className="h-full w-full transition-transform duration-300 group-hover:scale-[1.05]"
          />
        </div>
        <span className="absolute bottom-2 right-2 flex h-11 w-11 translate-y-2 items-center justify-center rounded-full bg-[#1ED760] text-black opacity-0 shadow-[0_10px_24px_rgba(0,0,0,0.65)] transition-all duration-200 group-hover:translate-y-0 group-hover:opacity-100">
          <Play className="ml-0.5 h-5 w-5 fill-current" />
        </span>
      </div>

      <p className="mt-3 truncate text-sm font-bold tracking-tight text-[var(--text-primary)]">
        {artist.name}
      </p>
      <span className="mt-0.5 text-xs text-[var(--text-secondary)]">Artist</span>
    </Link>
  );
}
