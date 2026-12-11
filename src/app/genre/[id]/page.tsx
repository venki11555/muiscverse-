"use client";

import React from "react";
import { useParams } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import { Disc3, Play, Shuffle } from "lucide-react";
import { musicApi } from "@/lib/api";
import { usePlayer } from "@/context/PlayerContext";
import { TrackRow } from "@/components/TrackRow";
import { ApiStatusBanner } from "@/components/ApiStatusBanner";

export default function GenreDetailsPage() {
  const { id } = useParams<{ id: string }>();
  const { playTrackList } = usePlayer();

  const songsQ = useQuery({
    queryKey: ["genre", id, "songs"],
    queryFn: () => musicApi.getGenreSongs(id),
  });

  const tracks = songsQ.data?.data ?? [];

  return (
    <div className="space-y-8">
      <div className="hero-surface rounded-2xl border border-[var(--border-subtle)] p-6 shadow-[var(--card-shadow)] sm:p-8">
        <span className="inline-flex items-center gap-1.5 rounded-full bg-[var(--accent-soft)] px-3 py-1 text-xs font-bold uppercase tracking-wider text-[var(--accent-text)]">
          <Disc3 className="h-3.5 w-3.5" />
          Genre Mix
        </span>
        <h1 className="mt-3 text-4xl font-extrabold capitalize tracking-tight text-[var(--hero-text)] sm:text-5xl">
          {id}
        </h1>
        <div className="mt-5 flex flex-wrap items-center gap-3">
          <button
            onClick={() => playTrackList(tracks, 0, false)}
            disabled={tracks.length === 0}
            className="inline-flex items-center gap-2 rounded-full bg-[#1ED760] px-6 py-2.5 text-sm font-bold text-black transition-transform hover:scale-105 disabled:opacity-40"
          >
            <Play className="h-4 w-4 fill-current" />
            Play Mix
          </button>
          <button
            onClick={() => playTrackList(tracks, 0, true)}
            disabled={tracks.length === 0}
            className="inline-flex items-center gap-2 rounded-full border border-[var(--hero-btn-border)] bg-[var(--hero-btn-bg)] px-5 py-2.5 text-sm font-bold text-[var(--hero-text)] transition-colors hover:bg-[var(--hero-btn-hover)] disabled:opacity-40"
          >
            <Shuffle className="h-4 w-4 text-[var(--accent-text)]" />
            Shuffle
          </button>
        </div>
      </div>

      {songsQ.isError ? (
        <ApiStatusBanner isError error={songsQ.error} />
      ) : tracks.length > 0 ? (
        <div className="glass-card rounded-2xl p-2 sm:p-3">
          {tracks.map((track, idx) => (
            <TrackRow key={track.id} track={track} index={idx} queue={tracks} />
          ))}
        </div>
      ) : (
        <ApiStatusBanner isEmpty emptyTitle={`No tracks in ${id} yet`} />
      )}
    </div>
  );
}
