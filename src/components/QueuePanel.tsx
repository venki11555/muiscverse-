"use client";

import React from "react";
import { AudioLines, Infinity as InfinityIcon, Play, Trash2, X } from "lucide-react";
import { usePlayer } from "@/context/PlayerContext";
import { formatDuration } from "@/lib/format";
import { ArtworkImage } from "./ArtworkImage";

export function QueuePanel() {
  const {
    queue,
    currentTrack,
    isPlaying,
    autoMix,
    isAutoMixing,
    autoMixTarget,
    toggleAutoMix,
    remixNext,
    playTrack,
    removeFromQueue,
    clearQueue,
  } = usePlayer();

  return (
    <div className="flex h-full flex-col">
      <div className="flex items-center justify-between gap-2 border-b border-[var(--border-subtle)] pb-3">
        <div className="min-w-0">
          <h3 className="text-sm font-bold text-[var(--text-primary)]">Playing Next</h3>
          <p className="text-xs text-[var(--text-secondary)]">
            {queue.length} {queue.length === 1 ? "track" : "tracks"}
            {autoMix ? " · AutoMix continuous" : ""}
          </p>
        </div>
        <div className="flex shrink-0 items-center gap-1.5">
          <button
            type="button"
            onClick={toggleAutoMix}
            title={autoMix ? "Disable AutoMix" : "Enable AutoMix"}
            className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-bold transition-colors ${
              autoMix
                ? "bg-[var(--accent-soft)] text-[var(--accent-text)] ring-1 ring-[#1ED760]/30"
                : "bg-[var(--surface-overlay)] text-[var(--text-secondary)] hover:bg-[var(--surface-overlay-hover)] hover:text-[var(--text-primary)]"
            }`}
          >
            <InfinityIcon className={`h-3 w-3 ${isAutoMixing ? "animate-pulse" : ""}`} />
            AutoMix
          </button>
          {currentTrack && (
            <button
              type="button"
              onClick={remixNext}
              title="Smoothly remix into next track"
              className="inline-flex items-center gap-1 rounded-full bg-[var(--surface-overlay)] px-2.5 py-1 text-[11px] font-semibold text-[var(--text-primary)] transition-colors hover:bg-[var(--surface-overlay-hover)]"
            >
              <AudioLines className="h-3 w-3 text-[var(--accent-text)]" />
              Remix
            </button>
          )}
          {queue.length > 1 && (
            <button
              onClick={clearQueue}
              className="inline-flex items-center gap-1 rounded-full bg-[var(--surface-overlay)] px-2 py-1 text-xs font-semibold text-[var(--text-secondary)] transition-colors hover:bg-[var(--surface-overlay-hover)] hover:text-[var(--text-primary)]"
            >
              <Trash2 className="h-3 w-3" />
              Clear
            </button>
          )}
        </div>
      </div>

      {isAutoMixing && autoMixTarget && (
        <div className="mt-2.5 flex items-center gap-2 rounded-lg border border-[#1ED760]/30 bg-[var(--accent-soft)] px-2.5 py-1.5 text-[11px] font-semibold text-[var(--accent-text)]">
          <AudioLines className="h-3.5 w-3.5 shrink-0 animate-pulse" />
          <span className="truncate">Mixing into {autoMixTarget.title}</span>
        </div>
      )}

      {queue.length === 0 ? (
        <div className="flex flex-1 items-center justify-center px-4 text-center text-xs text-[var(--text-secondary)]">
          Your playback queue is empty. Play any track or playlist to build your queue.
        </div>
      ) : (
        <div className="mt-2.5 flex-1 space-y-1 overflow-y-auto pr-1">
          {queue.map((track, idx) => {
            const isCurrent = currentTrack?.id === track.id;
            const isNextMixTarget = isAutoMixing && autoMixTarget?.id === track.id && !isCurrent;
            return (
              <div
                key={`${track.id}-${idx}`}
                className={`group flex items-center gap-2.5 rounded-lg p-2 transition-colors ${
                  isCurrent
                    ? "bg-[var(--accent-soft)] ring-1 ring-[#1ED760]/30"
                    : isNextMixTarget
                      ? "bg-[var(--accent-soft)] ring-1 ring-[#1ED760]/35"
                      : "hover:bg-[var(--surface-overlay)]"
                }`}
              >
                <button
                  onClick={() => playTrack(track)}
                  className="relative h-10 w-10 shrink-0 overflow-hidden rounded-md bg-[var(--bg-card)]"
                  aria-label={`Play ${track.title}`}
                >
                  <ArtworkImage
                    src={track.artwork_path ?? track.album?.artwork_path}
                    alt={track.title}
                    className="h-full w-full"
                  />
                  <span className="absolute inset-0 flex items-center justify-center bg-black/55 opacity-0 transition-opacity group-hover:opacity-100">
                    <Play className="h-4 w-4 fill-white text-white" />
                  </span>
                </button>

                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-1.5">
                    {isCurrent && (
                      <AudioLines
                        className={`h-3.5 w-3.5 shrink-0 text-[var(--accent-text)] ${
                          isPlaying ? "animate-pulse" : ""
                        }`}
                      />
                    )}
                    <p
                      className={`truncate text-xs font-semibold ${
                        isCurrent || isNextMixTarget
                          ? "text-[var(--accent-text)]"
                          : "text-[var(--text-primary)]"
                      }`}
                    >
                      {track.title}
                    </p>
                    {isNextMixTarget && (
                      <span className="shrink-0 rounded-full bg-[var(--accent-soft)] px-1.5 py-0.5 text-[9px] font-bold uppercase tracking-wider text-[var(--accent-text)]">
                        Mixing
                      </span>
                    )}
                  </div>
                  <p className="truncate text-[11px] text-[var(--text-secondary)]">
                    {track.primary_artist?.name ?? "Independent Artist"}
                  </p>
                </div>

                <span className="text-[11px] tabular-nums text-[var(--text-secondary)]">
                  {formatDuration(track.duration_seconds)}
                </span>

                {!isCurrent && (
                  <button
                    onClick={() => removeFromQueue(idx)}
                    aria-label={`Remove ${track.title} from queue`}
                    className="rounded-full p-1 text-[var(--text-secondary)] opacity-0 transition-opacity hover:bg-[var(--surface-overlay)] hover:text-[var(--text-primary)] group-hover:opacity-100"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
