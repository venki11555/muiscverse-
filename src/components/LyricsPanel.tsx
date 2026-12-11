"use client";

import React from "react";
import { useQuery } from "@tanstack/react-query";
import { Disc3, Loader2, Mic2 } from "lucide-react";
import { usePlayer } from "@/context/PlayerContext";
import { musicApi } from "@/lib/api";
import { ArtworkImage } from "./ArtworkImage";

export function LyricsPanel() {
  const { currentTrack, currentTime, seek } = usePlayer();
  const embeddedLyrics = currentTrack?.lyrics?.[0]?.synced_lines ?? [];

  const lyricsQ = useQuery({
    queryKey: ["lyrics", currentTrack?.youtubeVideoId],
    queryFn: () => musicApi.getLyrics(currentTrack!.youtubeVideoId!),
    enabled: Boolean(currentTrack?.youtubeVideoId && embeddedLyrics.length === 0),
    staleTime: 1000 * 60 * 15,
  });

  if (!currentTrack) {
    return (
      <div className="flex h-full flex-col items-center justify-center px-4 text-center">
        <Mic2 className="h-8 w-8 text-[var(--text-muted)]" />
        <p className="mt-3 text-xs font-medium text-[var(--text-secondary)]">
          Play a track to view time-synced lyrics.
        </p>
      </div>
    );
  }

  const lyrics = embeddedLyrics.length > 0 ? embeddedLyrics : (lyricsQ.data?.lines ?? []);
  const plainText = lyricsQ.data?.plainText;
  const activeIndex = lyrics.reduce((acc, line, idx) => {
    return currentTime >= line.time ? idx : acc;
  }, 0);

  return (
    <div className="flex h-full flex-col">
      <div className="border-b border-[var(--border-subtle)] pb-3">
        <h3 className="text-sm font-bold text-[var(--text-primary)]">Lyrics</h3>
        <p className="truncate text-xs text-[var(--text-secondary)]">
          {currentTrack.title} · {currentTrack.primary_artist?.name ?? "MusicVerse"}
        </p>
      </div>

      {lyricsQ.isLoading ? (
        <div className="flex flex-1 flex-col items-center justify-center gap-2 text-center">
          <Loader2 className="h-6 w-6 animate-spin text-[var(--accent-text)]" />
          <p className="text-xs text-[var(--text-secondary)]">Loading lyrics...</p>
        </div>
      ) : lyrics.length > 0 ? (
        <div className="mt-3 flex-1 space-y-3 overflow-y-auto pr-1">
          {lyrics.map((line, idx) => {
            const isActive = idx === activeIndex;
            return (
              <button
                key={idx}
                type="button"
                onClick={() => seek(line.time)}
                className={`block w-full text-left leading-snug transition-all duration-200 ${
                  isActive
                    ? "text-base font-bold text-[var(--accent-text)]"
                    : "text-sm font-medium text-[var(--text-secondary)]/80 hover:text-[var(--text-primary)]"
                }`}
              >
                {line.text}
              </button>
            );
          })}
        </div>
      ) : plainText ? (
        <div className="mt-3 flex-1 overflow-y-auto whitespace-pre-line pr-1 text-sm leading-relaxed text-[var(--text-secondary)]">
          {plainText}
        </div>
      ) : (
        <div className="flex flex-1 flex-col items-center justify-center px-4 text-center">
          <div className="relative h-14 w-14 overflow-hidden rounded-xl shadow-lg ring-1 ring-[var(--border-subtle)]">
            <ArtworkImage
              src={currentTrack.artwork_path ?? currentTrack.album?.artwork_path}
              alt={currentTrack.title}
              className="h-full w-full"
            />
          </div>
          <p className="mt-4 text-sm font-bold text-[var(--text-primary)]">Enjoy the vibe</p>
          <p className="mt-1 max-w-[220px] text-xs leading-relaxed text-[var(--text-secondary)]">
            Lyrics aren&apos;t published on this track yet.
          </p>
          {currentTrack.album?.title && (
            <span className="mt-4 inline-flex items-center gap-1.5 rounded-full border border-[var(--border-subtle)] bg-[var(--surface-overlay)] px-3 py-1 text-[11px] font-medium text-[var(--text-secondary)]">
              <Disc3 className="h-3 w-3 text-[var(--accent-text)]" />
              {currentTrack.album.title}
            </span>
          )}
        </div>
      )}
    </div>
  );
}
