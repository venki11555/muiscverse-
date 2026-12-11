"use client";

import React, { Suspense, useEffect, useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import {
  Disc3,
  Download,
  Heart,
  History,
  Library,
  Link2,
  ListMusic,
  Play,
  Plus,
  Users,
} from "lucide-react";
import { usePlayer } from "@/context/PlayerContext";
import { TrackRow } from "@/components/TrackRow";
import { PlaylistCard } from "@/components/PlaylistCard";
import { ArtistCard } from "@/components/ArtistCard";
import { AlbumCard } from "@/components/AlbumCard";

type LibraryTab = "playlists" | "liked" | "albums" | "artists" | "recent" | "downloaded";

function LibraryContent() {
  const searchParams = useSearchParams();
  const rawTab = searchParams.get("tab");
  const normalizedTab: LibraryTab | null =
    rawTab === "saved" ? "downloaded" : (rawTab as LibraryTab | null);
  const [activeTab, setActiveTab] = useState<LibraryTab>(normalizedTab ?? "playlists");

  useEffect(() => {
    if (
      normalizedTab &&
      ["playlists", "liked", "albums", "artists", "recent", "downloaded"].includes(normalizedTab)
    ) {
      setActiveTab(normalizedTab);
    }
  }, [normalizedTab]);

  const {
    userPlaylists,
    savedPlaylists,
    savedAlbums,
    likedTracks,
    followedArtists,
    historyTracks,
    downloadedTracks,
    setCreatePlaylistOpen,
    setImportLinkOpen,
    playTrackList,
  } = usePlayer();

  const mergedPlaylists = useMemo(() => {
    const map = new Map<number, (typeof userPlaylists)[0]>();
    [...savedPlaylists, ...userPlaylists].forEach((p) => map.set(p.id, p));
    return Array.from(map.values());
  }, [savedPlaylists, userPlaylists]);

  const tabs: { id: LibraryTab; label: string; icon: React.ElementType; count: number }[] = [
    { id: "playlists", label: "Playlists", icon: ListMusic, count: mergedPlaylists.length },
    { id: "liked", label: "Liked Songs", icon: Heart, count: likedTracks.length },
    { id: "albums", label: "Saved Albums", icon: Disc3, count: savedAlbums.length },
    { id: "artists", label: "Followed Artists", icon: Users, count: followedArtists.length },
    { id: "recent", label: "Recently Played", icon: History, count: historyTracks.length },
    { id: "downloaded", label: "Downloaded Music", icon: Download, count: downloadedTracks.length },
  ];

  return (
    <div className="space-y-8 pb-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <p className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-widest text-[var(--accent-text)]">
            <Library className="h-3.5 w-3.5" />
            Personal Collection
          </p>
          <h1 className="mt-1 text-3xl font-extrabold tracking-tight text-[var(--text-primary)] sm:text-4xl">
            Your Library
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-2 self-start sm:self-auto">
          <button
            onClick={() => setImportLinkOpen(true, null)}
            className="inline-flex items-center gap-2 rounded-full border border-[#1ED760]/45 bg-[var(--accent-soft)] px-4 py-2.5 text-xs font-bold text-[var(--accent-text)] transition-colors hover:bg-[#1ED760]/20"
          >
            <Link2 className="h-4 w-4" />
            Import YT / Spotify Link
          </button>
          <button
            onClick={() => setCreatePlaylistOpen(true)}
            className="inline-flex items-center gap-2 rounded-full bg-[var(--contrast-btn-bg)] px-5 py-2.5 text-xs font-bold text-[var(--contrast-btn-text)] shadow-sm transition-transform hover:scale-105"
          >
            <Plus className="h-4 w-4" />
            New Playlist
          </button>
        </div>
      </div>

      <div className="no-scrollbar flex gap-2 overflow-x-auto pb-1">
        {tabs.map((tab) => {
          const Icon = tab.icon;
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`inline-flex shrink-0 items-center gap-2 rounded-full px-4 py-2 text-xs font-bold transition-all ${
                active
                  ? "bg-[#1ED760] text-black"
                  : "bg-[var(--bg-card)] text-[var(--text-secondary)] hover:bg-[var(--bg-card-hover)] hover:text-[var(--text-primary)]"
              }`}
            >
              <Icon className="h-3.5 w-3.5" />
              <span>{tab.label}</span>
              <span className="rounded-full bg-black/20 px-1.5 py-0.5 text-[10px]">
                {tab.count}
              </span>
            </button>
          );
        })}
      </div>

      {activeTab === "playlists" &&
        (mergedPlaylists.length > 0 ? (
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
            {mergedPlaylists.map((pl) => (
              <PlaylistCard key={pl.id} playlist={pl} />
            ))}
          </div>
        ) : (
          <EmptyState text="No playlists saved or created yet." />
        ))}

      {activeTab === "liked" &&
        (likedTracks.length > 0 ? (
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <p className="text-sm font-medium text-[var(--text-secondary)]">
                {likedTracks.length} liked songs saved in this browser
              </p>
              <button
                onClick={() => playTrackList(likedTracks, 0, false)}
                className="inline-flex items-center gap-2 rounded-full bg-[#1ED760] px-4 py-2 text-xs font-bold text-black hover:scale-105 transition-transform"
              >
                <Play className="h-3.5 w-3.5 fill-current" />
                Play All
              </button>
            </div>
            <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-2 sm:p-3">
              {likedTracks.map((track, idx) => (
                <TrackRow key={track.id} track={track} index={idx} queue={likedTracks} />
              ))}
            </div>
          </div>
        ) : (
          <EmptyState text="No liked songs yet. Tap the heart icon on any track to save it here." />
        ))}

      {activeTab === "albums" &&
        (savedAlbums.length > 0 ? (
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
            {savedAlbums.map((album) => (
              <AlbumCard key={album.id} album={album} />
            ))}
          </div>
        ) : (
          <EmptyState text="No saved albums yet. Open any album and click Save to Library." />
        ))}

      {activeTab === "artists" &&
        (followedArtists.length > 0 ? (
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-5">
            {followedArtists.map((ar) => (
              <ArtistCard key={ar.id} artist={ar} />
            ))}
          </div>
        ) : (
          <EmptyState text="No followed artists yet. Open any artist page and click Follow." />
        ))}

      {activeTab === "recent" &&
        (historyTracks.length > 0 ? (
          <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-2 sm:p-3">
            {historyTracks.map((track, idx) => (
              <TrackRow key={`${track.id}-${idx}`} track={track} index={idx} queue={historyTracks} />
            ))}
          </div>
        ) : (
          <EmptyState text="No recently played tracks yet." />
        ))}

      {activeTab === "downloaded" &&
        (downloadedTracks.length > 0 ? (
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <p className="text-sm font-medium text-[var(--text-secondary)]">
                {downloadedTracks.length} tracks saved to your local browser queue
              </p>
              <button
                onClick={() => playTrackList(downloadedTracks, 0, false)}
                className="inline-flex items-center gap-2 rounded-full bg-[#1ED760] px-4 py-2 text-xs font-bold text-black hover:scale-105 transition-transform"
              >
                <Play className="h-3.5 w-3.5 fill-current" />
                Play Offline Queue
              </button>
            </div>
            <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-2 sm:p-3">
              {downloadedTracks.map((track, idx) => (
                <TrackRow key={track.id} track={track} index={idx} queue={downloadedTracks} />
              ))}
            </div>
          </div>
        ) : (
          <EmptyState text="No tracks saved offline yet. Click the download icon on the player bar to bookmark tracks here." />
        ))}
    </div>
  );
}

function EmptyState({ text }: { text: string }) {
  return (
    <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-card)] px-6 py-14 text-center text-sm text-[var(--text-secondary)]">
      {text}
    </div>
  );
}

export default function LibraryPage() {
  return (
    <Suspense fallback={<div className="p-6 text-sm text-[var(--text-secondary)]">Loading...</div>}>
      <LibraryContent />
    </Suspense>
  );
}
