"use client";

import React, { useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Flame, Play, Shuffle, TrendingUp } from "lucide-react";
import { GENRES, musicApi } from "@/lib/api";
import { usePlayer } from "@/context/PlayerContext";
import { ArtworkImage } from "@/components/ArtworkImage";
import { TrackRow } from "@/components/TrackRow";
import { TrackRowSkeleton } from "@/components/LoadingSkeleton";
import { ApiStatusBanner } from "@/components/ApiStatusBanner";

export default function ChartsPage() {
  const { playTrackList, playTrack } = usePlayer();
  const [selectedGenre, setSelectedGenre] = useState<string>("All");

  const chartsQ = useQuery({
    queryKey: ["charts", selectedGenre],
    queryFn: () =>
      selectedGenre === "All"
        ? musicApi.getCharts()
        : musicApi.getTrendingSongs(selectedGenre),
  });

  const tracks = useMemo(() => chartsQ.data?.data ?? [], [chartsQ.data]);
  const topThree = tracks.slice(0, 3);

  return (
    <div className="space-y-8 pb-6">
      {/* Header Hero */}
      <div className="hero-surface relative overflow-hidden rounded-2xl border border-[var(--border-subtle)] p-6 shadow-[var(--card-shadow)] sm:p-8">
        <div className="flex flex-col justify-between gap-6 sm:flex-row sm:items-end">
          <div className="space-y-2">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-[var(--accent-soft)] px-3 py-1 text-xs font-bold uppercase tracking-wider text-[var(--accent-text)]">
              <Flame className="h-3.5 w-3.5" />
              Global Rankings
            </span>
            <h1 className="text-3xl font-extrabold tracking-tight text-[var(--hero-text)] sm:text-5xl">
              Top Charts
            </h1>
            <p className="max-w-xl text-sm text-[var(--hero-subtext)]">
              The most played songs right now across MUSICVERSE — updated live from global charts.
            </p>
          </div>

          <div className="flex shrink-0 items-center gap-3">
            <button
              onClick={() => playTrackList(tracks, 0, false)}
              disabled={tracks.length === 0}
              className="inline-flex items-center gap-2 rounded-full bg-[#1ED760] px-6 py-2.5 text-sm font-bold text-black transition-transform hover:scale-105 disabled:opacity-40"
            >
              <Play className="h-4 w-4 fill-current" />
              Play Chart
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
      </div>

      {/* Genre Filter Pills */}
      <div className="no-scrollbar flex gap-2 overflow-x-auto pb-1">
        {["All", ...GENRES.slice(0, 8).map((g) => g.name)].map((genreName) => {
          const active = selectedGenre === genreName;
          return (
            <button
              key={genreName}
              onClick={() => setSelectedGenre(genreName)}
              className={`shrink-0 rounded-full px-4 py-2 text-xs font-bold transition-colors ${
                active
                  ? "bg-[var(--contrast-btn-bg)] text-[var(--contrast-btn-text)] shadow-sm"
                  : "bg-[var(--bg-card)] text-[var(--text-secondary)] hover:bg-[var(--bg-card-hover)] hover:text-[var(--text-primary)]"
              }`}
            >
              {genreName}
            </button>
          );
        })}
      </div>

      {chartsQ.isLoading ? (
        <div className="space-y-2 rounded-2xl bg-[var(--bg-card)] p-4">
          {Array.from({ length: 8 }).map((_, i) => (
            <TrackRowSkeleton key={i} />
          ))}
        </div>
      ) : chartsQ.isError || tracks.length === 0 ? (
        <ApiStatusBanner
          isError={chartsQ.isError}
          error={chartsQ.error}
          isEmpty={tracks.length === 0}
          emptyTitle="No chart tracks available"
          emptySubtitle="Try switching genre filter or refreshing."
        />
      ) : (
        <>
          {/* Top 3 Spotlight Podium */}
          <section className="space-y-3">
            <h2 className="flex items-center gap-2 text-lg font-bold text-[var(--text-primary)]">
              <TrendingUp className="h-4 w-4 text-[var(--accent-text)]" />
              Top 3 Right Now
            </h2>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              {topThree.map((track, idx) => (
                <div
                  key={track.id}
                  onClick={() => playTrack(track, tracks)}
                  role="button"
                  tabIndex={0}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" || e.key === " ") {
                      e.preventDefault();
                      playTrack(track, tracks);
                    }
                  }}
                  className="group flex cursor-pointer items-center gap-3.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-3.5 transition-colors hover:bg-[var(--bg-card-hover)]"
                >
                  <span className="text-2xl font-black tabular-nums text-[var(--accent-text)]">
                    #{idx + 1}
                  </span>
                  <div className="relative h-14 w-14 shrink-0 overflow-hidden rounded-lg">
                    <ArtworkImage
                      src={track.artwork_path ?? track.album?.artwork_path}
                      alt={track.title}
                      className="h-full w-full"
                    />
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-bold text-[var(--text-primary)]">
                      {track.title}
                    </p>
                    <p className="truncate text-xs text-[var(--text-secondary)]">
                      {track.primary_artist?.name ?? "MUSICVERSE"}
                    </p>
                  </div>
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#1ED760] text-black opacity-0 transition-opacity group-hover:opacity-100">
                    <Play className="ml-0.5 h-4 w-4 fill-current" />
                  </span>
                </div>
              ))}
            </div>
          </section>

          {/* Full Top Ranked Chart Table */}
          <section className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-2 sm:p-4">
            {tracks.map((track, idx) => (
              <TrackRow key={track.id} track={track} index={idx} queue={tracks} />
            ))}
          </section>
        </>
      )}
    </div>
  );
}
