"use client";

import React, { useMemo } from "react";
import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import {
  AudioLines,
  Disc3,
  Flame,
  Globe2,
  Headphones,
  Link2,
  Maximize2,
  Mic2,
  Moon,
  Music2,
  Pause,
  Play,
  Radio,
  Shuffle,
} from "lucide-react";
import { LANGUAGES, musicApi } from "@/lib/api";
import { getGreeting } from "@/lib/format";
import { usePlayer } from "@/context/PlayerContext";
import { MusicCard } from "@/components/MusicCard";
import { PlaylistCard } from "@/components/PlaylistCard";
import { ArtistCard } from "@/components/ArtistCard";
import { AlbumCard } from "@/components/AlbumCard";
import { ArtworkImage } from "@/components/ArtworkImage";
import { GenreSection } from "@/components/GenreSection";
import { CardSkeleton, TrackRowSkeleton } from "@/components/LoadingSkeleton";
import { TrackRow } from "@/components/TrackRow";

const FILTER_CHIPS = [
  { href: "/", label: "All", icon: Music2, active: true },
  { href: "/discover", label: "Music", icon: Disc3, active: false },
  { href: "/charts", label: "Charts", icon: Flame, active: false },
  { href: "/podcasts", label: "Podcasts", icon: Mic2, active: false },
  { href: "/radio", label: "Radio", icon: Radio, active: false },
  { href: "/languages", label: "Languages", icon: Globe2, active: false },
  { href: "/browse/az", label: "A–Z Index", icon: AudioLines, active: false },
];

const QUICK_MIXES = [
  {
    title: "Late Night Focus",
    href: "/genre/ambient",
    gradient: "from-[#6D5BFF] via-[#38BDF8] to-[#34D399]",
    icon: Moon,
  },
  {
    title: "Sunset Drive",
    href: "/genre/electronic",
    gradient: "from-[#FB923C] via-[#F97316] to-[#F43F5E]",
    icon: Radio,
  },
  {
    title: "Deep Chill",
    href: "/genre/acoustic",
    gradient: "from-[#3B82F6] via-[#6366F1] to-[#38BDF8]",
    icon: Headphones,
  },
  {
    title: "Dance Floor",
    href: "/genre/pop",
    gradient: "from-[#EC4899] via-[#A855F7] to-[#6366F1]",
    icon: Music2,
  },
  {
    title: "Acoustic Mornings",
    href: "/genre/jazz",
    gradient: "from-[#10B981] via-[#14B8A6] to-[#34D399]",
    icon: AudioLines,
  },
  {
    title: "Throwback Hits",
    href: "/genre/rock",
    gradient: "from-[#F59E0B] via-[#FB7185] to-[#F43F5E]",
    icon: Flame,
  },
];

export default function HomePage() {
  const {
    activeProfile,
    currentTrack,
    isPlaying,
    historyTracks,
    customPlaylists,
    togglePlay,
    playTrackList,
    setFullScreenPlayer,
    setImportLinkOpen,
    showToast,
    theme,
    defaultLanguage,
    preferencesReady,
  } = usePlayer();

  const greeting = getGreeting();
  const activeLang = LANGUAGES.find((l) => l.iso_code === defaultLanguage);

  const trendingQ = useQuery({
    queryKey: ["songs", "trending", defaultLanguage],
    queryFn: () => musicApi.getLanguageSongs(defaultLanguage),
    enabled: preferencesReady,
  });

  const newReleasesQ = useQuery({
    queryKey: ["songs", "new-releases"],
    queryFn: () => musicApi.getNewReleases(),
  });

  const artistsQ = useQuery({
    queryKey: ["artists", "popular"],
    queryFn: () => musicApi.getArtists(),
  });

  const playlistsQ = useQuery({
    queryKey: ["playlists", "featured"],
    queryFn: () => musicApi.getPlaylists(),
  });

  const albumsQ = useQuery({
    queryKey: ["albums", "popular", defaultLanguage],
    queryFn: () => musicApi.getAlbums({ language: defaultLanguage }),
    enabled: preferencesReady,
  });

  const chartsQ = useQuery({
    queryKey: ["charts", "IN"],
    queryFn: () => musicApi.getCharts("IN"),
  });

  const audiusQ = useQuery({
    queryKey: ["audius", "home"],
    queryFn: () => musicApi.getAudiusTrending(),
  });

  const radioQ = useQuery({
    queryKey: ["radio", "home"],
    queryFn: () => musicApi.getRadioStations(""),
  });

  const trending = useMemo(() => trendingQ.data?.data ?? [], [trendingQ.data]);
  const newReleases = useMemo(() => newReleasesQ.data?.data ?? [], [newReleasesQ.data]);
  const artists = useMemo(() => artistsQ.data?.data ?? [], [artistsQ.data]);
  const playlists = useMemo(() => playlistsQ.data?.data ?? [], [playlistsQ.data]);
  const albums = useMemo(() => albumsQ.data?.data ?? [], [albumsQ.data]);
  const charts = useMemo(() => chartsQ.data?.data ?? [], [chartsQ.data]);
  const audiusTracks = useMemo(() => audiusQ.data?.data ?? [], [audiusQ.data]);
  const radioStations = useMemo(() => radioQ.data?.data ?? [], [radioQ.data]);

  const handlePlayMix = () => {
    if (trending.length > 0) {
      playTrackList(trending, 0, true);
    } else if (charts.length > 0) {
      playTrackList(charts, 0, true);
    } else {
      showToast("Catalog is loading, please try again in a moment.", "info");
    }
  };

  const heroArt = currentTrack?.artwork_path ?? currentTrack?.album?.artwork_path;
  const heroAccent = currentTrack?.accentColor || "#1ED760";

  return (
    <div className="space-y-8 pb-6">
      {/* Top Filter Chips */}
      <div className="no-scrollbar flex items-center gap-2 overflow-x-auto pb-0.5">
        {FILTER_CHIPS.map((chip) => {
          const ChipIcon = chip.icon;
          return (
            <Link
              key={chip.href}
              href={chip.href}
              className={`inline-flex shrink-0 items-center gap-1.5 rounded-full px-4 py-1.5 text-xs font-bold transition-colors ${
                chip.active
                  ? "bg-[var(--contrast-btn-bg)] text-[var(--contrast-btn-text)] shadow-sm"
                  : "border border-[var(--border-subtle)] bg-[var(--bg-card)] text-[var(--text-primary)] hover:bg-[var(--bg-card-hover)]"
              }`}
            >
              <ChipIcon className={`h-3.5 w-3.5 ${chip.active ? "text-current" : "text-[var(--accent-text)]"}`} />
              {chip.label}
            </Link>
          );
        })}
      </div>

      {/* Player-Driven Dynamic Hero Spotlight */}
      <section
        aria-label="Session Spotlight"
        className="hero-surface relative overflow-hidden rounded-2xl border border-[var(--border-subtle)] p-5 shadow-[var(--card-shadow)] sm:p-8"
      >
        {heroArt ? (
          <img
            src={heroArt}
            alt=""
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 h-full w-full scale-110 object-cover opacity-30 blur-3xl"
          />
        ) : null}
        <div
          aria-hidden="true"
          style={{
            background:
              theme === "light"
                ? `linear-gradient(125deg, ${heroAccent}22 0%, rgba(255,255,255,0.82) 50%, rgba(245,247,252,0.94) 100%)`
                : `linear-gradient(125deg, ${heroAccent}2E 0%, rgba(16,18,24,0.88) 52%, rgba(10,12,18,0.96) 100%)`,
          }}
          className="pointer-events-none absolute inset-0"
        />

        <div className="relative z-10 flex flex-col justify-between gap-6 sm:flex-row sm:items-center">
          <div className="max-w-xl space-y-3">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-[11px] font-bold uppercase tracking-[0.14em] text-[var(--hero-subtext)]">
                {greeting}
                {activeProfile ? `, ${activeProfile.name}` : ""}
              </span>
              {activeLang && (
                <Link
                  href="/languages"
                  className="inline-flex items-center gap-1 rounded-full border border-[var(--border-subtle)] bg-[var(--hero-pill-bg)] px-2.5 py-0.5 text-[10px] font-bold text-[var(--accent-text)] transition-colors hover:bg-[var(--surface-overlay)]"
                >
                  <Globe2 className="h-3 w-3" />
                  {activeLang.native_name} · {activeLang.name}
                </Link>
              )}
            </div>

            {currentTrack ? (
              <>
                <h1 className="truncate text-2xl font-black tracking-tight text-[var(--hero-text)] sm:text-4xl">
                  {currentTrack.title}
                </h1>
                <p className="truncate text-xs text-[var(--hero-subtext)] sm:text-sm">
                  Now playing in your session ·{" "}
                  <span className="font-semibold text-[var(--hero-text)]">
                    {currentTrack.primary_artist?.name ?? "MusicVerse"}
                  </span>
                  {currentTrack.album?.title ? ` · ${currentTrack.album.title}` : ""}
                </p>
                <div className="flex flex-wrap items-center gap-2.5 pt-1">
                  <button
                    type="button"
                    onClick={togglePlay}
                    className="inline-flex items-center gap-2 rounded-full bg-[#1ED760] px-5 py-2.5 text-xs font-bold text-black shadow-lg transition-transform hover:scale-105 sm:text-sm"
                  >
                    {isPlaying ? (
                      <>
                        <Pause className="h-3.5 w-3.5 fill-current" />
                        Pause
                      </>
                    ) : (
                      <>
                        <Play className="h-3.5 w-3.5 fill-current" />
                        Resume
                      </>
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={() => setFullScreenPlayer(true)}
                    className="inline-flex items-center gap-2 rounded-full border border-[var(--hero-btn-border)] bg-[var(--hero-btn-bg)] px-4 py-2.5 text-xs font-bold text-[var(--hero-text)] backdrop-blur-sm transition-colors hover:bg-[var(--hero-btn-hover)] sm:text-sm"
                  >
                    <Maximize2 className="h-3.5 w-3.5" />
                    Open Player
                  </button>
                  <button
                    type="button"
                    onClick={handlePlayMix}
                    className="inline-flex items-center gap-2 rounded-full border border-[var(--hero-btn-border)] bg-[var(--hero-pill-bg)] px-4 py-2.5 text-xs font-bold text-[var(--hero-text)] transition-colors hover:bg-[var(--hero-btn-hover)] sm:text-sm"
                  >
                    <Shuffle className="h-3.5 w-3.5 text-[var(--accent-text)]" />
                    Shuffle Mix
                  </button>
                </div>
              </>
            ) : (
              <>
                <h1 className="text-2xl font-black tracking-tight text-[var(--hero-text)] sm:text-4xl">
                  Your sound, tuned for{" "}
                  {activeLang ? activeLang.name : "tonight"}
                </h1>
                <p className="text-xs leading-relaxed text-[var(--hero-subtext)] sm:text-sm">
                  Start playing to sync live artwork across every screen, or import a YouTube or Spotify playlist directly into your library.
                </p>
                <div className="flex flex-wrap items-center gap-2.5 pt-1">
                  <button
                    type="button"
                    onClick={handlePlayMix}
                    className="inline-flex items-center gap-2 rounded-full bg-[#1ED760] px-5 py-2.5 text-xs font-bold text-black shadow-lg transition-transform hover:scale-105 hover:bg-[#2CEB6E] sm:text-sm"
                  >
                    <Play className="h-3.5 w-3.5 fill-current" />
                    Play mix
                  </button>
                  <button
                    type="button"
                    onClick={() => setImportLinkOpen(true, null)}
                    className="inline-flex items-center gap-2 rounded-full border border-[var(--hero-btn-border)] bg-[var(--hero-btn-bg)] px-4 py-2.5 text-xs font-bold text-[var(--hero-text)] backdrop-blur-sm transition-colors hover:bg-[var(--hero-btn-hover)] sm:text-sm"
                  >
                    <Link2 className="h-3.5 w-3.5 text-[var(--accent-text)]" />
                    Import YT / Spotify
                  </button>
                  <Link
                    href="/explore#genres"
                    className="inline-flex items-center gap-1.5 rounded-full border border-[var(--hero-btn-border)] bg-[var(--hero-pill-bg)] px-4 py-2.5 text-xs font-bold text-[var(--hero-text)] transition-colors hover:bg-[var(--hero-btn-hover)] sm:text-sm"
                  >
                    <Disc3 className="h-3.5 w-3.5 text-[var(--accent-text)]" />
                    Browse moods
                  </Link>
                </div>
              </>
            )}
          </div>

          {currentTrack && (
            <button
              type="button"
              onClick={() => setFullScreenPlayer(true)}
              aria-label="Open active player"
              className="group relative hidden h-32 w-32 shrink-0 overflow-hidden rounded-2xl shadow-2xl ring-1 ring-[var(--border-subtle)] sm:block lg:h-36 lg:w-36"
            >
              <ArtworkImage
                src={heroArt}
                alt={currentTrack.title}
                className="h-full w-full transition-transform duration-300 group-hover:scale-105"
              />
            </button>
          )}
        </div>
      </section>

      {/* Quick Picks 6-Card Grid with Real Icons */}
      <section className="space-y-3.5">
        <div>
          <h2 className="text-xl font-extrabold tracking-tight text-[var(--text-primary)] sm:text-2xl">
            Quick picks
          </h2>
          <p className="mt-0.5 text-xs text-[var(--text-secondary)]">
            Jump straight into curated moods and genres
          </p>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {QUICK_MIXES.map((mix) => {
            const MixIcon = mix.icon;
            return (
              <Link
                key={mix.title}
                href={mix.href}
                className="group flex items-center gap-3.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-card)]/90 p-2.5 transition-all hover:border-[var(--border-strong)] hover:bg-[var(--bg-card-hover)]"
              >
                <div
                  className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-lg bg-gradient-to-br ${mix.gradient} text-white shadow-md transition-transform duration-200 group-hover:scale-105`}
                >
                  <MixIcon className="h-5 w-5" />
                </div>
                <span className="truncate text-sm font-bold text-[var(--text-primary)]">
                  {mix.title}
                </span>
              </Link>
            );
          })}
        </div>
      </section>

      {/* Active User's Imported / Personal Playlists */}
      {customPlaylists.length > 0 && (
        <section className="space-y-3">
          <div className="flex items-end justify-between">
            <h2 className="text-xl font-bold tracking-tight text-[var(--text-primary)]">
              Your Playlists
            </h2>
            <Link href="/library?tab=playlists" className="text-xs font-bold text-[var(--accent-text)] hover:underline">
              Open Library
            </Link>
          </div>
          <div className="no-scrollbar flex gap-3 overflow-x-auto pb-1">
            {customPlaylists.slice(0, 12).map((pl) => (
              <div key={pl.id} className="w-40 shrink-0 sm:w-44">
                <PlaylistCard playlist={pl} />
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Recently Played */}
      {historyTracks.length > 0 && (
        <section className="space-y-3">
          <div className="flex items-end justify-between">
            <h2 className="text-xl font-bold tracking-tight text-[var(--text-primary)]">
              Continue listening
            </h2>
            <Link href="/library?tab=recent" className="text-xs font-bold text-[var(--accent-text)] hover:underline">
              Show all
            </Link>
          </div>
          <div className="no-scrollbar flex gap-3 overflow-x-auto pb-1">
            {historyTracks.slice(0, 12).map((track) => (
              <div key={track.id} className="w-40 shrink-0 sm:w-44">
                <MusicCard track={track} queue={historyTracks} />
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Trending Now in Selected Language */}
      <section className="space-y-3">
        <div className="flex items-end justify-between">
          <div>
            <h2 className="text-xl font-extrabold tracking-tight text-[var(--text-primary)] sm:text-2xl">
              Trending in {activeLang?.name ?? defaultLanguage.toUpperCase()}
            </h2>
            <p className="text-xs text-[var(--text-secondary)]">
              Popular full tracks matching your selected language
            </p>
          </div>
          <Link href="/languages" className="text-xs font-bold text-[var(--accent-text)] hover:underline">
            Switch language
          </Link>
        </div>

        {trendingQ.isLoading ? (
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-5">
            {Array.from({ length: 5 }).map((_, i) => (
              <CardSkeleton key={i} />
            ))}
          </div>
        ) : trending.length > 0 ? (
          <div className="no-scrollbar flex gap-3 overflow-x-auto pb-1">
            {trending.slice(0, 18).map((track) => (
              <div key={track.id} className="w-40 shrink-0 sm:w-44">
                <MusicCard track={track} queue={trending} />
              </div>
            ))}
          </div>
        ) : (
          <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-card)]/50 px-5 py-8 text-center text-xs text-[var(--text-secondary)]">
            No songs loaded yet. Explore{" "}
            <Link href="/explore#genres" className="font-semibold text-[var(--accent-text)] hover:underline">
              Genres &amp; Moods
            </Link>{" "}
            or{" "}
            <Link href="/languages" className="font-semibold text-[var(--accent-text)] hover:underline">
              Languages
            </Link>
            .
          </div>
        )}
      </section>

      {/* Popular Albums */}
      {albums.length > 0 && (
        <section className="space-y-3">
          <div className="flex items-end justify-between">
            <div>
              <h2 className="text-xl font-extrabold tracking-tight text-[var(--text-primary)] sm:text-2xl">
                Popular Albums
              </h2>
              <p className="text-xs text-[var(--text-secondary)]">
                Full album collections ready to play
              </p>
            </div>
            <Link href="/browse/az" className="text-xs font-bold text-[var(--accent-text)] hover:underline">
              Show all
            </Link>
          </div>
          <div className="no-scrollbar flex gap-3 overflow-x-auto pb-1">
            {albums.slice(0, 16).map((album) => (
              <div key={album.id} className="w-36 shrink-0 sm:w-44">
                <AlbumCard album={album} />
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Open Audio · Background-Ready Tracks */}
      {audiusTracks.length > 0 && (
        <section className="space-y-3">
          <div className="flex items-end justify-between">
            <div>
              <h2 className="flex items-center gap-2 text-xl font-bold tracking-tight text-[var(--text-primary)]">
                <Headphones className="h-5 w-5 text-[var(--accent-text)]" />
                Open Audio · Background Ready
              </h2>
              <p className="text-xs text-[var(--text-secondary)]">
                Full-length HTML5 audio that keeps playing on lock screen
              </p>
            </div>
            <Link href="/discover" className="text-xs font-bold text-[var(--accent-text)] hover:underline">
              Discover more
            </Link>
          </div>
          <div className="no-scrollbar flex gap-3 overflow-x-auto pb-1">
            {audiusTracks.slice(0, 14).map((track) => (
              <div key={track.id} className="w-40 shrink-0 sm:w-44">
                <MusicCard track={track} queue={audiusTracks} />
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Made For You */}
      {playlists.length > 0 && (
        <section className="space-y-3">
          <div className="flex items-end justify-between">
            <h2 className="text-xl font-bold tracking-tight text-[var(--text-primary)]">
              Made For You
            </h2>
            <Link href="/discover" className="text-xs font-bold text-[var(--accent-text)] hover:underline">
              Show all
            </Link>
          </div>
          <div className="no-scrollbar flex gap-3 overflow-x-auto pb-1">
            {playlists.slice(0, 12).map((pl) => (
              <div key={pl.id} className="w-40 shrink-0 sm:w-44">
                <PlaylistCard playlist={pl} />
              </div>
            ))}
          </div>
        </section>
      )}

      {/* New Releases */}
      {newReleases.length > 0 && (
        <section className="space-y-3">
          <div className="flex items-end justify-between">
            <h2 className="text-xl font-bold tracking-tight text-[var(--text-primary)]">
              New Releases
            </h2>
            <Link
              href="/discover#new-releases"
              className="text-xs font-bold text-[var(--accent-text)] hover:underline"
            >
              Show all
            </Link>
          </div>
          <div className="no-scrollbar flex gap-3 overflow-x-auto pb-1">
            {newReleases.slice(0, 18).map((track) => (
              <div key={track.id} className="w-40 shrink-0 sm:w-44">
                <MusicCard track={track} queue={newReleases} />
              </div>
            ))}
          </div>
        </section>
      )}

      {artists.length > 0 && (
        <section className="space-y-3">
          <h2 className="text-xl font-bold tracking-tight text-[var(--text-primary)]">
            Top Artists
          </h2>
          <div className="no-scrollbar flex gap-3 overflow-x-auto pb-1">
            {artists.slice(0, 16).map((artist) => (
              <div key={artist.id} className="w-36 shrink-0 sm:w-44">
                <ArtistCard artist={artist} />
              </div>
            ))}
          </div>
        </section>
      )}

      {chartsQ.isLoading ? (
        <div className="space-y-2 rounded-2xl bg-[var(--bg-card)] p-3">
          {Array.from({ length: 3 }).map((_, i) => (
            <TrackRowSkeleton key={i} />
          ))}
        </div>
      ) : charts.length > 0 ? (
        <section className="space-y-3">
          <div className="flex items-end justify-between">
            <h2 className="text-xl font-bold tracking-tight text-[var(--text-primary)]">
              Global Top Charts
            </h2>
            <Link href="/charts" className="text-xs font-bold text-[var(--accent-text)] hover:underline">
              View Top 50
            </Link>
          </div>
          <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-card)]/75 p-2 sm:p-3">
            {charts.slice(0, 6).map((track, idx) => (
              <TrackRow key={track.id} track={track} index={idx} queue={charts} />
            ))}
          </div>
        </section>
      ) : null}

      {/* Live Radio Stations */}
      {radioStations.length > 0 && (
        <section className="space-y-3">
          <div className="flex items-end justify-between">
            <h2 className="flex items-center gap-2 text-xl font-bold tracking-tight text-[var(--text-primary)]">
              <Radio className="h-5 w-5 text-[var(--accent-text)]" />
              Live Radio Stations
            </h2>
            <Link href="/radio" className="text-xs font-bold text-[var(--accent-text)] hover:underline">
              All stations
            </Link>
          </div>
          <div className="no-scrollbar flex gap-3 overflow-x-auto pb-1">
            {radioStations.slice(0, 12).map((station) => (
              <div key={station.id} className="w-40 shrink-0 sm:w-44">
                <MusicCard track={station} queue={radioStations} />
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Mood & Genre Collections */}
      <section className="space-y-3">
        <div className="flex items-end justify-between">
          <h2 className="text-xl font-bold tracking-tight text-[var(--text-primary)]">
            Mood &amp; Genre Collections
          </h2>
          <Link href="/explore#genres" className="text-xs font-bold text-[var(--accent-text)] hover:underline">
            Browse all
          </Link>
        </div>
        <GenreSection />
      </section>
    </div>
  );
}
