"use client";

import React, { useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import { AlertCircle, Check, Heart, Link2, Loader2, Pencil, Play, Share2, Shuffle, Trash2 } from "lucide-react";
import { musicApi } from "@/lib/api";
import { usePlayer } from "@/context/PlayerContext";
import { formatTotalDuration } from "@/lib/format";
import { ArtworkImage } from "@/components/ArtworkImage";
import { TrackRow } from "@/components/TrackRow";
import { TrackRowSkeleton } from "@/components/LoadingSkeleton";
import { ApiStatusBanner } from "@/components/ApiStatusBanner";

export default function PlaylistDetailsPage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const {
    userPlaylists,
    savedPlaylistIds,
    playTrackList,
    toggleSavePlaylist,
    updatePlaylist,
    removeTrackFromPlaylist,
    deletePlaylist,
    importLinkToPlaylist,
    setImportLinkOpen,
    showToast,
  } = usePlayer();

  const localPlaylist = userPlaylists.find(
    (p) => String(p.id) === String(id) && !p.is_editorial
  );

  const plQ = useQuery({
    queryKey: ["playlist", id],
    queryFn: () => musicApi.getPlaylist(id),
    enabled: !localPlaylist,
  });

  const [isEditing, setIsEditing] = useState(false);
  const [editTitle, setEditTitle] = useState("");
  const [editDesc, setEditDesc] = useState("");
  const [linkInput, setLinkInput] = useState("");
  const [importingLink, setImportingLink] = useState(false);
  const [importError, setImportError] = useState<string | null>(null);

  if (!localPlaylist && plQ.isLoading) {
    return (
      <div className="space-y-2 rounded-2xl bg-[var(--bg-card)] p-4">
        {Array.from({ length: 6 }).map((_, i) => (
          <TrackRowSkeleton key={i} />
        ))}
      </div>
    );
  }

  const playlist = localPlaylist ?? plQ.data?.data;

  if ((!localPlaylist && plQ.isError) || !playlist) {
    return (
      <ApiStatusBanner
        isError={!localPlaylist && plQ.isError}
        error={plQ.error}
        isEmpty
        emptyTitle="Playlist not found"
      />
    );
  }

  const tracks = playlist.songs ?? [];
  const totalSeconds = tracks.reduce((acc, t) => acc + t.duration_seconds, 0);
  const canEdit = Boolean(localPlaylist);
  const isSaved = savedPlaylistIds.includes(playlist.id);

  const startEdit = () => {
    setEditTitle(playlist.title);
    setEditDesc(playlist.description || "");
    setIsEditing(true);
  };

  const handleSaveEdit = (e: React.FormEvent) => {
    e.preventDefault();
    updatePlaylist(playlist.id, editTitle, editDesc);
    setIsEditing(false);
  };

  const handleShare = async () => {
    const shareUrl = typeof window !== "undefined" ? window.location.href : "";
    try {
      await navigator.clipboard.writeText(shareUrl);
      showToast("Playlist link copied to clipboard", "success");
    } catch {
      showToast(`Share "${playlist.title}"`, "info");
    }
  };

  return (
    <div className="space-y-8 pb-6">
      <div className="hero-surface flex flex-col gap-6 rounded-2xl border border-[var(--border-subtle)] p-6 shadow-[var(--card-shadow)] sm:flex-row sm:items-end sm:p-8">
        <div className="h-44 w-44 shrink-0 overflow-hidden rounded-xl shadow-2xl sm:h-52 sm:w-52">
          <ArtworkImage src={playlist.artwork_path} alt={playlist.title} className="h-full w-full" />
        </div>

        <div className="flex-1 space-y-3">
          <span className="text-xs font-bold uppercase tracking-widest text-[var(--accent-text)]">
            {playlist.is_editorial ? "Curated Playlist" : "Personal Playlist"}
          </span>

          {isEditing ? (
            <form onSubmit={handleSaveEdit} className="max-w-lg space-y-2.5">
              <input
                type="text"
                value={editTitle}
                onChange={(e) => setEditTitle(e.target.value)}
                aria-label="Playlist title"
                className="w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-secondary)] px-3 py-2 text-lg font-bold text-[var(--text-primary)] focus:border-[#1ED760] focus:outline-none"
              />
              <input
                type="text"
                value={editDesc}
                onChange={(e) => setEditDesc(e.target.value)}
                aria-label="Playlist description"
                className="w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-secondary)] px-3 py-2 text-xs text-[var(--text-primary)] focus:border-[#1ED760] focus:outline-none"
              />
              <div className="flex gap-2">
                <button
                  type="submit"
                  className="rounded-full bg-[#1ED760] px-4 py-1.5 text-xs font-bold text-black"
                >
                  Save Changes
                </button>
                <button
                  type="button"
                  onClick={() => setIsEditing(false)}
                  className="rounded-full border border-[var(--hero-btn-border)] bg-[var(--hero-btn-bg)] px-4 py-1.5 text-xs font-bold text-[var(--hero-text)] hover:bg-[var(--hero-btn-hover)]"
                >
                  Cancel
                </button>
              </div>
            </form>
          ) : (
            <>
              <h1 className="text-3xl font-extrabold tracking-tight text-[var(--hero-text)] sm:text-5xl">
                {playlist.title}
              </h1>
              {playlist.description && (
                <p className="max-w-2xl text-sm text-[var(--hero-subtext)]">
                  {playlist.description}
                </p>
              )}
            </>
          )}

          <p className="text-xs font-medium text-[var(--hero-subtext)]">
            {playlist.is_editorial ? "MUSICVERSE Editorial" : "Created by You"} · {tracks.length}{" "}
            songs · {formatTotalDuration(totalSeconds)}
          </p>

          <div className="flex flex-wrap items-center gap-3 pt-2">
            <button
              onClick={() => playTrackList(tracks, 0, false)}
              disabled={tracks.length === 0}
              className="inline-flex items-center gap-2 rounded-full bg-[#1ED760] px-6 py-2.5 text-sm font-bold text-black transition-transform hover:scale-105 disabled:opacity-40"
            >
              <Play className="h-4 w-4 fill-current" />
              Play
            </button>
            <button
              onClick={() => playTrackList(tracks, 0, true)}
              disabled={tracks.length === 0}
              className="inline-flex items-center gap-2 rounded-full border border-[var(--hero-btn-border)] bg-[var(--hero-btn-bg)] px-5 py-2.5 text-sm font-bold text-[var(--hero-text)] transition-colors hover:bg-[var(--hero-btn-hover)] disabled:opacity-40"
            >
              <Shuffle className="h-4 w-4 text-[var(--accent-text)]" />
              Shuffle
            </button>

            {!canEdit && (
              <button
                onClick={() => toggleSavePlaylist(playlist.id, playlist)}
                className={`inline-flex items-center gap-2 rounded-full border px-4 py-2.5 text-xs font-bold transition-colors ${
                  isSaved
                    ? "border-[#1ED760] bg-[var(--accent-soft)] text-[var(--accent-text)]"
                    : "border-[var(--hero-btn-border)] text-[var(--hero-text)] hover:border-[var(--border-strong)]"
                }`}
              >
                {isSaved ? <Check className="h-4 w-4" /> : <Heart className="h-4 w-4" />}
                {isSaved ? "Saved" : "Save"}
              </button>
            )}

            <button
              onClick={handleShare}
              className="inline-flex items-center gap-1.5 rounded-full border border-[var(--hero-btn-border)] px-4 py-2.5 text-xs font-bold text-[var(--hero-text)] transition-colors hover:border-[var(--border-strong)]"
            >
              <Share2 className="h-4 w-4" />
              Share
            </button>

            <button
              onClick={() => setImportLinkOpen(true, canEdit ? playlist.id : null)}
              className="inline-flex items-center gap-1.5 rounded-full border border-[#1ED760]/45 bg-[var(--accent-soft)] px-4 py-2.5 text-xs font-bold text-[var(--accent-text)] transition-colors hover:bg-[#1ED760]/20"
            >
              <Link2 className="h-4 w-4" />
              {canEdit ? "Import YT / Spotify Link" : "Import Link to New Playlist"}
            </button>

            {canEdit && (
              <>
                <button
                  onClick={startEdit}
                  className="inline-flex items-center gap-1.5 rounded-full border border-[var(--hero-btn-border)] px-4 py-2.5 text-xs font-bold text-[var(--hero-text)] hover:border-[var(--border-strong)]"
                >
                  <Pencil className="h-3.5 w-3.5" />
                  Edit
                </button>
                <button
                  onClick={() => {
                    deletePlaylist(playlist.id);
                    router.push("/library");
                  }}
                  className="inline-flex items-center gap-1.5 rounded-full border border-rose-500/35 bg-rose-500/12 px-4 py-2.5 text-xs font-semibold text-rose-500 hover:bg-rose-500/20"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  Delete
                </button>
              </>
            )}
          </div>
        </div>
      </div>

      {canEdit && (
        <form
          onSubmit={async (e) => {
            e.preventDefault();
            if (!linkInput.trim()) return;
            setImportError(null);
            setImportingLink(true);
            try {
              await importLinkToPlaylist(linkInput.trim(), playlist.id);
              setLinkInput("");
            } catch (err) {
              setImportError(err instanceof Error ? err.message : "Could not import link.");
            } finally {
              setImportingLink(false);
            }
          }}
          className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-card)]/80 p-3.5 sm:p-4"
        >
          <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center">
            <div className="relative flex-1">
              <Link2 className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--accent-text)]" />
              <input
                type="url"
                value={linkInput}
                onChange={(e) => setLinkInput(e.target.value)}
                placeholder="Paste YouTube, YouTube Music, or Spotify song / playlist link to add..."
                aria-label="Import YouTube or Spotify link"
                className="h-10 w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-secondary)] pl-10 pr-3 text-xs text-[var(--text-primary)] placeholder:text-[var(--text-secondary)] focus:border-[#1ED760] focus:outline-none sm:text-sm"
              />
            </div>
            <button
              type="submit"
              disabled={importingLink || !linkInput.trim()}
              className="inline-flex h-10 shrink-0 items-center justify-center gap-2 rounded-xl bg-[#1ED760] px-4 text-xs font-bold text-black transition-transform hover:scale-[1.02] disabled:opacity-50"
            >
              {importingLink && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
              {importingLink ? "Importing..." : "Import & Add"}
            </button>
          </div>
          {importError && (
            <p className="mt-2 flex items-center gap-1.5 text-xs text-rose-500">
              <AlertCircle className="h-3.5 w-3.5 shrink-0" />
              {importError}
            </p>
          )}
        </form>
      )}

      <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-2 sm:p-4">
        {tracks.length > 0 ? (
          tracks.map((track, idx) => (
            <TrackRow
              key={track.id}
              track={track}
              index={idx}
              queue={tracks}
              onRemoveFromPlaylist={
                canEdit ? () => removeTrackFromPlaylist(playlist.id, track.id) : undefined
              }
            />
          ))
        ) : (
          <p className="py-12 text-center text-sm text-[var(--text-secondary)]">
            No tracks in this playlist yet. Use the + action on any track to add songs here.
          </p>
        )}
      </div>
    </div>
  );
}
