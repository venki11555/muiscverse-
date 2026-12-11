"use client";

import { Suspense, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import { Clock, Pause, Play, Search as SearchIcon, X } from "lucide-react";
import { musicApi } from "@/lib/api";
import { usePlayer } from "@/context/PlayerContext";
import { SearchBar } from "@/components/SearchBar";
import { TrackRow } from "@/components/TrackRow";
import { AlbumCard } from "@/components/AlbumCard";
import { ArtistCard } from "@/components/ArtistCard";
import { PlaylistCard } from "@/components/PlaylistCard";
import { GenreSection } from "@/components/GenreSection";
import { ApiStatusBanner } from "@/components/ApiStatusBanner";
import { ArtworkImage } from "@/components/ArtworkImage";

function SearchContent() {
  const searchParams = useSearchParams();
  const initialQ = searchParams.get("q") ?? "";
  const [query, setQuery] = useState(initialQ);
  const [debouncedQuery, setDebouncedQuery] = useState(initialQ);
  const {
    recentSearches,
    clearRecentSearches,
    currentTrack,
    isPlaying,
    playTrack,
    togglePlay,
    defaultLanguage,
    changeDefaultLanguage,
  } = usePlayer();
  const selectedLang = defaultLanguage;

  useEffect(() => {
    const q = searchParams.get("q");
    if (q !== null) {
      setQuery(q);
      setDebouncedQuery(q);
    }
  }, [searchParams]);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setDebouncedQuery(query.trim());
    }, 320);
    return () => window.clearTimeout(timer);
  }, [query]);

  const languagesQ = useQuery({ queryKey: ["languages"], queryFn: () => musicApi.getLanguages() });
  const trendingQ = useQuery({
    queryKey: ["songs", "trending", selectedLang],
    queryFn: () => selectedLang ? musicApi.getLanguageSongs(selectedLang) : musicApi.getTrendingSongs(),
    enabled: !debouncedQuery,
  });

  const searchQ = useQuery({
    queryKey: ["search", debouncedQuery, selectedLang],
    queryFn: () => musicApi.search(debouncedQuery, selectedLang || undefined),
    enabled: debouncedQuery.length > 0,
  });

  const results = searchQ.data?.data;
  const topSong = results?.songs?.[0];
  const hasResults = Boolean(
    results &&
      (results.songs.length > 0 ||
        results.artists.length > 0 ||
        results.albums.length > 0 ||
        (results.playlists?.length ?? 0) > 0)
  );

  return (
    <div className="space-y-8">
      <div className="space-y-4">
        <h1 className="text-3xl font-extrabold tracking-tight text-[var(--text-primary)]">Search</h1>
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
          <div className="max-w-2xl flex-1">
            <SearchBar
              value={query}
              onChange={(val) => setQuery(val)}
              placeholder="What do you want to play?"
            />
          </div>
          <select
            value={selectedLang}
            onChange={(e) => changeDefaultLanguage(e.target.value)}
            aria-label="Filter by language"
            className="h-12 rounded-full border border-[var(--border-subtle)] bg-[var(--bg-card)] px-4 text-xs font-bold text-[var(--text-primary)] transition-colors hover:bg-[var(--bg-card-hover)] focus:border-[#1ED760] focus:outline-none"
          >
            {(languagesQ.data?.data ?? []).map((lang) => (
              <option key={lang.iso_code} value={lang.iso_code}>
                {lang.name}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Browse all state when no query entered */}
      {!query.trim() && (
        <div className="space-y-8">
          {recentSearches.length > 0 && (
            <section className="space-y-3">
              <div className="flex items-center justify-between">
                <h2 className="flex items-center gap-2 text-base font-bold text-[var(--text-primary)]">
                  <Clock className="h-4 w-4 text-[var(--accent-text)]" />
                  Recent searches
                </h2>
                <button
                  onClick={clearRecentSearches}
                  className="inline-flex items-center gap-1 text-xs text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                >
                  <X className="h-3.5 w-3.5" />
                  Clear
                </button>
              </div>
              <div className="flex flex-wrap gap-2">
                {recentSearches.map((item) => (
                  <button
                    key={item}
                    onClick={() => setQuery(item)}
                    className="rounded-full border border-[var(--border-subtle)] bg-[var(--bg-card)] px-4 py-1.5 text-xs font-semibold text-[var(--text-primary)] transition-colors hover:bg-[var(--bg-card-hover)]"
                  >
                    {item}
                  </button>
                ))}
              </div>
            </section>
          )}

          <section className="space-y-4">
            <h2 className="text-xl font-bold text-[var(--text-primary)]">Browse all</h2>
            <GenreSection />
          </section>

          {(trendingQ.data?.data ?? []).length > 0 && (
            <section className="space-y-3">
              <h2 className="text-xl font-bold text-[var(--text-primary)]">Trending tracks</h2>
              <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-2">
                {(trendingQ.data?.data ?? []).slice(0, 10).map((track, idx) => (
                  <TrackRow
                    key={track.id}
                    track={track}
                    index={idx}
                    queue={trendingQ.data?.data ?? []}
                  />
                ))}
              </div>
            </section>
          )}
        </div>
      )}

      {searchQ.isError && <ApiStatusBanner isError error={searchQ.error} />}

      {query.trim() && (searchQ.isLoading || query.trim() !== debouncedQuery) && (
        <p className="text-sm text-[var(--text-secondary)]">Searching...</p>
      )}

      {debouncedQuery &&
        query.trim() === debouncedQuery &&
        !searchQ.isLoading &&
        !searchQ.isError &&
        !hasResults && (
        <div className="flex flex-col items-center justify-center rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-card)] px-6 py-16 text-center">
          <SearchIcon className="h-10 w-10 text-[var(--text-muted)]" />
          <h2 className="mt-4 text-lg font-bold text-[var(--text-primary)]">
            No results found for &ldquo;{query}&rdquo;
          </h2>
          <p className="mt-1 text-sm text-[var(--text-secondary)]">
            Please make sure your words are spelled correctly, or use fewer or different keywords.
          </p>
        </div>
      )}

      {/* Search results from playable music sources */}
      {hasResults && (
        <div className="space-y-8">
          {results && results.songs.length > 0 && (
            <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
              {topSong && (
                <section className="space-y-3 lg:col-span-5">
                  <h2 className="text-xl font-bold text-[var(--text-primary)]">Top result</h2>
                  <div
                    onClick={() =>
                      currentTrack?.id === topSong.id
                        ? togglePlay()
                        : playTrack(topSong, results.songs)
                    }
                    className="group relative flex cursor-pointer flex-col justify-between rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-5 transition-colors hover:bg-[var(--bg-card-hover)]"
                  >
                    <div className="h-24 w-24 overflow-hidden rounded-md shadow-xl">
                      <ArtworkImage
                        src={topSong.artwork_path}
                        alt={topSong.title}
                        className="h-full w-full"
                      />
                    </div>
                    <div className="mt-4">
                      <p className="truncate text-2xl font-extrabold text-[var(--text-primary)]">
                        {topSong.title}
                      </p>
                      <p className="mt-1 text-xs font-semibold text-[var(--text-secondary)]">
                        Song ·{" "}
                        <span className="text-[var(--text-primary)]">
                          {topSong.primary_artist?.name ?? "Artist"}
                        </span>
                      </p>
                    </div>
                    <button
                      aria-label="Play top result"
                      className="absolute bottom-5 right-5 flex h-12 w-12 items-center justify-center rounded-full bg-[#1ED760] text-black shadow-xl transition-transform hover:scale-105"
                    >
                      {currentTrack?.id === topSong.id && isPlaying ? (
                        <Pause className="h-5 w-5 fill-current" />
                      ) : (
                        <Play className="ml-0.5 h-5 w-5 fill-current" />
                      )}
                    </button>
                  </div>
                </section>
              )}

              <section className="space-y-3 lg:col-span-7">
                <h2 className="text-xl font-bold text-[var(--text-primary)]">Songs</h2>
                <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-2">
                  {results.songs.map((track, idx) => (
                    <TrackRow key={track.id} track={track} index={idx} queue={results.songs} />
                  ))}
                </div>
              </section>
            </div>
          )}

          {results && results.albums.length > 0 && (
            <section className="space-y-3">
              <h2 className="text-xl font-bold text-[var(--text-primary)]">Albums</h2>
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
                {results.albums.slice(0, 10).map((album) => (
                  <AlbumCard key={album.id} album={album} />
                ))}
              </div>
            </section>
          )}

          {results && results.artists.length > 0 && (
            <section className="space-y-3">
              <h2 className="text-xl font-bold text-[var(--text-primary)]">Artists</h2>
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
                {results.artists.slice(0, 10).map((artist) => (
                  <ArtistCard key={artist.id} artist={artist} />
                ))}
              </div>
            </section>
          )}

          {results && results.playlists && results.playlists.length > 0 && (
            <section className="space-y-3">
              <h2 className="text-xl font-bold text-[var(--text-primary)]">Playlists</h2>
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
                {results.playlists.slice(0, 10).map((pl) => (
                  <PlaylistCard key={pl.id} playlist={pl} />
                ))}
              </div>
            </section>
          )}


        </div>
      )}
    </div>
  );
}

export default function SearchPage() {
  return (
    <Suspense fallback={<div className="p-6 text-sm text-[var(--text-secondary)]">Loading...</div>}>
      <SearchContent />
    </Suspense>
  );
}
