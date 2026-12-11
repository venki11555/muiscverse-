"use client";

import React from "react";
import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { AudioLines, Compass, Flame, Globe, Mic, Radio } from "lucide-react";
import { musicApi } from "@/lib/api";
import { GenreSection } from "@/components/GenreSection";
import { PlaylistCard } from "@/components/PlaylistCard";
import { CardSkeleton } from "@/components/LoadingSkeleton";
import { ApiStatusBanner } from "@/components/ApiStatusBanner";

export default function ExplorePage() {
  const languagesQ = useQuery({ queryKey: ["languages"], queryFn: () => musicApi.getLanguages() });
  const playlistsQ = useQuery({ queryKey: ["playlists"], queryFn: () => musicApi.getPlaylists() });

  const languages = languagesQ.data?.data ?? [];
  const playlists = playlistsQ.data?.data ?? [];

  return (
    <div className="space-y-10 pb-6">
      <div className="hero-surface rounded-2xl border border-[var(--border-subtle)] p-6 shadow-[var(--card-shadow)] sm:p-8">
        <div className="flex flex-col justify-between gap-6 sm:flex-row sm:items-end">
          <div className="space-y-2">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-[var(--accent-soft)] px-3 py-1 text-xs font-bold uppercase tracking-wider text-[var(--accent-text)]">
              <Compass className="h-3.5 w-3.5" />
              Global &amp; Regional Catalogue
            </span>
            <h1 className="text-3xl font-extrabold tracking-tight text-[var(--hero-text)] sm:text-5xl">
              Explore
            </h1>
            <p className="max-w-xl text-xs text-[var(--hero-subtext)] sm:text-sm">
              Navigate languages, genres, charts, live broadcasts, and podcasts seamlessly.
            </p>
          </div>

          <div className="flex flex-wrap gap-2">
            <Link
              href="/charts"
              className="inline-flex items-center gap-1.5 rounded-full border border-[var(--hero-btn-border)] bg-[var(--hero-btn-bg)] px-4 py-2 text-xs font-bold text-[var(--hero-text)] transition-colors hover:bg-[var(--hero-btn-hover)]"
            >
              <Flame className="h-3.5 w-3.5 text-[var(--accent-text)]" />
              Top Charts
            </Link>
            <Link
              href="/radio"
              className="inline-flex items-center gap-1.5 rounded-full border border-[var(--hero-btn-border)] bg-[var(--hero-btn-bg)] px-4 py-2 text-xs font-bold text-[var(--hero-text)] transition-colors hover:bg-[var(--hero-btn-hover)]"
            >
              <Radio className="h-3.5 w-3.5 text-[var(--accent-text)]" />
              Live Radio
            </Link>
            <Link
              href="/podcasts"
              className="inline-flex items-center gap-1.5 rounded-full border border-[var(--hero-btn-border)] bg-[var(--hero-btn-bg)] px-4 py-2 text-xs font-bold text-[var(--hero-text)] transition-colors hover:bg-[var(--hero-btn-hover)]"
            >
              <Mic className="h-3.5 w-3.5 text-[var(--accent-text)]" />
              Podcasts
            </Link>
            <Link
              href="/browse/az"
              className="inline-flex items-center gap-1.5 rounded-full border border-[var(--hero-btn-border)] bg-[var(--hero-btn-bg)] px-4 py-2 text-xs font-bold text-[var(--hero-text)] transition-colors hover:bg-[var(--hero-btn-hover)]"
            >
              <AudioLines className="h-3.5 w-3.5 text-[var(--accent-text)]" />
              A–Z Index
            </Link>
          </div>
        </div>
      </div>

      {languagesQ.isError && <ApiStatusBanner isError error={languagesQ.error} />}

      {languages.length > 0 && (
        <section className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-xl font-bold text-[var(--text-primary)]">Languages</h2>
            <Link
              href="/browse/az"
              className="text-xs font-bold text-[var(--accent-text)] hover:underline"
            >
              Open A–Z Index
            </Link>
          </div>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 md:grid-cols-6">
            {languages.map((lang) => (
              <Link
                key={lang.iso_code}
                href={`/languages?code=${lang.iso_code}`}
                className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-3.5 text-center transition-colors hover:bg-[var(--bg-card-hover)]"
              >
                <p className="text-sm font-bold text-[var(--text-primary)]">
                  {lang.native_name}
                </p>
                <p className="mt-0.5 text-xs text-[var(--text-secondary)]">{lang.name}</p>
              </Link>
            ))}
          </div>
        </section>
      )}

      <section id="genres" className="scroll-mt-4 space-y-4">
        <h2 className="text-xl font-bold text-[var(--text-primary)]">Genres &amp; Moods</h2>
        <GenreSection />
      </section>

      <section className="space-y-4">
        <h2 className="text-xl font-bold text-[var(--text-primary)]">Featured Collections</h2>
        {playlistsQ.isLoading ? (
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
            {Array.from({ length: 4 }).map((_, i) => (
              <CardSkeleton key={i} />
            ))}
          </div>
        ) : playlists.length > 0 ? (
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
            {playlists.map((pl) => (
              <PlaylistCard key={pl.id} playlist={pl} />
            ))}
          </div>
        ) : null}
      </section>
    </div>
  );
}
