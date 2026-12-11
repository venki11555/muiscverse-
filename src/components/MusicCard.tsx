"use client";

import React from "react";
import Link from "next/link";
import { Pause, Play } from "lucide-react";
import { Track } from "@/types/music";
import { usePlayer } from "@/context/PlayerContext";
import { ArtworkImage } from "./ArtworkImage";

interface MusicCardProps {
  track: Track;
  queue?: Track[];
}

export function MusicCard({ track, queue }: MusicCardProps) {
  const { currentTrack, isPlaying, playTrack, togglePlay } = usePlayer();
  const isCurrent = currentTrack?.id === track.id;

  const handlePlay = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (isCurrent) {
      togglePlay();
    } else {
      playTrack(track, queue);
    }
  };

  return (
    <div
      onClick={handlePlay}
      role="button"
      tabIndex={0}
      onKeyDown={(e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          if (isCurrent) togglePlay();
          else playTrack(track, queue);
        }
      }}
      className={`group relative flex cursor-pointer flex-col rounded-xl border p-3 transition-all duration-200 ${
        isCurrent
          ? "border-[#1ED760]/40 bg-[var(--accent-soft)]"
          : "border-transparent bg-[var(--bg-card)]/60 hover:border-[var(--border-subtle)] hover:bg-[var(--bg-card-hover)]"
      }`}
    >
      <div className="relative aspect-square w-full overflow-hidden rounded-lg bg-[var(--bg-card)] shadow-lg">
        <ArtworkImage
          src={track.artwork_path ?? track.album?.artwork_path}
          alt={track.title}
          className="h-full w-full transition-transform duration-300 group-hover:scale-[1.04]"
        />
        <button
          onClick={handlePlay}
          aria-label={isCurrent && isPlaying ? `Pause ${track.title}` : `Play ${track.title}`}
          className={`absolute bottom-2.5 right-2.5 flex h-10 w-10 items-center justify-center rounded-full bg-[#1ED760] text-black shadow-[0_10px_24px_rgba(0,0,0,0.65)] transition-all duration-200 hover:scale-105 hover:bg-[#2CEB6E] sm:h-11 sm:w-11 ${
            isCurrent && isPlaying
              ? "translate-y-0 opacity-100"
              : "opacity-95 md:translate-y-2 md:opacity-0 md:group-hover:translate-y-0 md:group-hover:opacity-100"
          }`}
        >
          {isCurrent && isPlaying ? (
            <Pause className="h-4 w-4 fill-current sm:h-5 sm:w-5" />
          ) : (
            <Play className="ml-0.5 h-4 w-4 fill-current sm:h-5 sm:w-5" />
          )}
        </button>
      </div>

      <div className="mt-3 min-w-0">
        <p
          className={`truncate text-sm font-bold tracking-tight ${
            isCurrent ? "text-[var(--accent-text)]" : "text-[var(--text-primary)]"
          }`}
        >
          {track.title}
        </p>
        {track.primary_artist && (
          <Link
            href={`/artist/${encodeURIComponent(track.primary_artist.slug || String(track.primary_artist.id))}`}
            onClick={(e) => e.stopPropagation()}
            className="mt-1 block truncate text-xs text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:underline"
          >
            {track.primary_artist.name}
          </Link>
        )}
      </div>
    </div>
  );
}
