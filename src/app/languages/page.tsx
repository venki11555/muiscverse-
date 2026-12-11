"use client";

import React, { Suspense, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import { Globe2, Languages, Play, Shuffle } from "lucide-react";
import { musicApi } from "@/lib/api";
import { TrackRow } from "@/components/TrackRow";
import { ArtistCard } from "@/components/ArtistCard";
import { AlbumCard } from "@/components/AlbumCard";
import { ApiStatusBanner } from "@/components/ApiStatusBanner";
import { usePlayer } from "@/context/PlayerContext";

function LanguagesContent() {
  const searchParams = useSearchParams();
  const initialCode = searchParams.get("code") ?? "";
  const [selectedCode, setSelectedCode] = useState(initialCode);
  const { defaultLanguage, changeDefaultLanguage, playTrackList } = usePlayer();

  const langsQ = useQuery({ queryKey: ["languages"], queryFn: () => musicApi.getLanguages() });
  const languages = langsQ.data?.data ?? [];

  useEffect(() => {
    if (!selectedCode && languages.length > 0) setSelectedCode(defaultLanguage || languages[0].iso_code);
  }, [selectedCode, languages, defaultLanguage]);

  useEffect(() => {
    if (initialCode && initialCode !== defaultLanguage) changeDefaultLanguage(initialCode);
  }, [initialCode, defaultLanguage, changeDefaultLanguage]);

  const songsQ = useQuery({
    queryKey: ["language", selectedCode, "songs"],
    queryFn: () => musicApi.getLanguageSongs(selectedCode),
    enabled: Boolean(selectedCode),
  });

  const artistsQ = useQuery({
    queryKey: ["language", selectedCode, "artists"],
    queryFn: () => musicApi.getLanguageArtists(selectedCode),
    enabled: Boolean(selectedCode),
  });

  const albumsQ = useQuery({
    queryKey: ["language", selectedCode, "albums"],
    queryFn: () => musicApi.getLanguageAlbums(selectedCode),
    enabled: Boolean(selectedCode),
  });

  const songs = songsQ.data?.data ?? [];
  const artists = artistsQ.data?.data ?? [];
  const albums = albumsQ.data?.data ?? [];

  return (
    <div className="space-y-8">
      <div className="hero-surface rounded-2xl border border-[var(--border-subtle)] p-6 shadow-[var(--card-shadow)] sm:p-8">
        <div className="flex flex-col justify-between gap-6 sm:flex-row sm:items-end">
          <div className="space-y-2">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-[var(--accent-soft)] px-3 py-1 text-xs font-bold uppercase tracking-wider text-[var(--accent-text)]">
              <Languages className="h-3.5 w-3.5" />
              Multilingual Catalogue
            </span>
            <h1 className="text-3xl font-extrabold tracking-tight text-[var(--hero-text)] sm:text-5xl">
              Global Languages
            </h1>
            <p className="max-w-xl text-xs text-[var(--hero-subtext)] sm:text-sm">
              Pick a language scene to filter tracks, albums, and artists or set it as your profile language.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <button
              onClick={() => playTrackList(songs, 0, false)}
              disabled={songs.length === 0}
              className="inline-flex items-center gap-2 rounded-full bg-[#1ED760] px-5 py-2.5 text-sm font-bold text-black transition-transform hover:scale-105 disabled:opacity-40"
            >
              <Play className="h-4 w-4 fill-current" />
              Play {languages.find((l) => l.iso_code === selectedCode)?.name || "Songs"}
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
        </div>
      </div>

      {langsQ.isError && <ApiStatusBanner isError error={langsQ.error} />}

      {languages.length > 0 && (
        <div className="flex flex-wrap gap-2">
          {languages.map((lang) => (
            <button
              key={lang.iso_code}
              onClick={() => setSelectedCode(lang.iso_code)}
              className={`rounded-full px-4 py-2 text-xs font-semibold transition-all ${
                selectedCode === lang.iso_code
                  ? "bg-[#1ED760] text-black shadow-md"
                  : "bg-[var(--bg-card)] text-[var(--text-secondary)] hover:bg-[var(--bg-card-hover)] hover:text-[var(--text-primary)]"
              }`}
            >
              {lang.native_name} · {lang.name} ({lang.iso_code})
            </button>
          ))}
        </div>
      )}

      {selectedCode && selectedCode !== defaultLanguage && (
        <button
          onClick={() => changeDefaultLanguage(selectedCode)}
          className="rounded-full bg-[#1ED760] px-4 py-2 text-sm font-bold text-black"
        >
          Set {languages.find((lang) => lang.iso_code === selectedCode)?.name} as default language
        </button>
      )}

      {selectedCode && (
        <div className="space-y-8">
          <section className="space-y-3">
            <h2 className="text-xl font-bold">Songs</h2>
            {songs.length > 0 ? (
              <div className="glass-card rounded-2xl p-2">
                {songs.map((track, idx) => (
                  <TrackRow key={track.id} track={track} index={idx} queue={songs} />
                ))}
              </div>
            ) : (
              <ApiStatusBanner
                isEmpty
                emptyTitle={`No licensed songs in "${selectedCode}" yet`}
                languageCode={selectedCode}
                defaultQuery={`${
                  languages.find((l) => l.iso_code === selectedCode)?.name ?? ""
                } music`.trim()}
              />
            )}
          </section>

          {artists.length > 0 && (
            <section className="space-y-3">
              <h2 className="text-xl font-bold">Artists</h2>
              <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-5">
                {artists.map((artist) => (
                  <ArtistCard key={artist.id} artist={artist} />
                ))}
              </div>
            </section>
          )}

          {albums.length > 0 && (
            <section className="space-y-3">
              <h2 className="text-xl font-bold">Albums</h2>
              <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-5">
                {albums.map((album) => (
                  <AlbumCard key={album.id} album={album} />
                ))}
              </div>
            </section>
          )}
        </div>
      )}
    </div>
  );
}

export default function LanguagesPage() {
  return (
    <Suspense fallback={<div className="p-6 text-sm text-[var(--text-secondary)]">Loading...</div>}>
      <LanguagesContent />
    </Suspense>
  );
}
