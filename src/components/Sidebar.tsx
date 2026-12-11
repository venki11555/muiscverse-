"use client";

import React, { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Compass,
  Disc3,
  Download,
  Heart,
  History,
  Home,
  Link2,
  ListMusic,
  PanelLeftClose,
  PanelLeftOpen,
  Plus,
  Search,
} from "lucide-react";
import { usePlayer } from "@/context/PlayerContext";
import { ArtworkImage } from "./ArtworkImage";
import { Logo } from "./Logo";

const CORE_NAV = [
  { href: "/", label: "Home", icon: Home },
  { href: "/search", label: "Search", icon: Search },
  { href: "/discover", label: "Discover", icon: Disc3 },
  { href: "/explore", label: "Explore", icon: Compass },
];

const TAG_PILLS = [
  { href: "/explore#genres", label: "Genres & Moods" },
  { href: "/discover#new-releases", label: "New Releases" },
  { href: "/charts", label: "Charts" },
  { href: "/radio", label: "Radio" },
  { href: "/podcasts", label: "Podcasts" },
];

export function Sidebar() {
  const pathname = usePathname();
  const {
    userPlaylists,
    followedArtists,
    likedTrackIds,
    downloadedTrackIds,
    historyTracks,
    isSidebarCollapsed,
    setSidebarCollapsed,
    setCreatePlaylistOpen,
    setImportLinkOpen,
  } = usePlayer();
  const [filter, setFilter] = useState<"all" | "playlists" | "artists">("all");

  return (
    <aside
      aria-label="Primary Sidebar"
      className={`hidden md:flex shrink-0 flex-col gap-2.5 transition-[width] duration-200 ${
        isSidebarCollapsed ? "w-[76px]" : "w-64 lg:w-[260px]"
      }`}
    >
      {/* Top Card: Brand Logo + Core Nav + Quick Tags */}
      <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-secondary)] p-3.5">
        <div
          className={`flex items-center pb-4 ${
            isSidebarCollapsed ? "justify-center" : "justify-between"
          }`}
        >
          <Link href="/" aria-label="MusicVerse Home">
            <Logo collapsed={isSidebarCollapsed} />
          </Link>
          {!isSidebarCollapsed && (
            <button
              onClick={() => setSidebarCollapsed(true)}
              aria-label="Collapse sidebar"
              title="Collapse sidebar"
              className="rounded-lg p-1 text-[var(--text-secondary)] transition-colors hover:bg-[var(--bg-card)] hover:text-[var(--text-primary)]"
            >
              <PanelLeftClose className="h-4 w-4" />
            </button>
          )}
        </div>

        {isSidebarCollapsed && (
          <button
            onClick={() => setSidebarCollapsed(false)}
            aria-label="Expand sidebar"
            title="Expand sidebar"
            className="mb-2 flex w-full items-center justify-center rounded-lg py-1.5 text-[var(--text-secondary)] hover:bg-[var(--bg-card)] hover:text-[var(--text-primary)]"
          >
            <PanelLeftOpen className="h-4 w-4" />
          </button>
        )}

        <nav aria-label="Main navigation" className="space-y-1">
          {CORE_NAV.map((item) => {
            const Icon = item.icon;
            const isActive =
              item.href === "/" ? pathname === "/" : pathname.startsWith(item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                title={isSidebarCollapsed ? item.label : undefined}
                className={`flex items-center gap-3 rounded-xl px-3 py-2 text-[13px] font-semibold transition-colors ${
                  isSidebarCollapsed ? "justify-center" : ""
                } ${
                  isActive
                    ? "bg-[var(--bg-card)] text-[var(--text-primary)]"
                    : "text-[var(--text-secondary)] hover:bg-[var(--bg-card)]/60 hover:text-[var(--text-primary)]"
                }`}
              >
                <Icon
                  className={`h-4 w-4 shrink-0 ${
                    isActive ? "text-[var(--accent-text)]" : "text-current"
                  }`}
                />
                {!isSidebarCollapsed && <span className="truncate">{item.label}</span>}
              </Link>
            );
          })}
        </nav>

        {!isSidebarCollapsed && (
          <div className="mt-3.5 flex flex-wrap gap-1.5 border-t border-[var(--border-subtle)] pt-3.5">
            {TAG_PILLS.map((tag) => {
              const baseHref = tag.href.split("#")[0];
              const isActive = !tag.href.includes("#") && pathname.startsWith(baseHref);
              return (
                <Link
                  key={tag.href}
                  href={tag.href}
                  className={`rounded-full border px-2.5 py-1 text-[11px] font-medium transition-colors ${
                    isActive
                      ? "border-[#1ED760]/40 bg-[var(--accent-soft)] text-[var(--accent-text)]"
                      : "border-[var(--border-subtle)] bg-[var(--bg-card)]/70 text-[var(--text-secondary)] hover:border-[var(--border-strong)] hover:text-[var(--text-primary)]"
                  }`}
                >
                  {tag.label}
                </Link>
              );
            })}
          </div>
        )}
      </div>

      {/* Bottom Card: Your Library */}
      <div className="flex min-h-0 flex-1 flex-col rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-secondary)] p-3.5">
        <div
          className={`flex items-center pb-3 ${
            isSidebarCollapsed ? "justify-center" : "justify-between"
          }`}
        >
          <Link
            href="/library"
            className="text-sm font-bold text-[var(--text-primary)] transition-colors hover:text-[var(--accent-text)]"
          >
            {isSidebarCollapsed ? (
              <ListMusic className="h-5 w-5" />
            ) : (
              <span>Your Library</span>
            )}
          </Link>

          {!isSidebarCollapsed && (
            <div className="flex items-center gap-1.5">
              <button
                onClick={() => setImportLinkOpen(true, null)}
                aria-label="Import playlist from YouTube or Spotify"
                title="Import YouTube or Spotify Link"
                className="inline-flex items-center justify-center rounded-full border border-[#1ED760]/35 bg-[var(--accent-soft)] p-1.5 text-[var(--accent-text)] transition-colors hover:bg-[#1ED760]/20"
              >
                <Link2 className="h-3.5 w-3.5" />
              </button>
              <button
                onClick={() => setCreatePlaylistOpen(true)}
                aria-label="Create playlist"
                className="inline-flex items-center gap-1 rounded-full border border-[var(--border-subtle)] bg-[var(--bg-card)] px-2.5 py-1 text-xs font-semibold text-[var(--text-primary)] transition-colors hover:bg-[var(--bg-card-hover)]"
              >
                <Plus className="h-3.5 w-3.5" />
                Create
              </button>
            </div>
          )}
        </div>

        {!isSidebarCollapsed && userPlaylists.length > 0 && (
          <div className="flex gap-1.5 pb-2.5">
            {(["all", "playlists", "artists"] as const).map((tab) => (
              <button
                key={tab}
                onClick={() => setFilter(tab)}
                className={`rounded-full px-2.5 py-1 text-[11px] font-semibold capitalize transition-colors ${
                  filter === tab
                    ? "bg-[var(--text-primary)] text-[var(--bg-primary)]"
                    : "bg-[var(--bg-card)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                }`}
              >
                {tab}
              </button>
            ))}
          </div>
        )}

        <div className="flex-1 space-y-1.5 overflow-y-auto pr-0.5">
          {filter !== "artists" && (
            <>
              <Link
                href="/library?tab=liked"
                title="Liked Songs"
                className={`flex items-center gap-3 rounded-xl p-1.5 transition-colors hover:bg-[var(--bg-card)] ${
                  isSidebarCollapsed ? "justify-center" : ""
                }`}
              >
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-gradient-to-br from-[#6366F1] via-[#38BDF8] to-[#1ED760] text-white shadow-sm">
                  <Heart className="h-4 w-4 fill-white/90" />
                </div>
                {!isSidebarCollapsed && (
                  <div className="min-w-0">
                    <p className="truncate text-[13px] font-semibold text-[var(--text-primary)]">
                      Liked Songs
                    </p>
                    <p className="truncate text-[11px] text-[var(--text-secondary)]">
                      Playlist · {likedTrackIds.length} songs
                    </p>
                  </div>
                )}
              </Link>

              <Link
                href="/library?tab=recent"
                title="Recently Played"
                className={`flex items-center gap-3 rounded-xl p-1.5 transition-colors hover:bg-[var(--bg-card)] ${
                  isSidebarCollapsed ? "justify-center" : ""
                }`}
              >
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-[var(--bg-card)] text-[var(--text-secondary)]">
                  <History className="h-4 w-4" />
                </div>
                {!isSidebarCollapsed && (
                  <div className="min-w-0">
                    <p className="truncate text-[13px] font-semibold text-[var(--text-primary)]">
                      Recently Played
                    </p>
                    <p className="truncate text-[11px] text-[var(--text-secondary)]">
                      Auto · {historyTracks.length} tracks
                    </p>
                  </div>
                )}
              </Link>

              <Link
                href="/library?tab=playlists"
                title="Your Playlists"
                className={`flex items-center gap-3 rounded-xl p-1.5 transition-colors hover:bg-[var(--bg-card)] ${
                  isSidebarCollapsed ? "justify-center" : ""
                }`}
              >
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-[var(--bg-card)] text-[var(--text-secondary)]">
                  <ListMusic className="h-4 w-4" />
                </div>
                {!isSidebarCollapsed && (
                  <div className="min-w-0">
                    <p className="truncate text-[13px] font-semibold text-[var(--text-primary)]">
                      Your Playlists
                    </p>
                    <p className="truncate text-[11px] text-[var(--text-secondary)]">
                      {userPlaylists.length} collections
                    </p>
                  </div>
                )}
              </Link>

              {downloadedTrackIds.length > 0 && (
                <Link
                  href="/library?tab=downloaded"
                  title="Downloaded Music"
                  className={`flex items-center gap-3 rounded-xl p-1.5 transition-colors hover:bg-[var(--bg-card)] ${
                    isSidebarCollapsed ? "justify-center" : ""
                  }`}
                >
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-[var(--accent-soft)] text-[var(--accent-text)]">
                    <Download className="h-4 w-4" />
                  </div>
                  {!isSidebarCollapsed && (
                    <div className="min-w-0">
                      <p className="truncate text-[13px] font-semibold text-[var(--text-primary)]">
                        Downloaded Music
                      </p>
                      <p className="truncate text-[11px] text-[var(--text-secondary)]">
                        {downloadedTrackIds.length} saved offline
                      </p>
                    </div>
                  )}
                </Link>
              )}
            </>
          )}

          {filter !== "artists" &&
            userPlaylists.map((pl) => {
              const slugOrId = encodeURIComponent(pl.slug || String(pl.id));
              const active = pathname === `/playlist/${slugOrId}` || pathname === `/playlist/${pl.id}`;
              return (
                <Link
                  key={pl.id}
                  href={`/playlist/${slugOrId}`}
                  title={pl.title}
                  className={`flex items-center gap-3 rounded-xl p-1.5 transition-colors ${
                    isSidebarCollapsed ? "justify-center" : ""
                  } ${active ? "bg-[var(--bg-card-hover)]" : "hover:bg-[var(--bg-card)]"}`}
                >
                  <div className="h-10 w-10 shrink-0 overflow-hidden rounded-lg">
                    <ArtworkImage src={pl.artwork_path} alt={pl.title} className="h-full w-full" />
                  </div>
                  {!isSidebarCollapsed && (
                    <div className="min-w-0">
                      <p
                        className={`truncate text-[13px] font-semibold ${
                          active ? "text-[var(--accent-text)]" : "text-[var(--text-primary)]"
                        }`}
                      >
                        {pl.title}
                      </p>
                      <p className="truncate text-[11px] text-[var(--text-secondary)]">Playlist</p>
                    </div>
                  )}
                </Link>
              );
            })}

          {filter !== "playlists" &&
            followedArtists.map((ar) => {
              const slugOrId = encodeURIComponent(ar.slug || String(ar.id));
              const active = pathname === `/artist/${slugOrId}` || pathname === `/artist/${ar.id}`;
              return (
                <Link
                  key={ar.id}
                  href={`/artist/${slugOrId}`}
                  title={ar.name}
                  className={`flex items-center gap-3 rounded-xl p-1.5 transition-colors ${
                    isSidebarCollapsed ? "justify-center" : ""
                  } ${active ? "bg-[var(--bg-card-hover)]" : "hover:bg-[var(--bg-card)]"}`}
                >
                  <div className="h-10 w-10 shrink-0 overflow-hidden rounded-full">
                    <ArtworkImage src={ar.avatar_path} alt={ar.name} className="h-full w-full" />
                  </div>
                  {!isSidebarCollapsed && (
                    <div className="min-w-0">
                      <p
                        className={`truncate text-[13px] font-semibold ${
                          active ? "text-[var(--accent-text)]" : "text-[var(--text-primary)]"
                        }`}
                      >
                        {ar.name}
                      </p>
                      <p className="truncate text-[11px] text-[var(--text-secondary)]">Artist</p>
                    </div>
                  )}
                </Link>
              );
            })}
        </div>
      </div>
    </aside>
  );
}
