"use client";

import React from "react";
import Link from "next/link";
import { Play } from "lucide-react";
import { Album } from "@/types/music";
import { ArtworkImage } from "./ArtworkImage";

export function AlbumCard({ album }: { album: Album }) {
  const artistName = album.artists?.[0]?.name ?? "Various Artists";

  return (
    <Link
      href={`/album/${encodeURIComponent(album.slug || String(album.id))}`}
      className="group flex flex-col rounded-xl border border-transparent bg-[var(--bg-card)]/60 p-3 transition-all duration-200 hover:border-[var(--border-subtle)] hover:bg-[var(--bg-card-hover)]"
    >
      <div className="relative aspect-square w-full overflow-hidden rounded-lg bg-[var(--bg-card)] shadow-md">
        <ArtworkImage
          src={album.artwork_path}
          alt={album.title}
          className="h-full w-full transition-transform duration-300 group-hover:scale-[1.04]"
        />
        <span className="absolute bottom-2.5 right-2.5 flex h-11 w-11 translate-y-2 items-center justify-center rounded-full bg-[#1ED760] text-black opacity-0 shadow-[0_10px_24px_rgba(0,0,0,0.65)] transition-all duration-200 group-hover:translate-y-0 group-hover:opacity-100">
          <Play className="ml-0.5 h-5 w-5 fill-current" />
        </span>
      </div>

      <h3 className="mt-3 truncate text-sm font-bold tracking-tight text-[var(--text-primary)]">
        {album.title}
      </h3>
      <p className="mt-1 truncate text-xs text-[var(--text-secondary)]">{artistName}</p>
    </Link>
  );
}
