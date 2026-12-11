"use client";

import React, { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import { AlertCircle, Link2, ListMusic, Loader2, Plus, X } from "lucide-react";
import { usePlayer } from "@/context/PlayerContext";

export function Modal() {
  const router = useRouter();
  const {
    isCreatePlaylistOpen,
    setCreatePlaylistOpen,
    createPlaylist,
    isImportLinkOpen,
    setImportLinkOpen,
    importTargetPlaylistId,
    importLinkToPlaylist,
    addToPlaylistTrackId,
    setAddToPlaylistTrackId,
    customPlaylists,
    addTrackToPlaylist,
  } = usePlayer();

  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [createUrl, setCreateUrl] = useState("");
  const [createLoading, setCreateLoading] = useState(false);
  const [createError, setCreateError] = useState<string | null>(null);

  const [importUrl, setImportUrl] = useState("");
  const [selectedPlaylistId, setSelectedPlaylistId] = useState<string>("new");
  const [customImportTitle, setCustomImportTitle] = useState("");
  const [importLoading, setImportLoading] = useState(false);
  const [importError, setImportError] = useState<string | null>(null);

  useEffect(() => {
    if (isImportLinkOpen) {
      setSelectedPlaylistId(importTargetPlaylistId ? String(importTargetPlaylistId) : "new");
      setImportError(null);
    }
  }, [isImportLinkOpen, importTargetPlaylistId]);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setCreateError(null);

    if (createUrl.trim()) {
      setCreateLoading(true);
      try {
        const res = await importLinkToPlaylist(createUrl.trim(), null, title.trim() || undefined);
        setTitle("");
        setDescription("");
        setCreateUrl("");
        setCreatePlaylistOpen(false);
        setAddToPlaylistTrackId(null);
        router.push(`/playlist/${res.playlist.id}`);
      } catch (err) {
        setCreateError(err instanceof Error ? err.message : "Could not import link.");
      } finally {
        setCreateLoading(false);
      }
      return;
    }

    if (!title.trim()) {
      setCreateError("Enter a playlist name or paste a YouTube / Spotify link.");
      return;
    }
    await createPlaylist(title, description, addToPlaylistTrackId ?? undefined);
    setTitle("");
    setDescription("");
    setCreatePlaylistOpen(false);
    setAddToPlaylistTrackId(null);
  };

  const handleImportSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!importUrl.trim()) return;
    setImportError(null);
    setImportLoading(true);
    try {
      const targetId = selectedPlaylistId === "new" ? null : Number(selectedPlaylistId);
      const res = await importLinkToPlaylist(
        importUrl.trim(),
        targetId,
        targetId ? undefined : customImportTitle.trim() || undefined
      );
      setImportUrl("");
      setCustomImportTitle("");
      setImportLinkOpen(false);
      router.push(`/playlist/${res.playlist.id}`);
    } catch (err) {
      setImportError(err instanceof Error ? err.message : "Failed to import music from link.");
    } finally {
      setImportLoading(false);
    }
  };

  return (
    <>
      <AnimatePresence>
        {isCreatePlaylistOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-[var(--modal-backdrop)] p-4 backdrop-blur-sm">
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="w-full max-w-md rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-secondary)] p-6 text-[var(--text-primary)] shadow-2xl"
            >
              <div className="flex items-center justify-between pb-4">
                <h2 className="text-lg font-bold">Create New Playlist</h2>
                <button
                  onClick={() => setCreatePlaylistOpen(false)}
                  aria-label="Close modal"
                  className="rounded-full p-1 text-[var(--text-secondary)] hover:bg-[var(--surface-overlay)] hover:text-[var(--text-primary)]"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>

              <form onSubmit={handleCreate} className="space-y-4">
                <div>
                  <label className="mb-1.5 block text-xs font-semibold text-[var(--text-secondary)]">
                    Playlist Name {createUrl.trim() ? "(optional when importing)" : ""}
                  </label>
                  <input
                    type="text"
                    required={!createUrl.trim()}
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    placeholder="Enter playlist title"
                    className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-card)] px-3.5 py-2.5 text-sm focus:border-[#1ED760] focus:outline-none"
                  />
                </div>

                <div>
                  <label className="mb-1.5 flex items-center gap-1.5 text-xs font-semibold text-[var(--accent-text)]">
                    <Link2 className="h-3.5 w-3.5" />
                    Import from YouTube or Spotify Link (optional)
                  </label>
                  <input
                    type="url"
                    value={createUrl}
                    onChange={(e) => setCreateUrl(e.target.value)}
                    placeholder="https://music.youtube.com/playlist?list=... or https://open.spotify.com/..."
                    className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-card)] px-3.5 py-2.5 text-sm focus:border-[#1ED760] focus:outline-none"
                  />
                  <p className="mt-1 text-[11px] text-[var(--text-secondary)]">
                    Supports YouTube, YouTube Music, and Spotify song, album, or playlist links.
                  </p>
                </div>

                {!createUrl.trim() && (
                  <div>
                    <label className="mb-1.5 block text-xs font-semibold text-[var(--text-secondary)]">
                      Description (optional)
                    </label>
                    <textarea
                      rows={2}
                      value={description}
                      onChange={(e) => setDescription(e.target.value)}
                      className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-card)] px-3.5 py-2.5 text-sm focus:border-[#1ED760] focus:outline-none"
                    />
                  </div>
                )}

                {createError && (
                  <div className="flex items-start gap-2 rounded-xl border border-rose-500/35 bg-rose-500/12 px-3 py-2 text-xs text-rose-500">
                    <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                    <span>{createError}</span>
                  </div>
                )}

                <div className="flex justify-end gap-2 pt-2">
                  <button
                    type="button"
                    disabled={createLoading}
                    onClick={() => setCreatePlaylistOpen(false)}
                    className="rounded-full px-4 py-2 text-sm font-medium text-[var(--text-secondary)] hover:bg-[var(--surface-overlay)] hover:text-[var(--text-primary)]"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={createLoading}
                    className="inline-flex items-center gap-2 rounded-full bg-[#1ED760] px-5 py-2 text-sm font-bold text-black transition-transform hover:scale-105 disabled:opacity-60"
                  >
                    {createLoading && <Loader2 className="h-4 w-4 animate-spin" />}
                    {createUrl.trim() ? "Import & Create" : "Create"}
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Dedicated Import from YouTube / Spotify Link Modal */}
      <AnimatePresence>
        {isImportLinkOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-[var(--modal-backdrop)] p-4 backdrop-blur-sm">
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="w-full max-w-md rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-secondary)] p-6 text-[var(--text-primary)] shadow-2xl"
            >
              <div className="flex items-center justify-between pb-4">
                <div className="flex items-center gap-2">
                  <Link2 className="h-4 w-4 text-[var(--accent-text)]" />
                  <h2 className="text-lg font-bold">Import from YouTube / Spotify</h2>
                </div>
                <button
                  onClick={() => setImportLinkOpen(false)}
                  aria-label="Close import modal"
                  className="rounded-full p-1 text-[var(--text-secondary)] hover:bg-[var(--surface-overlay)] hover:text-[var(--text-primary)]"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>

              <form onSubmit={handleImportSubmit} className="space-y-4">
                <div>
                  <label className="mb-1.5 block text-xs font-semibold text-[var(--text-secondary)]">
                    YouTube, YouTube Music, or Spotify URL
                  </label>
                  <input
                    type="url"
                    required
                    value={importUrl}
                    onChange={(e) => setImportUrl(e.target.value)}
                    placeholder="https://open.spotify.com/playlist/... or https://music.youtube.com/..."
                    className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-card)] px-3.5 py-2.5 text-sm focus:border-[#1ED760] focus:outline-none"
                  />
                  <p className="mt-1.5 text-[11px] text-[var(--text-secondary)]">
                    Paste any song, album, or playlist link. Spotify tracks are matched automatically to playable streams.
                  </p>
                </div>

                <div>
                  <label className="mb-1.5 block text-xs font-semibold text-[var(--text-secondary)]">
                    Destination Playlist
                  </label>
                  <select
                    value={selectedPlaylistId}
                    onChange={(e) => setSelectedPlaylistId(e.target.value)}
                    aria-label="Destination playlist"
                    className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-card)] px-3.5 py-2.5 text-sm focus:border-[#1ED760] focus:outline-none"
                  >
                    <option value="new">+ Create New Playlist from Link</option>
                    {customPlaylists.map((pl) => (
                      <option key={pl.id} value={String(pl.id)}>
                        Add to: {pl.title} ({pl.songs?.length ?? 0} songs)
                      </option>
                    ))}
                  </select>
                </div>

                {selectedPlaylistId === "new" && (
                  <div>
                    <label className="mb-1.5 block text-xs font-semibold text-[var(--text-secondary)]">
                      Custom Title (optional — uses link title if empty)
                    </label>
                    <input
                      type="text"
                      value={customImportTitle}
                      onChange={(e) => setCustomImportTitle(e.target.value)}
                      placeholder="Keep original title"
                      className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-card)] px-3.5 py-2.5 text-sm focus:border-[#1ED760] focus:outline-none"
                    />
                  </div>
                )}

                {importError && (
                  <div className="flex items-start gap-2 rounded-xl border border-rose-500/35 bg-rose-500/12 px-3 py-2 text-xs text-rose-500">
                    <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                    <span>{importError}</span>
                  </div>
                )}

                <div className="flex justify-end gap-2 pt-2">
                  <button
                    type="button"
                    disabled={importLoading}
                    onClick={() => setImportLinkOpen(false)}
                    className="rounded-full px-4 py-2 text-sm font-medium text-[var(--text-secondary)] hover:bg-[var(--surface-overlay)] hover:text-[var(--text-primary)]"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={importLoading || !importUrl.trim()}
                    className="inline-flex items-center gap-2 rounded-full bg-[#1ED760] px-5 py-2 text-sm font-bold text-black transition-transform hover:scale-105 disabled:opacity-60"
                  >
                    {importLoading && <Loader2 className="h-4 w-4 animate-spin" />}
                    {importLoading ? "Importing..." : "Import Music"}
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Add Song to Personal Playlist Modal */}
      <AnimatePresence>
        {addToPlaylistTrackId && !isCreatePlaylistOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-[var(--modal-backdrop)] p-4 backdrop-blur-sm">
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="w-full max-w-sm rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-secondary)] p-6 text-[var(--text-primary)] shadow-2xl"
            >
              <div className="flex items-center justify-between pb-3">
                <h2 className="text-base font-bold">Add to Playlist</h2>
                <button
                  onClick={() => setAddToPlaylistTrackId(null)}
                  aria-label="Close modal"
                  className="rounded-full p-1 text-[var(--text-secondary)] hover:bg-[var(--surface-overlay)] hover:text-[var(--text-primary)]"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>

              <div className="max-h-60 space-y-1.5 overflow-y-auto py-2">
                {customPlaylists.length > 0 ? (
                  customPlaylists.map((pl) => (
                    <button
                      key={pl.id}
                      onClick={async () => {
                        await addTrackToPlaylist(pl.id, addToPlaylistTrackId);
                        setAddToPlaylistTrackId(null);
                      }}
                      className="flex w-full items-center justify-between rounded-xl bg-[var(--bg-card)] px-3.5 py-2.5 text-left text-sm font-medium transition-colors hover:bg-[var(--bg-card-hover)]"
                    >
                      <span className="flex items-center gap-2.5 truncate">
                        <ListMusic className="h-4 w-4 shrink-0 text-[var(--accent-text)]" />
                        <span className="truncate">{pl.title}</span>
                      </span>
                      <span className="ml-2 shrink-0 text-xs text-[var(--text-secondary)]">
                        {pl.songs?.length ?? 0}
                      </span>
                    </button>
                  ))
                ) : (
                  <p className="py-4 text-center text-xs text-[var(--text-secondary)]">
                    No personal playlists yet. Create one below to save this song.
                  </p>
                )}
              </div>

              <button
                onClick={() => setCreatePlaylistOpen(true)}
                className="mt-3 flex w-full items-center justify-center gap-2 rounded-xl border border-dashed border-[#1ED760]/50 py-2.5 text-sm font-semibold text-[var(--accent-text)] hover:bg-[var(--accent-soft)]"
              >
                <Plus className="h-4 w-4" />
                New Playlist
              </button>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </>
  );
}
