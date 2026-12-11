"use client";

import React, { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Play, Radio as RadioIcon, Shuffle } from "lucide-react";
import { musicApi } from "@/lib/api";
import { usePlayer } from "@/context/PlayerContext";
import { GenreSection } from "@/components/GenreSection";
import { MusicCard } from "@/components/MusicCard";
import { CardSkeleton } from "@/components/LoadingSkeleton";
import { ApiStatusBanner } from "@/components/ApiStatusBanner";

const RADIO_TAGS = ["pop", "electronic", "jazz", "chill", "rock", "indian", "hiphop", "ambient"];

export default function RadioPage() {
  const [selectedTag, setSelectedTag] = useState<string>("");
  const { playTrackList } = usePlayer();

  const stationsQ = useQuery({
    queryKey: ["radio-stations", selectedTag],
    queryFn: () => musicApi.getRadioStations(selectedTag || ""),
  });

  const stations = stationsQ.data?.data ?? [];

  return (
    <div className="space-y-8 pb-6">
      <div className="hero-surface rounded-2xl border border-[var(--border-subtle)] p-6 shadow-[var(--card-shadow)] sm:p-8">
        <div className="flex flex-col justify-between gap-6 sm:flex-row sm:items-end">
          <div className="space-y-2">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-[var(--accent-soft)] px-3 py-1 text-xs font-bold uppercase tracking-wider text-[var(--accent-text)]">
              <RadioIcon className="h-3.5 w-3.5" />
              Live Global Broadcasts · Background Ready
            </span>
            <h1 className="text-3xl font-extrabold tracking-tight text-[var(--hero-text)] sm:text-5xl">
              Radio
            </h1>
            <p className="max-w-xl text-xs text-[var(--hero-subtext)] sm:text-sm">
              24/7 live stations worldwide via HTML5 audio that continue playing seamlessly on lock screen.
            </p>
          </div>
          <div className="flex shrink-0 items-center gap-3">
            <button
              onClick={() => playTrackList(stations, 0, false)}
              disabled={stations.length === 0}
              className="inline-flex items-center gap-2 rounded-full bg-[#1ED760] px-5 py-2.5 text-sm font-bold text-black transition-transform hover:scale-105 disabled:opacity-40"
            >
              <Play className="h-4 w-4 fill-current" />
              Play Station
            </button>
            <button
              onClick={() => playTrackList(stations, 0, true)}
              disabled={stations.length === 0}
              className="inline-flex items-center gap-2 rounded-full border border-[var(--hero-btn-border)] bg-[var(--hero-btn-bg)] px-5 py-2.5 text-sm font-bold text-[var(--hero-text)] transition-colors hover:bg-[var(--hero-btn-hover)] disabled:opacity-40"
            >
              <Shuffle className="h-4 w-4 text-[var(--accent-text)]" />
              Shuffle
            </button>
          </div>
        </div>
      </div>

      {/* Station Tag Filter Pills */}
      <div className="no-scrollbar flex gap-2 overflow-x-auto pb-1">
        <button
          onClick={() => setSelectedTag("")}
          className={`shrink-0 rounded-full px-4 py-1.5 text-xs font-bold transition-colors ${
            selectedTag === ""
              ? "bg-[var(--contrast-btn-bg)] text-[var(--contrast-btn-text)] shadow-sm"
              : "bg-[var(--bg-card)] text-[var(--text-secondary)] hover:bg-[var(--bg-card-hover)] hover:text-[var(--text-primary)]"
          }`}
        >
          Top Global
        </button>
        {RADIO_TAGS.map((tag) => (
          <button
            key={tag}
            onClick={() => setSelectedTag(tag)}
            className={`shrink-0 rounded-full px-4 py-1.5 text-xs font-bold capitalize transition-colors ${
              selectedTag === tag
                ? "bg-[var(--contrast-btn-bg)] text-[var(--contrast-btn-text)] shadow-sm"
                : "bg-[var(--bg-card)] text-[var(--text-secondary)] hover:bg-[var(--bg-card-hover)] hover:text-[var(--text-primary)]"
            }`}
          >
            {tag}
          </button>
        ))}
      </div>

      {stationsQ.isError && <ApiStatusBanner isError error={stationsQ.error} />}

      <section className="space-y-4">
        <h2 className="text-xl font-bold text-[var(--text-primary)]">Live radio stations</h2>
        {stationsQ.isLoading ? (
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-5">
            {Array.from({ length: 10 }).map((_, i) => (
              <CardSkeleton key={i} />
            ))}
          </div>
        ) : stations.length > 0 ? (
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5">
            {stations.map((station) => (
              <MusicCard key={station.id} track={station} queue={stations} />
            ))}
          </div>
        ) : (
          <ApiStatusBanner
            isEmpty
            emptyTitle="No live radio stations available"
            emptySubtitle="Try another genre tag or refresh."
          />
        )}
      </section>

      <section className="space-y-4">
        <h2 className="text-xl font-bold text-[var(--text-primary)]">Start a Station by Genre</h2>
        <GenreSection />
      </section>
    </div>
  );
}
