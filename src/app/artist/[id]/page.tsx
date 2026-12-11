"use client";

import React, { useMemo, useState } from "react";
import { useParams } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import { BadgeCheck, Play, Share2, Shuffle } from "lucide-react";
import { musicApi } from "@/lib/api";
import { usePlayer } from "@/context/PlayerContext";
import { ArtworkImage } from "@/components/ArtworkImage";
import { TrackRow } from "@/components/TrackRow";
import { AlbumCard } from "@/components/AlbumCard";
import { ArtistCard } from "@/components/ArtistCard";
import { CardSkeleton, TrackRowSkeleton } from "@/components/LoadingSkeleton";
import { ApiStatusBanner } from "@/components/ApiStatusBanner";

export default function ArtistDetailsPage() {
  const { id } = useParams<{ id: string }>();
  const { playTrackList, followedArtistIds, toggleFollowArtist, showToast } = usePlayer();
  const [showAllTracks, setShowAllTracks] = useState(false);

  const artistQ = useQuery({ queryKey: ["artist", id], queryFn: () => musicApi.getArtist(id) });
  const songsQ = useQuery({
    queryKey: ["artist", id, "songs"],
    queryFn: () => musicApi.getArtistSongs(id),
  });
  const albumsQ = useQuery({
    queryKey: ["artist", id, "albums"],
    queryFn: () => musicApi.getArtistAlbums(id),
  });
  const similarQ = useQuery({
    queryKey: ["artists", "popular"],
    queryFn: () => musicApi.getArtists(),
  });

  const similarArtists = useMemo(() => {
    const all = similarQ.data?.data ?? [];
    return all.filter((a) => String(a.id) !== String(id)).slice(0, 6);
  }, [similarQ.data, id]);

  if (artistQ.isLoading) {
    return (
      <div className="space-y-6">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <CardSkeleton />
        </div>
        <div className="space-y-2 rounded-2xl bg-[var(--bg-card)] p-4">
          {Array.from({ length: 5 }).map((_, i) => (
            <TrackRowSkeleton key={i} />
          ))}
        </div>
      </div>
    );
  }

  if (artistQ.isError || !artistQ.data?.data) {
    return (
      <ApiStatusBanner
        isError={artistQ.isError}
        error={artistQ.error}
        isEmpty
        emptyTitle="Artist not found"
      />
    );
  }

  const artist = artistQ.data.data;
  const tracks = songsQ.data?.data ?? [];
  const albums = albumsQ.data?.data ?? [];
  const isFollowing = followedArtistIds.includes(artist.id);
  const displayedTracks = showAllTracks ? tracks : tracks.slice(0, 8);

  const handleShare = async () => {
    const url = typeof window !== "undefined" ? window.location.href : "";
    try {
      await navigator.clipboard.writeText(url);
      showToast("Artist link copied to clipboard", "success");
    } catch {
      showToast(`Share ${artist.name}`, "info");
    }
  };

  return (
    <div className="space-y-10 pb-6">
      {/* Artist Banner Hero */}
      <div className="hero-surface relative overflow-hidden rounded-2xl border border-[var(--border-subtle)] p-6 shadow-[var(--card-shadow)] sm:p-8">
        <div className="flex flex-col gap-6 sm:flex-row sm:items-end">
          <div className="h-32 w-32 shrink-0 overflow-hidden rounded-full shadow-2xl ring-2 ring-[var(--border-subtle)] sm:h-44 sm:w-44">
            <ArtworkImage src={artist.avatar_path} alt={artist.name} className="h-full w-full" />
          </div>

          <div className="flex-1 space-y-2.5">
            {artist.is_verified && (
              <span className="inline-flex items-center gap-1.5 text-xs font-bold text-[var(--accent-text)]">
                <BadgeCheck className="h-4 w-4" />
                Verified Artist
              </span>
            )}
            <h1 className="text-3xl font-extrabold tracking-tight text-[var(--hero-text)] sm:text-5xl">
              {artist.name}
            </h1>
            <p className="text-sm font-medium text-[var(--hero-subtext)]">
              {artist.monthly_listeners.toLocaleString()} monthly listeners ·{" "}
              {artist.language?.name ?? "Global"}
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
              <button
                onClick={() => toggleFollowArtist(artist.id, artist)}
                className={`rounded-full border px-5 py-2.5 text-sm font-bold transition-colors ${
                  isFollowing
                    ? "border-[#1ED760] bg-[var(--accent-soft)] text-[var(--accent-text)]"
                    : "border-[var(--hero-btn-border)] text-[var(--hero-text)] hover:border-[var(--border-strong)]"
                }`}
              >
                {isFollowing ? "Following" : "Follow"}
              </button>
              <button
                onClick={handleShare}
                aria-label="Share artist"
                className="inline-flex items-center gap-1.5 rounded-full border border-[var(--hero-btn-border)] px-4 py-2.5 text-xs font-bold text-[var(--hero-text)] transition-colors hover:border-[var(--border-strong)]"
              >
                <Share2 className="h-4 w-4" />
                Share
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Popular Tracks */}
      {tracks.length > 0 && (
        <section className="space-y-4">
          <h2 className="text-xl font-bold text-[var(--text-primary)]">Popular Tracks</h2>
          <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-2 sm:p-4">
            {displayedTracks.map((track, idx) => (
              <TrackRow key={track.id} track={track} index={idx} queue={tracks} />
            ))}
          </div>
          {tracks.length > 8 && (
            <button
              onClick={() => setShowAllTracks((p) => !p)}
              className="text-xs font-bold uppercase tracking-wider text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
            >
              {showAllTracks ? "Show fewer tracks" : `See all ${tracks.length} tracks`}
            </button>
          )}
        </section>
      )}

      {/* Discography: Albums & Singles */}
      {albums.length > 0 && (
        <section className="space-y-4">
          <h2 className="text-xl font-bold text-[var(--text-primary)]">
            Albums, Singles &amp; EPs
          </h2>
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-5">
            {albums.map((alb) => (
              <AlbumCard key={alb.id} album={alb} />
            ))}
          </div>
        </section>
      )}

      {/* Similar Artists */}
      {similarArtists.length > 0 && (
        <section className="space-y-4">
          <h2 className="text-xl font-bold text-[var(--text-primary)]">Fans Also Like</h2>
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-6">
            {similarArtists.map((ar) => (
              <ArtistCard key={ar.id} artist={ar} />
            ))}
          </div>
        </section>
      )}

      {/* Artist Info */}
      <section className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-6">
        <h2 className="text-lg font-bold text-[var(--text-primary)]">About {artist.name}</h2>
        <p className="mt-2 max-w-3xl text-sm leading-relaxed text-[var(--text-secondary)]">
          {artist.bio ||
            `${artist.name} reaches ${artist.monthly_listeners.toLocaleString()} monthly listeners across MUSICVERSE with releases curated across ${artist.language?.name ?? "global"} scenes.`}
        </p>
      </section>
    </div>
  );
}
