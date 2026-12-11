"use client";

import React, { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { AudioLines, Play, Shuffle } from "lucide-react";
import { musicApi } from "@/lib/api";
import { usePlayer } from "@/context/PlayerContext";
import { TrackRow } from "@/components/TrackRow";
import { ArtistCard } from "@/components/ArtistCard";
import { AlbumCard } from "@/components/AlbumCard";
import { ApiStatusBanner } from "@/components/ApiStatusBanner";

const LETTERS = "ABCDEFGHIJKLMNOPQRSTUVWXYZ#".split("");

export default function AzBrowsePage() {
  const [letter, setLetter] = useState("A");
  const [entity, setEntity] = useState<"songs" | "artists" | "albums">("songs");
  const { playTrackList } = usePlayer();

  const songsQ = useQuery({
    queryKey: ["az", "songs", letter],
    queryFn: () => musicApi.getSongs({ letter }),
    enabled: entity === "songs",
  });

  const artistsQ = useQuery({
    queryKey: ["az", "artists", letter],
    queryFn: () => musicApi.getArtists({ letter }),
    enabled: entity === "artists",
  });

  const albumsQ = useQuery({
    queryKey: ["az", "albums", letter],
    queryFn: () => musicApi.getAlbums({ letter }),
    enabled: entity === "albums",
  });

  const songs = songsQ.data?.data ?? [];
  const artists = artistsQ.data?.data ?? [];
  const albums = albumsQ.data?.data ?? [];
  const isError = songsQ.isError || artistsQ.isError || albumsQ.isError;

  return (
    <div className="space-y-8">
      <div className="hero-surface rounded-2xl border border-[var(--border-subtle)] p-6 shadow-[var(--card-shadow)] sm:p-8">
        <div className="flex flex-col justify-between gap-6 sm:flex-row sm:items-end">
          <div className="space-y-2">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-[var(--accent-soft)] px-3 py-1 text-xs font-bold uppercase tracking-wider text-[var(--accent-text)]">
              <AudioLines className="h-3.5 w-3.5" />
              Catalogue Directory
            </span>
            <h1 className="text-3xl font-extrabold tracking-tight text-[var(--hero-text)] sm:text-5xl">
              A–Z Index
            </h1>
            <p className="max-w-xl text-xs text-[var(--hero-subtext)] sm:text-sm">
              Browse tracks, artists, and albums alphabetically and launch instant playback.
            </p>
          </div>
          {entity === "songs" && (
            <div className="flex shrink-0 items-center gap-3">
              <button
                onClick={() => playTrackList(songs, 0, false)}
                disabled={songs.length === 0}
                className="inline-flex items-center gap-2 rounded-full bg-[#1ED760] px-5 py-2.5 text-sm font-bold text-black transition-transform hover:scale-105 disabled:opacity-40"
              >
                <Play className="h-4 w-4 fill-current" />
                Play {letter} Songs
              </button>
              <button
                onClick={() => playTrackList(songs, 0, true)}
                disabled={songs.length === 0}
                className="inline-flex items-center gap-2 rounded-full border border-[var(--hero-btn-border)] bg-[var(--hero-btn-bg)] px-5 py-2.5 text-sm font-bold text-[var(--hero-text)] transition-colors hover:bg-[var(--hero-btn-hover)] disabled:opacity-40"
              >
                <Shuffle className="h-4 w-4 text-[var(--accent-text)]" />
                Shuffle
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Entity Switch */}
      <div className="flex gap-2">
        {(["songs", "artists", "albums"] as const).map((tab) => (
          <button
            key={tab}
            onClick={() => setEntity(tab)}
            className={`rounded-full px-4 py-2 text-xs font-semibold capitalize ${
              entity === tab
                ? "bg-[#1ED760] text-black"
                : "glass-card text-[var(--text-secondary)]"
            }`}
          >
            {tab}
          </button>
        ))}
      </div>

      {/* A-Z Letters */}
      <div className="flex flex-wrap gap-1.5">
        {LETTERS.map((l) => (
          <button
            key={l}
            onClick={() => setLetter(l)}
            className={`flex h-9 w-9 items-center justify-center rounded-xl text-xs font-bold transition-all ${
              letter === l
                ? "bg-[#1ED760] text-black shadow-md"
                : "glass-card text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
            }`}
          >
            {l}
          </button>
        ))}
      </div>

      {isError && <ApiStatusBanner isError error={songsQ.error || artistsQ.error || albumsQ.error} />}

      {entity === "songs" &&
        !songsQ.isError &&
        (songs.length > 0 ? (
          <div className="glass-card rounded-2xl p-2">
            {songs.map((track, idx) => (
              <TrackRow key={track.id} track={track} index={idx} queue={songs} />
            ))}
          </div>
        ) : (
          <ApiStatusBanner isEmpty emptyTitle={`No songs starting with "${letter}"`} />
        ))}

      {entity === "artists" &&
        !artistsQ.isError &&
        (artists.length > 0 ? (
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-5">
            {artists.map((ar) => (
              <ArtistCard key={ar.id} artist={ar} />
            ))}
          </div>
        ) : (
          <ApiStatusBanner isEmpty emptyTitle={`No artists starting with "${letter}"`} />
        ))}

      {entity === "albums" &&
        !albumsQ.isError &&
        (albums.length > 0 ? (
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-5">
            {albums.map((al) => (
              <AlbumCard key={al.id} album={al} />
            ))}
          </div>
        ) : (
          <ApiStatusBanner isEmpty emptyTitle={`No albums starting with "${letter}"`} />
        ))}
    </div>
  );
}
