"use client";

import React from "react";
import { usePlayer } from "@/context/PlayerContext";
import { Sidebar } from "./Sidebar";
import { Header } from "./Header";
import { NowPlayingPanel } from "./NowPlayingPanel";
import { MusicPlayer } from "./MusicPlayer";
import { MobileNavigation } from "./MobileNavigation";
import { Modal } from "./Modal";
import { ProfileGate } from "./ProfileGate";
import { ToastNotification } from "./ToastNotification";
import { LanHostBanner } from "./LanHostBanner";

export function AppLayout({ children }: { children: React.ReactNode }) {
  const { currentTrack, isPlaying } = usePlayer();
  const accent = currentTrack?.accentColor || "#1ED760";

  return (
    <div className="flex min-h-[100dvh] w-full flex-col gap-2.5 bg-[var(--bg-primary)] p-2 text-[var(--text-primary)] md:h-screen md:overflow-hidden md:p-2.5">
      {/* Main 3-Column Bento Workspace */}
      <div className="flex min-h-0 flex-1 gap-2.5 overflow-x-hidden pb-[calc(8.5rem+env(safe-area-inset-bottom))] md:pb-0">
        <Sidebar />

        <div className="relative flex min-w-0 flex-1 flex-col overflow-hidden rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-secondary)]">
          {/* Dynamic Player Ambient Atmosphere */}
          <div
            aria-hidden="true"
            style={{
              background: `radial-gradient(ellipse 75% 42% at 22% 0%, ${accent}${
                currentTrack ? (isPlaying ? "24" : "18") : "12"
              } 0%, transparent 72%)`,
            }}
            className="pointer-events-none absolute inset-x-0 top-0 h-80 transition-all duration-700"
          />
          <Header />
          <LanHostBanner />
          <main className="relative z-10 flex-1 overflow-y-auto px-4 pb-8 pt-1 sm:px-6">
            <div className="mx-auto max-w-[1440px]">{children}</div>
          </main>
        </div>

        <NowPlayingPanel />
      </div>

      <MusicPlayer />
      <MobileNavigation />
      <Modal />
      <ProfileGate />
      <ToastNotification />
    </div>
  );
}
