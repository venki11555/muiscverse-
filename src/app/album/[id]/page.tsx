"use client";

import React from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import { Check, Heart, Play, Share2, Shuffle } from "lucide-react";
import { musicApi } from "@/lib/api";
import { usePlayer } from "@/context/PlayerContext";
import { formatTotalDuration } from "@/lib/format";
import { ArtworkImage } from "@/components/ArtworkImage";
import { TrackRow } from "@/components/TrackRow";
import { CardSkeleton, TrackRowSkeleton } from "@/components/LoadingSkeleton";
import { ApiStatusBanner } from "@/components/ApiStatusBanner";

export default function AlbumDetailsPage() {
  const { id } = useParams<{ id: string }>();
  const { playTrackList, savedAlbumIds, toggleSaveAlbum, showToast } = usePlayer();

  const albumQ = useQuery({ queryKey: ["album", id], queryFn: () => musicApi.getAlbum(id) });
  const songsQ = useQuery({ queryKey: ["album", id, "songs"], queryFn: () => musicApi.getAlbumSongs(id) });

  if (albumQ.isLoading) {
    return (
      <div className="space-y-6">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <CardSkeleton />
        </div>
        <div className="space-y-2 rounded-2xl bg-[var(--bg-card)] p-4">
          {Array.from({ length: 6 }).map((_, i) => (
            <TrackRowSkeleton key={i} />
          ))}
        </div>
      </div>
    );
  }

  if (albumQ.isError || !albumQ.data?.data) {
    return (
      <ApiStatusBanner
        isError={albumQ.isError}
        error={albumQ.error}
        isEmpty
        emptyTitle="Album not found"
      />
    );
  }

  const album = albumQ.data.data;
  const tracks = songsQ.data?.data ?? [];
  const totalSeconds = tracks.reduce((acc, t) => acc + t.duration_seconds, 0);
  const primaryArtist = album.artists?.[0];
  const isSaved = savedAlbumIds.includes(album.id);
  const releaseYear = album.release_date ? album.release_date.slice(0, 4) : null;

  const handleShare = async () => {
    const shareUrl = typeof window !== "undefined" ? window.location.href : "";
    try {
      await navigator.clipboard.writeText(shareUrl);
      showToast("Album link copied to clipboard", "success");
    } catch {
      showToast(`Share "${album.title}"`, "info");
    }
  };

  return (
    <div className="space-y-8 pb-6">
      <div className="hero-surface flex flex-col gap-6 rounded-2xl border border-[var(--border-subtle)] p-6 shadow-[var(--card-shadow)] sm:flex-row sm:items-end sm:p-8">
        <div className="h-44 w-44 shrink-0 overflow-hidden rounded-xl shadow-2xl sm:h-52 sm:w-52">
          <ArtworkImage src={album.artwork_path} alt={album.title} className="h-full w-full" />
        </div>

        <div className="flex-1 space-y-3">
          <span className="text-xs font-bold uppercase tracking-widest text-[var(--accent-text)]">
            Album · {album.language?.name ?? "Global"}
          </span>
          <h1 className="text-3xl font-extrabold tracking-tight text-[var(--hero-text)] sm:text-5xl">
            {album.title}
          </h1>
          {album.description && (
            <p className="max-w-2xl text-sm text-[var(--hero-subtext)]">{album.description}</p>
          )}
          <p className="text-xs font-medium text-[var(--hero-subtext)]">
            {primaryArtist && (
              <Link
                href={`/artist/${encodeURIComponent(primaryArtist.slug || String(primaryArtist.id))}`}
                className="font-bold text-[var(--hero-text)] hover:underline"
              >
                {primaryArtist.name}
              </Link>
            )}
            {releaseYear ? ` · ${releaseYear}` : ""} · {tracks.length} songs ·{" "}
            {formatTotalDuration(totalSeconds)}
          </p>

          <div className="flex flex-wrap items-center gap-3 pt-2">
            <button
              onClick={() => playTrackList(tracks, 0, false)}
              disabled={tracks.length === 0}
              className="inline-flex items-center gap-2 rounded-full bg-[#1ED760] px-6 py-2.5 text-sm font-bold text-black transition-transform hover:scale-105 disabled:opacity-40"
            >
              <Play className="h-4 w-4 fill-current" />
              Play All
            </button>
            <button
              onClick={() => playTrackList(tracks, 0, true)}
              disabled={tracks.length === 0}
              className="inline-flex items-center gap-2 rounded-full border border-[var(--hero-btn-border)] bg-[var(--hero-btn-bg)] px-5 py-2.5 text-sm font-bold text-[var(--hero-text)] transition-colors hover:bg-[var(--hero-btn-hover)] disabled:opacity-40"
            >
              <Shuffle className="h-4 w-4 text-[var(--accent-text)]" />
              Shuffle
            </button>
            <button
              onClick={() => toggleSaveAlbum(album.id, album)}
              className={`inline-flex items-center gap-2 rounded-full border px-4 py-2.5 text-xs font-bold transition-colors ${
                isSaved
                  ? "border-[#1ED760] bg-[var(--accent-soft)] text-[var(--accent-text)]"
                  : "border-[var(--hero-btn-border)] text-[var(--hero-text)] hover:border-[var(--border-strong)]"
              }`}
            >
              {isSaved ? <Check className="h-4 w-4" /> : <Heart className="h-4 w-4" />}
              {isSaved ? "Saved" : "Save to Library"}
            </button>
            <button
              onClick={handleShare}
              aria-label="Share album"
              className="inline-flex items-center gap-1.5 rounded-full border border-[var(--hero-btn-border)] px-4 py-2.5 text-xs font-bold text-[var(--hero-text)] transition-colors hover:border-[var(--border-strong)]"
            >
              <Share2 className="h-4 w-4" />
              Share
            </button>
          </div>
        </div>
      </div>

      <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-2 sm:p-4">
        {tracks.length > 0 ? (
          tracks.map((track, idx) => (
            <TrackRow key={track.id} track={track} index={idx} queue={tracks} showAlbum={false} />
          ))
        ) : (
          <p className="py-10 text-center text-sm text-[var(--text-secondary)]">
            No playable tracks in this album yet.
          </p>
        )}
      </div>
    </div>
  );
}
