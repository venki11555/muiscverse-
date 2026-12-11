"use client";

import React from "react";
import { useQuery } from "@tanstack/react-query";
import { Mic, Play, Radio, Shuffle } from "lucide-react";
import { musicApi } from "@/lib/api";
import { usePlayer } from "@/context/PlayerContext";
import { MusicCard } from "@/components/MusicCard";
import { TrackRow } from "@/components/TrackRow";
import { CardSkeleton, TrackRowSkeleton } from "@/components/LoadingSkeleton";
import { ApiStatusBanner } from "@/components/ApiStatusBanner";

export default function PodcastsPage() {
  const { playTrackList } = usePlayer();

  const podcastsQ = useQuery({
    queryKey: ["podcasts"],
    queryFn: () => musicApi.getPodcasts(),
  });

  const episodes = podcastsQ.data?.data ?? [];

  return (
    <div className="space-y-8 pb-6">
      {/* Header Banner */}
      <div className="hero-surface rounded-2xl border border-[var(--border-subtle)] p-6 shadow-[var(--card-shadow)] sm:p-8">
        <div className="flex flex-col justify-between gap-6 sm:flex-row sm:items-end">
          <div className="space-y-2">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-[var(--accent-soft)] px-3 py-1 text-xs font-bold uppercase tracking-wider text-[var(--accent-text)]">
              <Mic className="h-3.5 w-3.5" />
              Shows &amp; Spoken Word
            </span>
            <h1 className="text-3xl font-extrabold tracking-tight text-[var(--hero-text)] sm:text-5xl">
              Podcasts &amp; Sessions
            </h1>
            <p className="max-w-xl text-sm text-[var(--hero-subtext)]">
              Long-form conversations, creator mixes, ambient soundscapes, and spoken-audio shows.
            </p>
          </div>

          <div className="flex shrink-0 items-center gap-3">
            <button
              onClick={() => playTrackList(episodes, 0, false)}
              disabled={episodes.length === 0}
              className="inline-flex items-center gap-2 rounded-full bg-[#1ED760] px-6 py-2.5 text-sm font-bold text-black transition-transform hover:scale-105 disabled:opacity-40"
            >
              <Play className="h-4 w-4 fill-current" />
              Play All
            </button>
            <button
              onClick={() => playTrackList(episodes, 0, true)}
              disabled={episodes.length === 0}
              className="inline-flex items-center gap-2 rounded-full border border-[var(--hero-btn-border)] bg-[var(--hero-btn-bg)] px-5 py-2.5 text-sm font-bold text-[var(--hero-text)] transition-colors hover:bg-[var(--hero-btn-hover)] disabled:opacity-40"
            >
              <Shuffle className="h-4 w-4 text-[var(--accent-text)]" />
              Shuffle
            </button>
          </div>
        </div>
      </div>

      {podcastsQ.isLoading ? (
        <div className="space-y-6">
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-5">
            {Array.from({ length: 5 }).map((_, i) => (
              <CardSkeleton key={i} />
            ))}
          </div>
          <div className="space-y-2 rounded-2xl bg-[var(--bg-card)] p-4">
            {Array.from({ length: 5 }).map((_, i) => (
              <TrackRowSkeleton key={i} />
            ))}
          </div>
        </div>
      ) : podcastsQ.isError || episodes.length === 0 ? (
        <ApiStatusBanner
          isError={podcastsQ.isError}
          error={podcastsQ.error}
          isEmpty={episodes.length === 0}
          emptyTitle="No podcast episodes loaded"
          emptySubtitle="Try refreshing to fetch featured shows and mixes."
        />
      ) : (
        <>
          <section className="space-y-4">
            <h2 className="flex items-center gap-2 text-xl font-bold text-[var(--text-primary)]">
              <Radio className="h-5 w-5 text-[var(--accent-text)]" />
              Featured Shows &amp; Mixes
            </h2>
            <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5">
              {episodes.slice(0, 10).map((ep) => (
                <MusicCard key={ep.id} track={ep} queue={episodes} />
              ))}
            </div>
          </section>

          <section className="space-y-3">
            <h2 className="text-xl font-bold text-[var(--text-primary)]">Recent Episodes</h2>
            <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-2 sm:p-4">
              {episodes.map((ep, idx) => (
                <TrackRow key={ep.id} track={ep} index={idx} queue={episodes} />
              ))}
            </div>
          </section>
        </>
      )}
    </div>
  );
}
