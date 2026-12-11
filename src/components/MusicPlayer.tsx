"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { AnimatePresence, motion } from "framer-motion";
import {
  AlertCircle,
  AudioLines,
  Check,
  ChevronDown,
  Download,
  ExternalLink,
  Heart,
  Infinity as InfinityIcon,
  Laptop2,
  ListMusic,
  Loader2,
  Maximize2,
  Mic2,
  MonitorSpeaker,
  MoreHorizontal,
  Pause,
  Play,
  Repeat,
  Repeat1,
  Shuffle,
  SkipBack,
  SkipForward,
  Speaker,
  Volume2,
  VolumeX,
} from "lucide-react";
import { usePlayer, YouTubePlayerHandle } from "@/context/PlayerContext";
import { formatDuration } from "@/lib/format";
import { ArtworkImage } from "./ArtworkImage";
import { LyricsPanel } from "./LyricsPanel";
import { QueuePanel } from "./QueuePanel";

declare global {
  interface Window {
    YT?: {
      Player: new (
        element: HTMLElement | string,
        options: {
          width?: string | number;
          height?: string | number;
          videoId?: string;
          host?: string;
          playerVars?: Record<string, string | number>;
          events?: {
            onReady?: (event: { target: YouTubePlayerHandle }) => void;
            onStateChange?: (event: { data: number }) => void;
            onError?: (event: { data: number }) => void;
          };
        }
      ) => YouTubePlayerHandle & { destroy?: () => void };
    };
    onYouTubeIframeAPIReady?: () => void;
  }
}

const OUTPUT_DEVICES = [
  { id: "browser", label: "This Web Browser", detail: "YouTube & HTML5 Audio · Active", icon: Laptop2 },
  { id: "headphones", label: "Studio Headphones", detail: "Hi-Fi Stereo Output", icon: Speaker },
  { id: "room", label: "Living Room Speaker", detail: "Connect Ready", icon: MonitorSpeaker },
];

const COMPACT_BARS = [
  { delay: 0, peak: 1 },
  { delay: 0.18, peak: 0.65 },
  { delay: 0.08, peak: 0.9 },
  { delay: 0.26, peak: 0.55 },
];

const STAGE_BARS = [
  0.38, 0.65, 0.88, 0.52, 0.96, 0.72, 0.44, 0.84, 0.92, 0.6, 0.78, 0.48, 0.86, 0.66, 0.42, 0.58,
];

function MiniEqualizer({ playing }: { playing: boolean }) {
  return (
    <span aria-hidden="true" className="inline-flex h-3.5 items-end gap-[2px]">
      {COMPACT_BARS.map((bar, i) => (
        <motion.span
          key={i}
          animate={
            playing
              ? { scaleY: [0.25, bar.peak, 0.35, bar.peak * 0.85, 0.25] }
              : { scaleY: 0.25 }
          }
          transition={
            playing
              ? { duration: 0.9 + i * 0.12, repeat: Infinity, delay: bar.delay, ease: "easeInOut" }
              : { duration: 0.2 }
          }
          style={{ originY: 1 }}
          className="h-full w-[2.5px] rounded-full bg-[#1ED760]"
        />
      ))}
    </span>
  );
}

function StageVisualizer({ playing }: { playing: boolean }) {
  return (
    <div aria-hidden="true" className="mt-3 flex h-7 items-end justify-between gap-1 px-0.5 sm:h-8">
      {STAGE_BARS.map((peak, i) => (
        <motion.span
          key={i}
          animate={
            playing
              ? {
                  scaleY: [0.22, peak, 0.32, Math.max(0.28, peak * 0.7), 0.22],
                  opacity: [0.55, 1, 0.65, 0.9, 0.55],
                }
              : { scaleY: 0.18, opacity: 0.3 }
          }
          transition={
            playing
              ? {
                  duration: 0.85 + (i % 5) * 0.14,
                  repeat: Infinity,
                  delay: (i % 4) * 0.09,
                  ease: "easeInOut",
                }
              : { duration: 0.25 }
          }
          style={{ originY: 1 }}
          className="h-full flex-1 rounded-full bg-gradient-to-t from-[#2FE0AA] via-[#38BDF8] to-[#8062FF]"
        />
      ))}
    </div>
  );
}

export function MusicPlayer() {
  const {
    currentTrack,
    activeVideoId,
    activeStreamUrl,
    activeSourceLabel,
    suggestedPlayableUrl,
    isPlaying,
    isLoadingStream,
    playbackError,
    currentTime,
    duration,
    volume,
    isMuted,
    shuffle,
    repeat,
    autoMix,
    isAutoMixing,
    autoMixTarget,
    likedTrackIds,
    downloadedTrackIds,
    theme,
    isFullScreenPlayer,
    isRightPanelOpen,
    rightPanelTab,
    togglePlay,
    nextTrack,
    prevTrack,
    seek,
    syncAudioTime,
    setVolume,
    toggleMute,
    toggleShuffle,
    cycleRepeat,
    toggleAutoMix,
    remixNext,
    toggleLikeTrack,
    toggleDownloadTrack,
    setFullScreenPlayer,
    setRightPanelOpen,
    setRightPanelTab,
    registerYouTubePlayer,
    handleYouTubeStateChange,
    handleYouTubeError,
    handleAudioEnded,
    handleAudioError,
    showToast,
  } = usePlayer();

  const [deviceMenuOpen, setDeviceMenuOpen] = useState(false);
  const [selectedDevice, setSelectedDevice] = useState("browser");
  const [fsTab, setFsTab] = useState<"lyrics" | "queue" | "related">("lyrics");
  const [stageRect, setStageRect] = useState<{ top: number; left: number; width: number; height: number } | null>(null);

  const deviceRef = useRef<HTMLDivElement>(null);
  const stageBoxRef = useRef<HTMLDivElement>(null);
  const ytContainerRef = useRef<HTMLDivElement>(null);
  const ytInstanceRef = useRef<(YouTubePlayerHandle & { destroy?: () => void }) | null>(null);

  const stateCbRef = useRef(handleYouTubeStateChange);
  const errorCbRef = useRef(handleYouTubeError);
  const registerCbRef = useRef(registerYouTubePlayer);
  stateCbRef.current = handleYouTubeStateChange;
  errorCbRef.current = handleYouTubeError;
  registerCbRef.current = registerYouTubePlayer;

  useEffect(() => {
    const onOutside = (e: MouseEvent) => {
      if (deviceRef.current && !deviceRef.current.contains(e.target as Node)) {
        setDeviceMenuOpen(false);
      }
    };
    document.addEventListener("mousedown", onOutside);
    return () => document.removeEventListener("mousedown", onOutside);
  }, []);

  // Initialize official YouTube IFrame API once across the whole app lifecycle
  useEffect(() => {
    if (typeof window === "undefined") return;
    let cancelled = false;

    const createPlayer = () => {
      if (cancelled || ytInstanceRef.current || !ytContainerRef.current || !window.YT?.Player) return;
      const hostEl = document.createElement("div");
      ytContainerRef.current.innerHTML = "";
      ytContainerRef.current.appendChild(hostEl);

      const player = new window.YT.Player(hostEl, {
        width: "100%",
        height: "100%",
        host: "https://www.youtube.com",
        playerVars: {
          autoplay: 1,
          controls: 0,
          fs: 0,
          iv_load_policy: 3,
          disablekb: 1,
          playsinline: 1,
          rel: 0,
          modestbranding: 1,
          enablejsapi: 1,
          origin: window.location.origin,
        },
        events: {
          onReady: (e) => {
            if (!cancelled) {
              registerCbRef.current(e.target);
            }
          },
          onStateChange: (e) => {
            if (!cancelled) {
              stateCbRef.current(e.data);
            }
          },
          onError: (e) => {
            if (!cancelled) {
              errorCbRef.current(e.data);
            }
          },
        },
      });
      ytInstanceRef.current = player;
    };

    if (window.YT?.Player) {
      createPlayer();
    } else {
      const prevReady = window.onYouTubeIframeAPIReady;
      window.onYouTubeIframeAPIReady = () => {
        prevReady?.();
        createPlayer();
      };
      if (!document.querySelector('script[src="https://www.youtube.com/iframe_api"]')) {
        const script = document.createElement("script");
        script.src = "https://www.youtube.com/iframe_api";
        script.async = true;
        document.head.appendChild(script);
      }
    }

    return () => {
      cancelled = true;
      registerCbRef.current(null);
      try {
        ytInstanceRef.current?.destroy?.();
      } catch {
        // ignore
      }
      ytInstanceRef.current = null;
    };
  }, []);

  // Poll YouTube IFrame playback time & duration accurately
  useEffect(() => {
    if (!activeVideoId || activeStreamUrl || !isPlaying) return;
    const id = window.setInterval(() => {
      const player = ytInstanceRef.current;
      if (!player) return;
      try {
        const cur = player.getCurrentTime();
        const dur = player.getDuration();
        if (Number.isFinite(cur)) {
          syncAudioTime(cur, Number.isFinite(dur) && dur > 0 ? dur : duration);
        }
      } catch {
        // ignore
      }
    }, 300);
    return () => window.clearInterval(id);
  }, [activeVideoId, activeStreamUrl, isPlaying, duration, syncAudioTime]);

  // Measure the single Fullscreen artwork stage so YouTube docks cleanly inside it with zero duplicate boxes
  useEffect(() => {
    if (!isFullScreenPlayer || !activeVideoId || Boolean(activeStreamUrl)) {
      setStageRect(null);
      return;
    }

    const updateRect = () => {
      const el = stageBoxRef.current;
      if (!el) return;
      const r = el.getBoundingClientRect();
      if (r.width >= 150 && r.height >= 150) {
        setStageRect({ top: r.top, left: r.left, width: r.width, height: r.height });
      }
    };

    updateRect();
    const raf = window.requestAnimationFrame(updateRect);
    const ro =
      typeof ResizeObserver !== "undefined" && stageBoxRef.current
        ? new ResizeObserver(updateRect)
        : null;
    if (ro && stageBoxRef.current) ro.observe(stageBoxRef.current);
    window.addEventListener("resize", updateRect);
    window.addEventListener("scroll", updateRect, true);
    return () => {
      window.cancelAnimationFrame(raf);
      ro?.disconnect();
      window.removeEventListener("resize", updateRect);
      window.removeEventListener("scroll", updateRect, true);
    };
  }, [isFullScreenPlayer, activeVideoId, activeStreamUrl, currentTrack?.id, playbackError]);

  const showYouTubeShell = Boolean(activeVideoId && !activeStreamUrl);
  const isLiked = currentTrack ? likedTrackIds.includes(currentTrack.id) : false;
  const isDownloaded = currentTrack ? downloadedTrackIds.includes(currentTrack.id) : false;
  const progressPct = duration > 0 ? Math.min(100, (currentTime / duration) * 100) : 0;
  const accentHex = currentTrack?.accentColor || "#1ED760";

  const openPanelTab = (tab: "lyrics" | "queue") => {
    if (isRightPanelOpen && rightPanelTab === tab) {
      setRightPanelOpen(false);
    } else {
      setRightPanelTab(tab);
      setRightPanelOpen(true);
    }
  };

  const handleShareTrack = async () => {
    if (!currentTrack) return;
    const url =
      typeof window !== "undefined"
        ? `${window.location.origin}/search?q=${encodeURIComponent(currentTrack.title)}`
        : "";
    try {
      await navigator.clipboard.writeText(`${currentTrack.title} — ${url}`);
      showToast("Track link copied to clipboard", "success");
    } catch {
      showToast(`Share "${currentTrack.title}"`, "info");
    }
  };

  const artistHref = currentTrack?.primary_artist
    ? `/artist/${encodeURIComponent(currentTrack.primary_artist.slug || String(currentTrack.primary_artist.id))}`
    : null;

  return (
    <>
      <audio
        id="musicverse-audio"
        preload="auto"
        playsInline
        onTimeUpdate={(e) => syncAudioTime(e.currentTarget.currentTime, e.currentTarget.duration, "a")}
        onLoadedMetadata={(e) => syncAudioTime(e.currentTarget.currentTime, e.currentTarget.duration, "a")}
        onEnded={() => handleAudioEnded("a")}
        onError={() => handleAudioError("a")}
        className="hidden"
      />
      <audio
        id="musicverse-audio-b"
        preload="auto"
        playsInline
        onTimeUpdate={(e) => syncAudioTime(e.currentTarget.currentTime, e.currentTarget.duration, "b")}
        onLoadedMetadata={(e) => syncAudioTime(e.currentTarget.currentTime, e.currentTarget.duration, "b")}
        onEnded={() => handleAudioEnded("b")}
        onError={() => handleAudioError("b")}
        className="hidden"
      />

      {/* Single persistent YouTube IFrame host (never unmounted between tracks or minimize/expand) */}
      <div
        id="musicverse-yt-shell"
        style={
          showYouTubeShell && isFullScreenPlayer && stageRect
            ? {
                position: "fixed",
                top: stageRect.top,
                left: stageRect.left,
                width: stageRect.width,
                height: stageRect.height,
                zIndex: 115,
              }
            : undefined
        }
        className={
          !showYouTubeShell
            ? "pointer-events-none fixed -left-[9999px] top-0 h-[200px] w-[200px] opacity-0"
            : isFullScreenPlayer && stageRect
              ? "overflow-hidden rounded-[24px] bg-black shadow-2xl ring-1 ring-white/15"
              : "fixed bottom-[calc(9.25rem+env(safe-area-inset-bottom))] right-3 z-30 h-[200px] w-[200px] overflow-hidden rounded-2xl border border-white/15 bg-black shadow-2xl md:bottom-24 md:right-5"
        }
      >
        <div ref={ytContainerRef} className="h-full w-full" />
      </div>

      <footer
        aria-label="Music player controls"
        className="fixed inset-x-0 bottom-[calc(4rem+env(safe-area-inset-bottom))] z-40 shrink-0 border-t border-[var(--border-subtle)] bg-[var(--bg-secondary)]/95 px-3 py-2 backdrop-blur-xl sm:px-4 sm:py-2.5 md:static md:bottom-0 md:rounded-2xl md:border md:border-[var(--border-subtle)]"
      >
        <div className="flex items-center justify-between gap-4">
          {/* Left: Track Info */}
          <div className="flex min-w-0 flex-1 items-center gap-3 md:w-[30%] md:flex-none">
            <button
              onClick={() => currentTrack && setFullScreenPlayer(true)}
              disabled={!currentTrack}
              className={`relative h-12 w-12 shrink-0 overflow-hidden rounded-md bg-[var(--bg-card)] transition-all duration-300 sm:h-14 sm:w-14 ${
                isPlaying ? "ring-2 ring-[#1ED760]/55 shadow-[0_0_16px_rgba(30,215,96,0.28)]" : ""
              }`}
              aria-label="Expand full screen player"
            >
              <ArtworkImage
                src={currentTrack?.artwork_path ?? currentTrack?.album?.artwork_path}
                alt={currentTrack?.title ?? "Idle"}
                className={`h-full w-full transition-transform duration-500 ${
                  isPlaying ? "scale-[1.04]" : "scale-100"
                }`}
              />
            </button>
            <div className="min-w-0 flex-1">
              {currentTrack ? (
                <>
                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => setFullScreenPlayer(true)}
                      className="block max-w-full truncate text-left text-sm font-semibold text-[var(--text-primary)] hover:underline"
                    >
                      {currentTrack.title}
                    </button>
                    {isPlaying && <MiniEqualizer playing={isPlaying} />}
                  </div>
                  <p className="truncate text-xs text-[var(--text-secondary)]">
                    {playbackError ? (
                      <span className="inline-flex items-center gap-1 text-rose-400">
                        <AlertCircle className="h-3 w-3 shrink-0" />
                        <span className="truncate">{playbackError}</span>
                      </span>
                    ) : artistHref ? (
                      <Link href={artistHref} className="hover:underline">
                        {currentTrack.primary_artist?.name}
                      </Link>
                    ) : (
                      currentTrack.primary_artist?.name ?? "MUSICVERSE"
                    )}
                  </p>
                </>
              ) : (
                <>
                  <p className="truncate text-sm font-semibold text-[var(--text-primary)]">
                    MUSICVERSE Player
                  </p>
                  <p className="truncate text-xs text-[var(--text-secondary)]">
                    Select any song to start listening
                  </p>
                </>
              )}
            </div>
            {currentTrack && (
              <div className="flex shrink-0 items-center gap-0.5">
                <button
                  onClick={() => toggleLikeTrack(currentTrack.id, currentTrack)}
                  aria-label={isLiked ? "Unlike current song" : "Like current song"}
                  className="rounded-full p-1.5 text-[var(--text-secondary)] transition-colors hover:text-[var(--accent-text)]"
                >
                  <Heart className={`h-4 w-4 ${isLiked ? "fill-[#1ED760] text-[#1ED760]" : ""}`} />
                </button>
                <button
                  onClick={() => toggleDownloadTrack(currentTrack.id, currentTrack)}
                  aria-label={isDownloaded ? "Remove offline save" : "Save to Downloaded Music"}
                  title={isDownloaded ? "Saved Offline" : "Save for Offline Session"}
                  className={`hidden rounded-full p-1.5 transition-colors sm:inline-flex ${
                    isDownloaded
                      ? "text-[var(--accent-text)]"
                      : "text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                  }`}
                >
                  <Download className="h-4 w-4" />
                </button>
              </div>
            )}
          </div>

          {/* Center: Controls & Progress */}
          <div className="flex flex-col items-center gap-1.5 md:w-[40%] md:max-w-xl">
            <div className="flex items-center gap-4">
              <button
                onClick={toggleShuffle}
                aria-label="Toggle shuffle"
                className={`hidden sm:inline-flex transition-colors ${
                  shuffle
                    ? "text-[var(--accent-text)]"
                    : "text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                }`}
              >
                <Shuffle className="h-4 w-4" />
              </button>

              <button
                onClick={prevTrack}
                disabled={!currentTrack}
                aria-label="Previous track"
                className="text-[var(--text-secondary)] hover:text-[var(--text-primary)] disabled:opacity-40"
              >
                <SkipBack className="h-5 w-5 fill-current" />
              </button>

              <button
                onClick={togglePlay}
                disabled={!currentTrack || isLoadingStream}
                aria-label={isPlaying ? "Pause" : "Play"}
                className="flex h-9 w-9 items-center justify-center rounded-full bg-[var(--contrast-btn-bg)] text-[var(--contrast-btn-text)] shadow-sm transition-transform hover:scale-105 disabled:opacity-40"
              >
                {isLoadingStream ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : isPlaying ? (
                  <Pause className="h-4 w-4 fill-current" />
                ) : (
                  <Play className="ml-0.5 h-4 w-4 fill-current" />
                )}
              </button>

              <button
                onClick={nextTrack}
                disabled={!currentTrack}
                aria-label="Next track"
                className="text-[var(--text-secondary)] hover:text-[var(--text-primary)] disabled:opacity-40"
              >
                <SkipForward className="h-5 w-5 fill-current" />
              </button>

              <button
                onClick={cycleRepeat}
                aria-label={`Repeat mode: ${repeat}`}
                className={`hidden sm:inline-flex transition-colors ${
                  repeat !== "off"
                    ? "text-[var(--accent-text)]"
                    : "text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                }`}
              >
                {repeat === "one" ? <Repeat1 className="h-4 w-4" /> : <Repeat className="h-4 w-4" />}
              </button>

              <button
                onClick={toggleAutoMix}
                disabled={!currentTrack && !autoMix}
                aria-label={autoMix ? "Disable AutoMix transitions" : "Enable AutoMix transitions"}
                title={
                  isAutoMixing && autoMixTarget
                    ? `AutoMix · Mixing into ${autoMixTarget.title}`
                    : autoMix
                      ? "AutoMix On — blends into next track & continues"
                      : "AutoMix Off"
                }
                className={`hidden sm:inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-bold transition-colors ${
                  isAutoMixing
                    ? "bg-[var(--accent-soft)] text-[var(--accent-text)] ring-1 ring-[#1ED760]/45"
                    : autoMix
                      ? "bg-[var(--accent-soft)] text-[var(--accent-text)] hover:bg-[#1ED760]/20"
                      : "text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                }`}
              >
                <InfinityIcon className={`h-3.5 w-3.5 ${isAutoMixing ? "animate-pulse" : ""}`} />
                <span className="hidden lg:inline">{isAutoMixing ? "Mixing" : "AutoMix"}</span>
              </button>
            </div>

            <div className="hidden w-full items-center gap-2 md:flex">
              <span className="w-9 text-right text-[11px] tabular-nums text-[var(--text-secondary)]">
                {formatDuration(currentTime)}
              </span>
              <input
                type="range"
                min={0}
                max={duration || 100}
                step={0.5}
                value={currentTime}
                disabled={!currentTrack}
                onChange={(e) => seek(Number(e.target.value))}
                aria-label="Playback progress"
                style={{
                  background: `linear-gradient(to right, #1ED760 ${progressPct}%, var(--progress-track) ${progressPct}%)`,
                }}
                className="h-1 w-full cursor-pointer appearance-none rounded-full accent-[#1ED760]"
              />
              <span className="w-9 text-left text-[11px] tabular-nums text-[var(--text-secondary)]">
                {formatDuration(duration)}
              </span>
            </div>
          </div>

          {/* Right: Lyrics, Queue, Device Picker, Volume, Fullscreen */}
          <div className="hidden items-center justify-end gap-2 md:flex md:w-[30%]">
            <button
              onClick={() => openPanelTab("lyrics")}
              aria-label="Lyrics"
              title="Lyrics"
              className={`p-1.5 transition-colors ${
                isRightPanelOpen && rightPanelTab === "lyrics"
                  ? "text-[var(--accent-text)]"
                  : "text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
              }`}
            >
              <Mic2 className="h-4 w-4" />
            </button>

            <button
              onClick={() => openPanelTab("queue")}
              aria-label="Queue"
              title="Queue"
              className={`p-1.5 transition-colors ${
                isRightPanelOpen && rightPanelTab === "queue"
                  ? "text-[var(--accent-text)]"
                  : "text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
              }`}
            >
              <ListMusic className="h-4 w-4" />
            </button>

            <div className="relative" ref={deviceRef}>
              <button
                type="button"
                onClick={() => setDeviceMenuOpen((p) => !p)}
                aria-label="Select playback device"
                title="Connect to a device"
                className={`p-1.5 transition-colors ${
                  deviceMenuOpen
                    ? "text-[var(--accent-text)]"
                    : "text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                }`}
              >
                <MonitorSpeaker className="h-4 w-4" />
              </button>

              <AnimatePresence>
                {deviceMenuOpen && (
                  <motion.div
                    initial={{ opacity: 0, y: 8, scale: 0.96 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, y: 8, scale: 0.96 }}
                    transition={{ duration: 0.15 }}
                    className="absolute bottom-11 right-0 z-50 w-72 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-secondary)] p-3 shadow-2xl"
                  >
                    <p className="px-2 pb-2 text-xs font-bold uppercase tracking-wider text-[var(--text-secondary)]">
                      Connect to a device
                    </p>
                    <div className="space-y-1">
                      {OUTPUT_DEVICES.map((dev) => {
                        const DevIcon = dev.icon;
                        const active = selectedDevice === dev.id;
                        return (
                          <button
                            key={dev.id}
                            type="button"
                            onClick={() => {
                              setSelectedDevice(dev.id);
                              setDeviceMenuOpen(false);
                              showToast(`Audio output set to ${dev.label}`, "success");
                            }}
                            className={`flex w-full items-center justify-between rounded-lg px-2.5 py-2 text-left transition-colors ${
                              active
                                ? "bg-[var(--accent-soft)] text-[var(--accent-text)]"
                                : "text-[var(--text-primary)] hover:bg-[var(--bg-card)]"
                            }`}
                          >
                            <div className="flex items-center gap-2.5">
                              <DevIcon className="h-4 w-4 shrink-0" />
                              <div>
                                <p className="text-xs font-semibold">{dev.label}</p>
                                <p className="text-[10px] text-[var(--text-secondary)]">{dev.detail}</p>
                              </div>
                            </div>
                            {active && <Check className="h-4 w-4 shrink-0" />}
                          </button>
                        );
                      })}
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>

            <div className="flex items-center gap-2 pl-1">
              <button
                onClick={toggleMute}
                aria-label={isMuted ? "Unmute" : "Mute"}
                className="text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
              >
                {isMuted || volume === 0 ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
              </button>
              <input
                type="range"
                min={0}
                max={1}
                step={0.01}
                value={isMuted ? 0 : volume}
                onChange={(e) => setVolume(Number(e.target.value))}
                aria-label="Volume"
                className="h-1 w-20 cursor-pointer accent-[#1ED760] lg:w-24"
              />
            </div>

            <button
              onClick={() => currentTrack && setFullScreenPlayer(true)}
              disabled={!currentTrack}
              aria-label="Full screen player"
              title="Open full screen player"
              className="p-1.5 text-[var(--text-secondary)] hover:text-[var(--text-primary)] disabled:opacity-40"
            >
              <Maximize2 className="h-4 w-4" />
            </button>
          </div>
        </div>
      </footer>

      {/* Immersive Fullscreen Now Playing Experience */}
      <AnimatePresence>
        {isFullScreenPlayer && currentTrack && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            className="fixed inset-0 z-[100] overflow-hidden bg-[var(--bg-primary)] text-[var(--text-primary)]"
          >
            <div className="pointer-events-none absolute inset-0 overflow-hidden bg-[var(--bg-primary)]">
              {(currentTrack.artwork_path ?? currentTrack.album?.artwork_path) && (
                <motion.img
                  src={currentTrack.artwork_path ?? currentTrack.album?.artwork_path ?? ""}
                  alt=""
                  aria-hidden="true"
                  animate={
                    isPlaying
                      ? { scale: [1.18, 1.28, 1.18], opacity: [0.22, 0.34, 0.22] }
                      : { scale: 1.18, opacity: 0.16 }
                  }
                  transition={
                    isPlaying ? { duration: 7, repeat: Infinity, ease: "easeInOut" } : { duration: 0.4 }
                  }
                  className="h-full w-full object-cover blur-[110px]"
                />
              )}
              <div
                className="absolute inset-0"
                style={{
                  background:
                    theme === "light"
                      ? `radial-gradient(ellipse at 18% 42%, ${accentHex}2B 0%, rgba(238,241,246,0.88) 48%, #eef1f6 80%)`
                      : `radial-gradient(ellipse at 16% 46%, ${accentHex}38 0%, rgba(8,9,12,0.88) 46%, #08090C 78%)`,
                }}
              />
            </div>

            <div className="relative z-10 flex h-full w-full flex-col overflow-y-auto px-4 pb-[calc(1.5rem+env(safe-area-inset-bottom))] pt-4 sm:px-8 sm:pb-8 sm:pt-7 lg:px-10">
              <header className="grid shrink-0 grid-cols-3 items-center">
                <button
                  onClick={() => setFullScreenPlayer(false)}
                  aria-label="Minimize player"
                  className="flex h-11 w-11 items-center justify-center rounded-full border border-[var(--border-subtle)] bg-[var(--surface-overlay)] text-[var(--text-primary)] transition-colors hover:bg-[var(--surface-overlay-hover)]"
                >
                  <ChevronDown className="h-5 w-5" />
                </button>
                <div className="min-w-0 text-center leading-tight">
                  <p className="text-[11px] font-bold uppercase tracking-[0.12em] text-[var(--text-secondary)]">
                    {activeSourceLabel === "YouTube Music" ? "Now playing" : activeSourceLabel}
                  </p>
                  <p className="truncate text-sm font-bold text-[var(--text-primary)]">
                    {currentTrack.album?.title ?? "Your queue"}
                  </p>
                </div>
                <div className="flex justify-end">
                  <button
                    onClick={handleShareTrack}
                    aria-label="More track options"
                    className="flex h-11 w-11 items-center justify-center rounded-full border border-[var(--border-subtle)] bg-[var(--surface-overlay)] text-[var(--text-primary)] transition-colors hover:bg-[var(--surface-overlay-hover)]"
                  >
                    <MoreHorizontal className="h-5 w-5" />
                  </button>
                </div>
              </header>

              <main className="mx-auto grid w-full max-w-[1064px] flex-1 grid-cols-1 items-center gap-4 py-3 lg:grid-cols-[minmax(300px,380px)_minmax(0,1fr)] lg:gap-[clamp(48px,12.5vw,180px)] lg:py-5">
                <section className="mx-auto w-full max-w-[270px] sm:max-w-[360px] lg:mx-0">
                  <div className="relative">
                    {isPlaying && (
                      <motion.div
                        aria-hidden="true"
                        animate={{ opacity: [0.3, 0.65, 0.3], scale: [0.98, 1.03, 0.98] }}
                        transition={{ duration: 3.2, repeat: Infinity, ease: "easeInOut" }}
                        style={{ background: `radial-gradient(circle, ${accentHex}55 0%, transparent 70%)` }}
                        className="pointer-events-none absolute -inset-4 rounded-[34px] blur-2xl"
                      />
                    )}
                    {/* Single stage slot: YouTube IFrame docks cleanly inside when playing YouTube; otherwise shows crisp album art */}
                    <div
                      ref={stageBoxRef}
                      className={`relative aspect-square w-full overflow-hidden rounded-[24px] shadow-2xl ring-1 ring-[var(--border-subtle)] ${
                        showYouTubeShell ? "bg-black" : "bg-[var(--bg-card)]"
                      }`}
                    >
                      {!showYouTubeShell && (
                        <ArtworkImage
                          src={currentTrack.artwork_path ?? currentTrack.album?.artwork_path}
                          alt={currentTrack.title}
                          className="h-full w-full"
                        />
                      )}
                    </div>
                  </div>

                  <div className="mt-4 flex items-center justify-between gap-3 lg:mt-6">
                    <div className="min-w-0">
                      <h1 className="truncate text-lg font-extrabold tracking-tight text-[var(--text-primary)] sm:text-2xl">
                        {currentTrack.title}
                      </h1>
                      <p className="truncate text-xs text-[var(--text-secondary)] sm:text-sm">
                        {currentTrack.primary_artist?.name ?? "Unknown artist"}
                        {currentTrack.album?.title ? ` · ${currentTrack.album.title}` : ""}
                      </p>
                    </div>
                    <button
                      onClick={() => toggleLikeTrack(currentTrack.id, currentTrack)}
                      aria-label={isLiked ? "Unlike track" : "Like track"}
                      className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-[var(--border-subtle)] text-[var(--accent-text)] transition-colors hover:bg-[var(--surface-overlay)] sm:h-11 sm:w-11"
                    >
                      <Heart className={`h-[18px] w-[18px] ${isLiked ? "fill-current" : ""}`} />
                    </button>
                  </div>

                  {playbackError && (
                    <div className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-rose-500/35 bg-rose-500/12 px-3 py-2 text-xs font-medium text-rose-500">
                      <span className="inline-flex items-center gap-1.5">
                        <AlertCircle className="h-3.5 w-3.5 shrink-0" />
                        {playbackError}
                      </span>
                      {suggestedPlayableUrl && (
                        <a
                          href={suggestedPlayableUrl}
                          className="inline-flex items-center gap-1 rounded-full bg-[#1ED760] px-2.5 py-1 text-[11px] font-bold text-black"
                        >
                          Switch URL
                          <ExternalLink className="h-3 w-3" />
                        </a>
                      )}
                    </div>
                  )}

                  <StageVisualizer playing={isPlaying} />

                  <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
                    <button
                      type="button"
                      onClick={toggleAutoMix}
                      className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-[11px] font-bold transition-colors ${
                        isAutoMixing
                          ? "border-[#1ED760]/50 bg-[var(--accent-soft)] text-[var(--accent-text)]"
                          : autoMix
                            ? "border-[#1ED760]/35 bg-[var(--accent-soft)] text-[var(--accent-text)]"
                            : "border-[var(--border-subtle)] bg-[var(--surface-overlay)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                      }`}
                    >
                      <InfinityIcon className={`h-3.5 w-3.5 ${isAutoMixing ? "animate-pulse" : ""}`} />
                      {isAutoMixing && autoMixTarget
                        ? `AutoMix · Mixing into ${autoMixTarget.title}`
                        : autoMix
                          ? "AutoMix On · Continuous Remix"
                          : "AutoMix Off"}
                    </button>

                    <button
                      type="button"
                      onClick={remixNext}
                      className="inline-flex items-center gap-1.5 rounded-full border border-[var(--border-subtle)] bg-[var(--surface-overlay)] px-3 py-1 text-[11px] font-semibold text-[var(--text-primary)] transition-colors hover:border-[#1ED760]/45 hover:bg-[var(--accent-soft)] hover:text-[var(--accent-text)]"
                    >
                      <AudioLines className="h-3.5 w-3.5" />
                      Remix Next
                    </button>
                  </div>
                </section>

                <section className="hidden h-[min(58vh,520px)] min-h-[330px] flex-col overflow-hidden rounded-[28px] border border-[var(--border-subtle)] bg-[var(--glass-bg)] p-5 shadow-[var(--card-shadow)] backdrop-blur-xl sm:p-8 lg:flex">
                  <div className="flex shrink-0 gap-1 self-start rounded-full bg-[var(--surface-overlay)] p-1">
                    {(["lyrics", "queue", "related"] as const).map((tab) => (
                      <button
                        key={tab}
                        onClick={() => setFsTab(tab)}
                        className={`rounded-full px-5 py-2 text-xs font-bold capitalize transition-colors ${
                          fsTab === tab ? "bg-[#2FE0AA] text-[#06110E]" : "text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                        }`}
                      >
                        {tab}
                      </button>
                    ))}
                  </div>
                  <div className="mt-5 min-h-0 flex-1 overflow-y-auto">
                    {fsTab === "lyrics" ? (
                      <LyricsPanel />
                    ) : fsTab === "queue" ? (
                      <QueuePanel />
                    ) : (
                      <div className="flex h-full flex-col justify-center gap-5 px-1">
                        <div>
                          <p className="text-sm font-semibold text-[var(--text-secondary)]">From the album</p>
                          <p className="mt-1 text-xl font-bold text-[var(--text-primary)]">
                            {currentTrack.album?.title ?? "Single"}
                          </p>
                        </div>
                        <div>
                          <p className="text-sm font-semibold text-[var(--text-secondary)]">Artist</p>
                          <p className="mt-1 text-xl font-bold text-[var(--text-primary)]">
                            {currentTrack.primary_artist?.name ?? "Unknown artist"}
                          </p>
                        </div>
                        <div>
                          <p className="text-sm font-semibold text-[var(--text-secondary)]">Active source</p>
                          <p className="mt-1 text-base font-bold text-[var(--accent-text)]">{activeSourceLabel}</p>
                        </div>
                      </div>
                    )}
                  </div>
                </section>
              </main>

              <footer className="mx-auto w-full max-w-[740px] shrink-0">
                <div className="flex items-center gap-3">
                  <span className="w-9 text-right text-xs tabular-nums text-[var(--text-secondary)]">
                    {formatDuration(currentTime)}
                  </span>
                  <input
                    type="range"
                    min={0}
                    max={duration || 100}
                    step={0.5}
                    value={currentTime}
                    onChange={(e) => seek(Number(e.target.value))}
                    aria-label="Playback progress"
                    style={{
                      background: `linear-gradient(to right, #8062FF ${progressPct}%, var(--progress-track) ${progressPct}%)`,
                    }}
                    className="h-1.5 flex-1 cursor-pointer appearance-none rounded-full accent-[#8062FF]"
                  />
                  <span className="w-9 text-xs tabular-nums text-[var(--text-secondary)]">
                    {formatDuration(duration)}
                  </span>
                </div>
                <div className="mt-3 flex items-center justify-center gap-5 sm:mt-4 sm:gap-8">
                  <button
                    onClick={toggleShuffle}
                    aria-label="Toggle shuffle"
                    className={shuffle ? "text-[var(--accent-text)]" : "text-[var(--text-secondary)] hover:text-[var(--text-primary)]"}
                  >
                    <Shuffle className="h-5 w-5" />
                  </button>
                  <button
                    onClick={prevTrack}
                    aria-label="Previous track"
                    className="text-[var(--text-primary)] transition-transform hover:scale-105"
                  >
                    <SkipBack className="h-5 w-5 fill-current" />
                  </button>
                  <div className="relative flex items-center justify-center">
                    {isPlaying && (
                      <motion.span
                        aria-hidden="true"
                        animate={{ scale: [1, 1.24, 1], opacity: [0.45, 0, 0.45] }}
                        transition={{ duration: 2, repeat: Infinity, ease: "easeOut" }}
                        className="pointer-events-none absolute inset-0 rounded-full border-2 border-[#2FE0AA]"
                      />
                    )}
                    <button
                      onClick={togglePlay}
                      aria-label={isPlaying ? "Pause" : "Play"}
                      className="relative flex h-14 w-14 items-center justify-center rounded-full bg-[#2FE0AA] text-[#04110D] shadow-[0_12px_32px_rgba(47,224,170,0.22)] transition-transform hover:scale-105 sm:h-[68px] sm:w-[68px]"
                    >
                      {isLoadingStream ? (
                        <Loader2 className="h-6 w-6 animate-spin sm:h-7 sm:w-7" />
                      ) : isPlaying ? (
                        <Pause className="h-6 w-6 fill-current sm:h-7 sm:w-7" />
                      ) : (
                        <Play className="ml-1 h-6 w-6 fill-current sm:h-7 sm:w-7" />
                      )}
                    </button>
                  </div>
                  <button
                    onClick={nextTrack}
                    aria-label="Next track"
                    className="text-[var(--text-primary)] transition-transform hover:scale-105"
                  >
                    <SkipForward className="h-5 w-5 fill-current" />
                  </button>
                  <button
                    onClick={cycleRepeat}
                    aria-label="Change repeat mode"
                    className={repeat !== "off" ? "text-[var(--accent-text)]" : "text-[var(--text-secondary)] hover:text-[var(--text-primary)]"}
                  >
                    {repeat === "one" ? <Repeat1 className="h-5 w-5" /> : <Repeat className="h-5 w-5" />}
                  </button>
                  <button
                    onClick={toggleAutoMix}
                    aria-label={autoMix ? "AutoMix On" : "AutoMix Off"}
                    title={autoMix ? "AutoMix On (Remix & Continue)" : "AutoMix Off"}
                    className={`rounded-full p-1.5 transition-colors ${
                      autoMix ? "bg-[var(--accent-soft)] text-[var(--accent-text)]" : "text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                    }`}
                  >
                    <InfinityIcon className={`h-5 w-5 ${isAutoMixing ? "animate-pulse" : ""}`} />
                  </button>
                  <div className="ml-3 hidden items-center gap-2 sm:flex">
                    <button
                      onClick={toggleMute}
                      aria-label={isMuted ? "Unmute" : "Mute"}
                      className="text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                    >
                      {isMuted || volume === 0 ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
                    </button>
                    <input
                      type="range"
                      min={0}
                      max={1}
                      step={0.01}
                      value={isMuted ? 0 : volume}
                      onChange={(e) => setVolume(Number(e.target.value))}
                      aria-label="Volume"
                      className="h-1 w-24 cursor-pointer accent-[#2FE0AA]"
                    />
                  </div>
                </div>
              </footer>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
