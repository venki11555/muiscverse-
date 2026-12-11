"use client";

import React, { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Compass, Disc3, Headphones, Play, Shuffle } from "lucide-react";
import { musicApi } from "@/lib/api";
import { usePlayer } from "@/context/PlayerContext";
import { PlaylistCard } from "@/components/PlaylistCard";
import { MusicCard } from "@/components/MusicCard";
import { GenreSection } from "@/components/GenreSection";
import { TrackRow } from "@/components/TrackRow";
import { CardSkeleton, TrackRowSkeleton } from "@/components/LoadingSkeleton";
import { ApiStatusBanner } from "@/components/ApiStatusBanner";

export default function DiscoverPage() {
  const [visibleCount, setVisibleCount] = useState(25);
  const { playTrackList } = usePlayer();

  const songsQ = useQuery({ queryKey: ["songs", "all"], queryFn: () => musicApi.getSongs() });
  const newReleasesQ = useQuery({
    queryKey: ["songs", "new-releases"],
    queryFn: () => musicApi.getNewReleases(),
  });
  const playlistsQ = useQuery({ queryKey: ["playlists"], queryFn: () => musicApi.getPlaylists() });
  const audiusQ = useQuery({ queryKey: ["audius", "trending"], queryFn: () => musicApi.getAudiusTrending() });

  const songs = songsQ.data?.data ?? [];
  const newReleases = newReleasesQ.data?.data ?? [];
  const playlists = playlistsQ.data?.data ?? [];
  const audiusTracks = audiusQ.data?.data ?? [];

  return (
    <div className="space-y-10 pb-6">
      <div className="hero-surface relative overflow-hidden rounded-2xl border border-[var(--border-subtle)] p-6 shadow-[var(--card-shadow)] sm:p-8">
        <div className="flex flex-col justify-between gap-6 sm:flex-row sm:items-end">
          <div className="space-y-2">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-[var(--accent-soft)] px-3 py-1 text-xs font-bold uppercase tracking-wider text-[var(--accent-text)]">
              <Compass className="h-3.5 w-3.5" />
              Browse &amp; Discovery
            </span>
            <h1 className="text-3xl font-extrabold tracking-tight text-[var(--hero-text)] sm:text-5xl">
              Discover Music
            </h1>
            <p className="max-w-xl text-xs text-[var(--hero-subtext)] sm:text-sm">
              Fresh releases, full-length background audio picks, featured mixes, and global hits ready to stream.
            </p>
          </div>
          <div className="flex shrink-0 items-center gap-3">
            <button
              onClick={() => playTrackList(newReleases.length ? newReleases : songs, 0, false)}
              disabled={newReleases.length === 0 && songs.length === 0}
              className="inline-flex items-center gap-2 rounded-full bg-[#1ED760] px-5 py-2.5 text-sm font-bold text-black transition-transform hover:scale-105 disabled:opacity-40"
            >
              <Play className="h-4 w-4 fill-current" />
              Play Mix
            </button>
            <button
              onClick={() => playTrackList(songs.length ? songs : newReleases, 0, true)}
              disabled={newReleases.length === 0 && songs.length === 0}
              className="inline-flex items-center gap-2 rounded-full border border-[var(--hero-btn-border)] bg-[var(--hero-btn-bg)] px-5 py-2.5 text-sm font-bold text-[var(--hero-text)] transition-colors hover:bg-[var(--hero-btn-hover)] disabled:opacity-40"
            >
              <Shuffle className="h-4 w-4 text-[var(--accent-text)]" />
              Shuffle
            </button>
          </div>
        </div>
      </div>

      {songsQ.isError && <ApiStatusBanner isError error={songsQ.error} />}

      {/* New Releases Anchor */}
      <section id="new-releases" className="scroll-mt-4 space-y-4">
        <h2 className="flex items-center gap-2 text-xl font-bold text-[var(--text-primary)]">
          <Disc3 className="h-5 w-5 text-[var(--accent-text)]" />
          New Releases
        </h2>
        {newReleasesQ.isLoading ? (
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-5">
            {Array.from({ length: 5 }).map((_, i) => (
              <CardSkeleton key={i} />
            ))}
          </div>
        ) : newReleases.length > 0 ? (
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-5">
            {newReleases.slice(0, 15).map((track) => (
              <MusicCard key={track.id} track={track} queue={newReleases} />
            ))}
          </div>
        ) : null}
      </section>

      {/* Open Audio Background-Ready Picks */}
      {audiusTracks.length > 0 && (
        <section className="space-y-4">
          <div className="flex items-end justify-between">
            <div>
              <h2 className="flex items-center gap-2 text-xl font-bold text-[var(--text-primary)]">
                <Headphones className="h-5 w-5 text-[var(--accent-text)]" />
                Open Audio · Background Ready
              </h2>
              <p className="text-xs text-[var(--text-secondary)]">
                Full-length HTML5 streams that continue playing in background &amp; lock screen
              </p>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-5">
            {audiusTracks.slice(0, 10).map((track) => (
              <MusicCard key={track.id} track={track} queue={audiusTracks} />
            ))}
          </div>
        </section>
      )}

      {/* Trending Playlist Curations */}
      {playlists.length > 0 && (
        <section className="space-y-4">
          <h2 className="text-xl font-bold text-[var(--text-primary)]">Featured Playlists</h2>
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
            {playlists.map((pl) => (
              <PlaylistCard key={pl.id} playlist={pl} />
            ))}
          </div>
        </section>
      )}

      {/* Trending Catalogue Rows */}
      <section className="space-y-4">
        <h2 className="text-xl font-bold text-[var(--text-primary)]">
          Trending Tracks ({songs.length})
        </h2>
        {songsQ.isLoading ? (
          <div className="space-y-2 rounded-2xl bg-[var(--bg-card)] p-4">
            {Array.from({ length: 6 }).map((_, i) => (
              <TrackRowSkeleton key={i} />
            ))}
          </div>
        ) : songs.length > 0 ? (
          <>
            <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-2 sm:p-3">
              {songs.slice(0, visibleCount).map((track, idx) => (
                <TrackRow key={track.id} track={track} index={idx} queue={songs} />
              ))}
            </div>
            {visibleCount < songs.length && (
              <div className="flex justify-center pt-2">
                <button
                  onClick={() => setVisibleCount((c) => c + 25)}
                  className="rounded-full bg-[var(--bg-card)] px-6 py-2 text-xs font-bold text-[var(--text-primary)] hover:bg-[var(--bg-card-hover)]"
                >
                  Load More
                </button>
              </div>
            )}
          </>
        ) : null}
      </section>

      <section className="space-y-4">
        <h2 className="text-xl font-bold text-[var(--text-primary)]">Genres &amp; Moods</h2>
        <GenreSection />
      </section>
    </div>
  );
}
