"use client";

import React from "react";
import Link from "next/link";
import { AnimatePresence, motion } from "framer-motion";
import { Heart, Music2, Play } from "lucide-react";
import { usePlayer } from "@/context/PlayerContext";
import { ArtworkImage } from "./ArtworkImage";
import { QueuePanel } from "./QueuePanel";
import { LyricsPanel } from "./LyricsPanel";

export function NowPlayingPanel() {
  const {
    currentTrack,
    queue,
    likedTrackIds,
    followedArtistIds,
    toggleLikeTrack,
    toggleFollowArtist,
    isRightPanelOpen,
    rightPanelTab,
    setRightPanelTab,
    playTrack,
  } = usePlayer();

  const isLiked = currentTrack ? likedTrackIds.includes(currentTrack.id) : false;
  const artist = currentTrack?.primary_artist ?? null;
  const isFollowing = artist ? followedArtistIds.includes(artist.id) : false;
  const currentIdx = currentTrack ? queue.findIndex((t) => t.id === currentTrack.id) : -1;
  const upNextTracks =
    queue.length > 0 ? queue.filter((_, i) => i !== currentIdx).slice(0, 4) : [];

  return (
    <AnimatePresence>
      {isRightPanelOpen && (
        <motion.aside
          initial={{ width: 0, opacity: 0 }}
          animate={{ width: 312, opacity: 1 }}
          exit={{ width: 0, opacity: 0 }}
          transition={{ duration: 0.22 }}
          aria-label="Now Playing Panel"
          className="hidden xl:flex shrink-0 flex-col overflow-hidden rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-secondary)]"
        >
          <div className="flex h-full w-[312px] flex-col p-4">
            {/* Segmented Pill Tabs */}
            <div className="grid grid-cols-3 gap-1 rounded-full bg-[var(--bg-card)] p-1">
              {(
                [
                  { id: "now-playing", label: "Playing" },
                  { id: "lyrics", label: "Lyrics" },
                  { id: "queue", label: "Queue" },
                ] as const
              ).map((tab) => {
                const active = rightPanelTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    onClick={() => setRightPanelTab(tab.id)}
                    className={`rounded-full py-1.5 text-xs font-bold transition-all ${
                      active
                        ? "bg-[#1ED760] text-black shadow-sm"
                        : "text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                    }`}
                  >
                    {tab.label}
                  </button>
                );
              })}
            </div>

            {rightPanelTab === "now-playing" && (
              <div className="mt-4 flex flex-1 flex-col gap-4 overflow-y-auto pr-0.5">
                {currentTrack ? (
                  <>
                    <div className="aspect-square w-full overflow-hidden rounded-2xl shadow-xl">
                      <ArtworkImage
                        src={currentTrack.artwork_path ?? currentTrack.album?.artwork_path}
                        alt={currentTrack.title}
                        className="h-full w-full"
                      />
                    </div>

                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <p className="truncate text-lg font-extrabold text-[var(--text-primary)]">
                          {currentTrack.title}
                        </p>
                        {artist && (
                          <Link
                            href={`/artist/${encodeURIComponent(artist.slug || String(artist.id))}`}
                            className="block truncate text-sm text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:underline"
                          >
                            {artist.name}
                          </Link>
                        )}
                      </div>

                      <button
                        onClick={() => toggleLikeTrack(currentTrack.id, currentTrack)}
                        aria-label={isLiked ? "Unlike track" : "Like track"}
                        className="rounded-full p-2 text-[var(--text-secondary)] hover:text-[var(--accent-text)]"
                      >
                        <Heart
                          className={`h-5 w-5 ${isLiked ? "fill-[#1ED760] text-[#1ED760]" : ""}`}
                        />
                      </button>
                    </div>

                    {artist && (
                      <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-3.5">
                        <p className="text-xs font-bold text-[var(--text-primary)]">
                          About the artist
                        </p>
                        <div className="mt-2 flex items-center justify-between gap-2">
                          <Link
                            href={`/artist/${encodeURIComponent(artist.slug || String(artist.id))}`}
                            className="truncate text-sm font-bold text-[var(--text-primary)] hover:underline"
                          >
                            {artist.name}
                          </Link>
                          <button
                            onClick={() => toggleFollowArtist(artist.id, artist)}
                            className={`shrink-0 rounded-full border px-3 py-1 text-xs font-bold transition-colors ${
                              isFollowing
                                ? "border-[#1ED760] text-[var(--accent-text)]"
                                : "border-[var(--border-subtle)] text-[var(--text-primary)] hover:border-[var(--text-primary)]"
                            }`}
                          >
                            {isFollowing ? "Following" : "Follow"}
                          </button>
                        </div>
                      </div>
                    )}
                  </>
                ) : (
                  <>
                    {/* Vibrant Gradient Artwork Placeholder matching Design */}
                    <div className="relative flex aspect-square w-full items-center justify-center overflow-hidden rounded-2xl bg-gradient-to-br from-[#7B61FF] via-[#F2559E] to-[#FFAE42] shadow-xl">
                      <div className="flex h-14 w-14 items-center justify-center rounded-full bg-black/35 text-white backdrop-blur-md">
                        <Music2 className="h-6 w-6" />
                      </div>
                    </div>

                    <div>
                      <h3 className="text-base font-extrabold text-[var(--text-primary)]">
                        Nothing playing yet
                      </h3>
                      <p className="mt-1 text-xs text-[var(--text-secondary)]">
                        Press play on any card to start listening.
                      </p>
                    </div>
                  </>
                )}

                {/* Up Next Section */}
                <div className="space-y-2.5 pt-1">
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-bold uppercase tracking-wider text-[var(--text-secondary)]">
                      Up Next
                    </span>
                    {queue.length > 0 && (
                      <button
                        onClick={() => setRightPanelTab("queue")}
                        className="text-[11px] font-semibold text-[var(--accent-text)] hover:underline"
                      >
                        Queue
                      </button>
                    )}
                  </div>

                  {upNextTracks.length > 0 ? (
                    <div className="space-y-1.5">
                      {upNextTracks.map((track) => (
                        <div
                          key={track.id}
                          onClick={() => playTrack(track)}
                          className="group flex cursor-pointer items-center gap-3 rounded-xl p-1.5 transition-colors hover:bg-[var(--bg-card)]"
                        >
                          <div className="relative h-10 w-10 shrink-0 overflow-hidden rounded-lg">
                            <ArtworkImage
                              src={track.artwork_path ?? track.album?.artwork_path}
                              alt={track.title}
                              className="h-full w-full"
                            />
                            <span className="absolute inset-0 flex items-center justify-center bg-black/50 opacity-0 group-hover:opacity-100">
                              <Play className="h-4 w-4 fill-white text-white" />
                            </span>
                          </div>
                          <div className="min-w-0">
                            <p className="truncate text-xs font-semibold text-[var(--text-primary)]">
                              {track.title}
                            </p>
                            <p className="truncate text-[11px] text-[var(--text-secondary)]">
                              {track.primary_artist?.name ?? ""}
                            </p>
                          </div>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <p className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-card)]/60 px-3 py-3 text-xs text-[var(--text-secondary)]">
                      Queue is empty. Add songs or playlists to see upcoming tracks here.
                    </p>
                  )}
                </div>
              </div>
            )}

            {rightPanelTab === "lyrics" && (
              <div className="mt-4 flex-1 overflow-hidden">
                <LyricsPanel />
              </div>
            )}

            {rightPanelTab === "queue" && (
              <div className="mt-4 flex-1 overflow-hidden">
                <QueuePanel />
              </div>
            )}
          </div>
        </motion.aside>
      )}
    </AnimatePresence>
  );
}
