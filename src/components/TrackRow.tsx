"use client";

import React from "react";
import Link from "next/link";
import { ExternalLink, Heart, ListPlus, Pause, Play, PlusCircle, Trash2 } from "lucide-react";
import { Track } from "@/types/music";
import { usePlayer } from "@/context/PlayerContext";
import { formatDuration } from "@/lib/format";
import { ArtworkImage } from "./ArtworkImage";

interface TrackRowProps {
  track: Track;
  index?: number;
  queue?: Track[];
  showAlbum?: boolean;
  onRemoveFromPlaylist?: () => void;
}

export function TrackRow({
  track,
  index,
  queue,
  showAlbum = true,
  onRemoveFromPlaylist,
}: TrackRowProps) {
  const {
    currentTrack,
    isPlaying,
    playTrack,
    togglePlay,
    likedTrackIds,
    toggleLikeTrack,
    addToQueue,
    openAddToPlaylist,
  } = usePlayer();

  const isCurrent = currentTrack?.id === track.id;
  const isLiked = likedTrackIds.includes(track.id);

  const handlePlay = () => {
    if (isCurrent) {
      togglePlay();
    } else {
      playTrack(track, queue);
    }
  };

  return (
    <div
      onDoubleClick={handlePlay}
      className={`group flex items-center gap-2 rounded-lg px-2 py-2 transition-colors sm:gap-3 sm:px-3 ${
        isCurrent ? "bg-[var(--accent-soft)]" : "hover:bg-[var(--surface-overlay)]"
      }`}
    >
      <div className="flex w-7 shrink-0 items-center justify-center">
        <button
          onClick={handlePlay}
          aria-label={isCurrent && isPlaying ? `Pause ${track.title}` : `Play ${track.title}`}
          className="flex h-7 w-7 items-center justify-center text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
        >
          {isCurrent && isPlaying ? (
            <>
              <span aria-hidden="true" className="inline-flex h-3.5 items-end gap-[2px] group-hover:hidden">
                <span className="h-2.5 w-[2.5px] animate-pulse rounded-full bg-[#1ED760]" />
                <span className="h-3.5 w-[2.5px] animate-pulse rounded-full bg-[#1ED760]" />
                <span className="h-2 w-[2.5px] animate-pulse rounded-full bg-[#1ED760]" />
              </span>
              <Pause className="hidden h-4 w-4 fill-[#1ED760] text-[#1ED760] group-hover:block" />
            </>
          ) : (
            <>
              <span
                className={`text-xs font-medium group-hover:hidden ${
                  isCurrent ? "text-[var(--accent-text)]" : "text-[var(--text-secondary)]"
                }`}
              >
                {typeof index === "number" ? index + 1 : "•"}
              </span>
              <Play className="hidden h-4 w-4 fill-current group-hover:block" />
            </>
          )}
        </button>
      </div>

      <div className="flex min-w-0 flex-1 items-center gap-3">
        <div
          onClick={handlePlay}
          className="relative h-10 w-10 shrink-0 cursor-pointer overflow-hidden rounded-lg ring-1 ring-[var(--border-subtle)]"
        >
          <ArtworkImage
            src={track.artwork_path ?? track.album?.artwork_path}
            alt={track.title}
            className="h-full w-full"
          />
        </div>
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2">
            <button
              onClick={handlePlay}
              className={`truncate text-left text-[13px] font-semibold hover:underline ${
                isCurrent ? "text-[var(--accent-text)]" : "text-[var(--text-primary)]"
              }`}
            >
              {track.title}
            </button>
            {track.is_explicit && (
              <span className="rounded border border-[var(--border-subtle)] bg-[var(--surface-overlay)] px-1 py-0.5 text-[9px] font-bold uppercase leading-none text-[var(--text-secondary)]">
                E
              </span>
            )}
          </div>
          {track.primary_artist && (
            <Link
              href={`/artist/${encodeURIComponent(track.primary_artist.slug || String(track.primary_artist.id))}`}
              className="block truncate text-xs text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:underline"
            >
              {track.primary_artist.name}
            </Link>
          )}
          {track.source && track.source !== "YouTube Music" && (
            <span className="block truncate text-[10px] text-[var(--text-secondary)]">
              {track.source}
              {track.license && (
                <>
                  {" · "}
                  <a href={track.license} target="_blank" rel="noreferrer" className="underline hover:text-[var(--text-primary)]">
                    license
                  </a>
                </>
              )}
            </span>
          )}
        </div>
      </div>

      {showAlbum && track.album && (
        <div className="hidden w-1/4 min-w-0 md:block">
          <Link
            href={`/album/${encodeURIComponent(track.album.slug || String(track.album.id))}`}
            className="block truncate text-xs text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:underline"
          >
            {track.album.title}
          </Link>
        </div>
      )}

      <div className="flex items-center gap-1.5 sm:gap-2.5">
        <button
          onClick={() => toggleLikeTrack(track.id, track)}
          aria-label={isLiked ? `Unlike ${track.title}` : `Like ${track.title}`}
          className="rounded-full p-1.5 text-[var(--text-secondary)] transition-colors hover:text-[var(--accent-text)]"
        >
          <Heart className={`h-4 w-4 ${isLiked ? "fill-[#1ED760] text-[#1ED760]" : ""}`} />
        </button>

        <button
          onClick={() => addToQueue(track)}
          aria-label={`Add ${track.title} to queue`}
          title="Add to queue"
          className="hidden rounded-full p-1.5 text-[var(--text-secondary)] opacity-0 transition-all hover:text-[var(--text-primary)] group-hover:opacity-100 sm:inline-flex"
        >
          <ListPlus className="h-4 w-4" />
        </button>

        <button
          onClick={() => openAddToPlaylist(track)}
          aria-label={`Add ${track.title} to playlist`}
          title="Add to playlist"
          className="hidden rounded-full p-1.5 text-[var(--text-secondary)] opacity-0 transition-all hover:text-[var(--text-primary)] group-hover:opacity-100 sm:inline-flex"
        >
          <PlusCircle className="h-4 w-4" />
        </button>

        <a
          href={`https://music.youtube.com/search?q=${encodeURIComponent(
            `${track.title} ${track.primary_artist?.name ?? ""}`.trim()
          )}`}
          target="_blank"
          rel="noopener noreferrer"
          aria-label={`Open ${track.title} on YouTube Music`}
          title="Open on YouTube Music"
            className="hidden rounded-full p-1.5 text-[var(--text-secondary)] opacity-0 transition-all hover:text-[var(--accent-text)] group-hover:opacity-100 sm:inline-flex"
        >
          <ExternalLink className="h-4 w-4" />
        </a>

        {onRemoveFromPlaylist && (
          <button
            onClick={onRemoveFromPlaylist}
            aria-label={`Remove ${track.title} from playlist`}
            title="Remove from playlist"
            className="rounded-full p-1.5 text-[var(--text-secondary)] hover:text-rose-500"
          >
            <Trash2 className="h-4 w-4" />
          </button>
        )}

        <span className="w-10 text-right text-xs tabular-nums text-[var(--text-secondary)]">
          {formatDuration(track.duration_seconds)}
        </span>
      </div>
    </div>
  );
}
