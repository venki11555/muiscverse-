"use client";

import React from "react";
import Link from "next/link";
import { Play } from "lucide-react";
import { Playlist } from "@/types/music";
import { ArtworkImage } from "./ArtworkImage";

export function PlaylistCard({ playlist }: { playlist: Playlist }) {
  return (
    <Link
      href={`/playlist/${encodeURIComponent(playlist.slug || String(playlist.id))}`}
      className="group flex flex-col rounded-xl border border-transparent bg-[var(--bg-card)]/60 p-3 transition-all duration-200 hover:border-[var(--border-subtle)] hover:bg-[var(--bg-card-hover)]"
    >
      <div className="relative aspect-square w-full overflow-hidden rounded-lg bg-[var(--bg-card)] shadow-md">
        <ArtworkImage
          src={playlist.artwork_path}
          alt={playlist.title}
          className="h-full w-full transition-transform duration-300 group-hover:scale-[1.04]"
        />
        <span className="absolute bottom-2.5 right-2.5 flex h-11 w-11 translate-y-2 items-center justify-center rounded-full bg-[#1ED760] text-black opacity-0 shadow-[0_10px_24px_rgba(0,0,0,0.65)] transition-all duration-200 group-hover:translate-y-0 group-hover:opacity-100">
          <Play className="ml-0.5 h-5 w-5 fill-current" />
        </span>
      </div>

      <h3 className="mt-3 truncate text-sm font-bold tracking-tight text-[var(--text-primary)]">
        {playlist.title}
      </h3>
      <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-[var(--text-secondary)]">
        {playlist.description || (playlist.is_editorial ? "Curated Mix" : "Personal Playlist")}
      </p>
    </Link>
  );
}
