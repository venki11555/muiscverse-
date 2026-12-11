"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import {
  Bell,
  Check,
  ChevronLeft,
  ChevronRight,
  Crown,
  Disc3,
  Download,
  Globe,
  Library,
  Link2,
  LogOut,
  Mic,
  Moon,
  PanelRight,
  Plus,
  Search,
  Sun,
  Users,
  X,
} from "lucide-react";
import { LANGUAGES } from "@/lib/api";
import { usePlayer } from "@/context/PlayerContext";
import { Logo } from "./Logo";

interface BrowserSpeechRecognition {
  lang: string;
  interimResults: boolean;
  maxAlternatives: number;
  onresult: ((e: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null;
  onerror: (() => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
}

const NOTIFICATIONS = [
  {
    id: "n1",
    title: "MusicVerse Workspace Ready",
    subtitle: "Explore genres, moods, radio & curated collections",
    href: "/explore",
    time: "Just now",
  },
  {
    id: "n2",
    title: "Global Top Charts",
    subtitle: "Browse trending rankings across categories",
    href: "/charts",
    time: "2h ago",
  },
  {
    id: "n3",
    title: "Explore Global Languages",
    subtitle: "Telugu, Hindi, Tamil, English & 15+ scenes",
    href: "/languages",
    time: "Today",
  },
];

export function Header() {
  const router = useRouter();
  const {
    theme,
    toggleTheme,
    isRightPanelOpen,
    setRightPanelOpen,
    addRecentSearch,
    setCreatePlaylistOpen,
    setImportLinkOpen,
    activeProfile,
    defaultLanguage,
    setProfileSwitcherOpen,
    switchProfile,
    showToast,
  } = usePlayer();

  const activeLangObj = LANGUAGES.find((l) => l.iso_code === defaultLanguage);
  const avatarInitial = activeProfile?.name?.trim()?.slice(0, 1)?.toUpperCase() || "M";

  const [searchValue, setSearchValue] = useState("");
  const [voiceSupported, setVoiceSupported] = useState(false);
  const [isListening, setIsListening] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [premiumOpen, setPremiumOpen] = useState(false);
  const [selectedPlan, setSelectedPlan] = useState<"individual" | "duo" | "family">("individual");
  const [unreadCount, setUnreadCount] = useState(NOTIFICATIONS.length);

  const notifRef = useRef<HTMLDivElement>(null);
  const profileRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const win = window as unknown as Record<string, unknown>;
    if ("SpeechRecognition" in win || "webkitSpeechRecognition" in win) {
      setVoiceSupported(true);
    }
  }, []);

  useEffect(() => {
    const handleOutside = (e: MouseEvent) => {
      if (notifRef.current && !notifRef.current.contains(e.target as Node)) {
        setNotifOpen(false);
      }
      if (profileRef.current && !profileRef.current.contains(e.target as Node)) {
        setProfileOpen(false);
      }
    };
    document.addEventListener("mousedown", handleOutside);
    return () => document.removeEventListener("mousedown", handleOutside);
  }, []);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const q = searchValue.trim();
    if (!q) {
      router.push("/search");
      return;
    }
    addRecentSearch(q);
    router.push(`/search?q=${encodeURIComponent(q)}`);
  };

  const handleVoiceSearch = () => {
    const win = window as unknown as Record<string, new () => BrowserSpeechRecognition>;
    const SpeechRec = win.SpeechRecognition || win.webkitSpeechRecognition;
    if (!SpeechRec || isListening) return;
    try {
      const recognition = new SpeechRec();
      recognition.lang = "en-US";
      recognition.interimResults = false;
      recognition.maxAlternatives = 1;
      setIsListening(true);
      recognition.onresult = (event) => {
        const transcript = event.results?.[0]?.[0]?.transcript?.trim();
        if (transcript) {
          setSearchValue(transcript);
          addRecentSearch(transcript);
          router.push(`/search?q=${encodeURIComponent(transcript)}`);
        }
      };
      recognition.onerror = () => {
        setIsListening(false);
        showToast("Voice recognition unavailable or denied.", "info");
      };
      recognition.onend = () => setIsListening(false);
      recognition.start();
    } catch {
      setIsListening(false);
    }
  };

  return (
    <>
      <header className="sticky top-0 z-30 flex h-16 shrink-0 items-center justify-between gap-3 bg-[var(--bg-secondary)]/90 px-4 backdrop-blur-md sm:px-6">
        {/* Left: Mobile Logo + Search Pill */}
        <div className="flex min-w-0 flex-1 items-center gap-2.5">
          <Link href="/" aria-label="MusicVerse Home" className="shrink-0 md:hidden">
            <Logo collapsed />
          </Link>

          <div className="hidden items-center gap-1 lg:flex">
            <button
              type="button"
              onClick={() => router.back()}
              aria-label="Go back"
              className="flex h-8 w-8 items-center justify-center rounded-full bg-[var(--bg-card)] text-[var(--text-secondary)] transition-colors hover:bg-[var(--bg-card-hover)] hover:text-[var(--text-primary)]"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => router.forward()}
              aria-label="Go forward"
              className="flex h-8 w-8 items-center justify-center rounded-full bg-[var(--bg-card)] text-[var(--text-secondary)] transition-colors hover:bg-[var(--bg-card-hover)] hover:text-[var(--text-primary)]"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>

          <form
            onSubmit={handleSearchSubmit}
            className="relative flex w-full max-w-sm min-w-0 items-center"
          >
            <Search className="pointer-events-none absolute left-3.5 h-4 w-4 text-[var(--text-secondary)]" />
            <input
              type="search"
              value={searchValue}
              onChange={(e) => setSearchValue(e.target.value)}
              placeholder="Search songs, artists, podcasts..."
              aria-label="Search songs, artists, podcasts"
              className="h-9 w-full min-w-0 rounded-full border border-[var(--border-subtle)] bg-[var(--bg-card)] pl-10 pr-10 text-xs text-[var(--text-primary)] placeholder:text-[var(--text-secondary)] transition-all hover:bg-[var(--bg-card-hover)] focus:border-[#1ED760]/60 focus:bg-[var(--bg-card-hover)] focus:outline-none sm:text-sm"
            />
            {searchValue && (
              <button
                type="button"
                onClick={() => setSearchValue("")}
                aria-label="Clear search"
                className="absolute right-3 rounded-full p-0.5 text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}
            {voiceSupported && !searchValue && (
              <button
                type="button"
                onClick={handleVoiceSearch}
                aria-label="Voice search"
                className={`absolute right-2.5 rounded-full p-1 transition-colors ${
                  isListening
                    ? "bg-[#1ED760] text-black"
                    : "text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                }`}
              >
                <Mic className="h-3.5 w-3.5" />
              </button>
            )}
          </form>
        </div>

        {/* Right: Theme Toggle + Explore Premium + Notifications + Panel Toggle + Gradient Avatar */}
        <div className="flex shrink-0 items-center gap-2 sm:gap-2.5">
          <button
            type="button"
            onClick={toggleTheme}
            aria-label={theme === "dark" ? "Switch to Light Theme" : "Switch to Dark Theme"}
            title={theme === "dark" ? "Switch to Light Theme" : "Switch to Dark Theme"}
            className="flex h-9 w-9 items-center justify-center rounded-full border border-[var(--border-subtle)] bg-[var(--bg-card)] text-[var(--text-secondary)] transition-colors hover:bg-[var(--bg-card-hover)] hover:text-[var(--text-primary)]"
          >
            {theme === "dark" ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
          </button>

          <button
            type="button"
            onClick={() => setPremiumOpen(true)}
            className="hidden items-center gap-1.5 rounded-full bg-[var(--contrast-btn-bg)] px-4 py-1.5 text-xs font-bold text-[var(--contrast-btn-text)] shadow-sm transition-transform hover:scale-105 sm:inline-flex"
          >
            Explore Premium
          </button>

          {/* Notifications Dropdown */}
          <div className="relative" ref={notifRef}>
            <button
              type="button"
              onClick={() => {
                setNotifOpen((p) => !p);
                setUnreadCount(0);
                setProfileOpen(false);
              }}
              aria-label="Notifications"
              title="Notifications"
              className="relative flex h-9 w-9 items-center justify-center rounded-full border border-[var(--border-subtle)] bg-[var(--bg-card)] text-[var(--text-secondary)] transition-colors hover:bg-[var(--bg-card-hover)] hover:text-[var(--text-primary)]"
            >
              <Bell className="h-4 w-4" />
              {unreadCount > 0 && (
                <span className="absolute right-2 top-2 h-1.5 w-1.5 rounded-full bg-[#1ED760]" />
              )}
            </button>

            <AnimatePresence>
              {notifOpen && (
                <motion.div
                  initial={{ opacity: 0, y: 6, scale: 0.97 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: 6, scale: 0.97 }}
                  transition={{ duration: 0.16 }}
                  className="absolute right-0 mt-2 w-80 overflow-hidden rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-secondary)] p-2 shadow-2xl"
                >
                  <div className="flex items-center justify-between px-2.5 py-2">
                    <span className="text-xs font-bold uppercase tracking-wider text-[var(--text-secondary)]">
                      What&apos;s New
                    </span>
                    <Disc3 className="h-3.5 w-3.5 text-[var(--accent-text)]" />
                  </div>
                  <div className="space-y-1">
                    {NOTIFICATIONS.map((item) => (
                      <Link
                        key={item.id}
                        href={item.href}
                        onClick={() => setNotifOpen(false)}
                        className="block rounded-lg p-2.5 transition-colors hover:bg-[var(--bg-card)]"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <p className="text-xs font-bold text-[var(--text-primary)]">
                            {item.title}
                          </p>
                          <span className="shrink-0 text-[10px] text-[var(--text-secondary)]">
                            {item.time}
                          </span>
                        </div>
                        <p className="mt-0.5 text-xs text-[var(--text-secondary)]">
                          {item.subtitle}
                        </p>
                      </Link>
                    ))}
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          <button
            type="button"
            onClick={() => setRightPanelOpen(!isRightPanelOpen)}
            aria-label="Toggle Now Playing Panel"
            title="Now Playing"
            className={`hidden h-9 w-9 items-center justify-center rounded-full border border-[var(--border-subtle)] transition-colors xl:flex ${
              isRightPanelOpen
                ? "bg-[var(--accent-soft)] text-[var(--accent-text)]"
                : "bg-[var(--bg-card)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
            }`}
          >
            <PanelRight className="h-4 w-4" />
          </button>

          {/* Gradient Profile Avatar */}
          <div className="relative" ref={profileRef}>
            <button
              type="button"
              onClick={() => {
                setProfileOpen((p) => !p);
                setNotifOpen(false);
              }}
              aria-label="User Profile Menu"
              className="flex h-9 items-center gap-2 rounded-full border border-[var(--border-subtle)] bg-[var(--bg-card)] pl-1 pr-2.5 text-xs font-bold text-[var(--text-primary)] transition-transform hover:scale-[1.03] sm:pr-3"
            >
              <span className="flex h-7 w-7 items-center justify-center rounded-full bg-gradient-to-br from-[#34D399] via-[#38BDF8] to-[#8B5CF6] text-xs font-black text-black">
                {avatarInitial}
              </span>
              <span className="hidden max-w-[90px] truncate sm:inline">
                {activeProfile?.name || "Profile"}
              </span>
            </button>

            <AnimatePresence>
              {profileOpen && (
                <motion.div
                  initial={{ opacity: 0, y: 6, scale: 0.97 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: 6, scale: 0.97 }}
                  transition={{ duration: 0.16 }}
                  className="absolute right-0 mt-2 w-64 overflow-hidden rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-secondary)] p-1.5 shadow-2xl"
                >
                  <div className="border-b border-[var(--border-subtle)] px-3 py-2.5">
                    <p className="truncate text-sm font-bold text-[var(--text-primary)]">
                      {activeProfile?.name || "MusicVerse Profile"}
                    </p>
                    <p className="text-xs text-[var(--text-secondary)]">
                      {activeLangObj ? `${activeLangObj.native_name} · ${activeLangObj.name}` : defaultLanguage.toUpperCase()} · Private Library
                    </p>
                  </div>

                  <div className="py-1">
                    <button
                      type="button"
                      onClick={() => {
                        setProfileOpen(false);
                        setProfileSwitcherOpen(true);
                      }}
                      className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-left text-xs font-semibold text-[var(--text-primary)] hover:bg-[var(--bg-card)]"
                    >
                      <Users className="h-4 w-4 text-[var(--accent-text)]" />
                      Switch User / Add Profile
                    </button>
                    <Link
                      href="/library"
                      onClick={() => setProfileOpen(false)}
                      className="flex items-center gap-2.5 rounded-lg px-3 py-2 text-xs font-semibold text-[var(--text-primary)] hover:bg-[var(--bg-card)]"
                    >
                      <Library className="h-4 w-4 text-[var(--text-secondary)]" />
                      Your Library
                    </Link>
                    <Link
                      href="/library?tab=downloaded"
                      onClick={() => setProfileOpen(false)}
                      className="flex items-center gap-2.5 rounded-lg px-3 py-2 text-xs font-semibold text-[var(--text-primary)] hover:bg-[var(--bg-card)]"
                    >
                      <Download className="h-4 w-4 text-[var(--text-secondary)]" />
                      Downloaded Music
                    </Link>
                    <Link
                      href="/languages"
                      onClick={() => setProfileOpen(false)}
                      className="flex items-center gap-2.5 rounded-lg px-3 py-2 text-xs font-semibold text-[var(--text-primary)] hover:bg-[var(--bg-card)]"
                    >
                      <Globe className="h-4 w-4 text-[var(--text-secondary)]" />
                      Language Preferences
                    </Link>
                    <button
                      type="button"
                      onClick={() => {
                        setProfileOpen(false);
                        setCreatePlaylistOpen(true);
                      }}
                      className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-left text-xs font-semibold text-[var(--text-primary)] hover:bg-[var(--bg-card)]"
                    >
                      <Plus className="h-4 w-4 text-[var(--text-secondary)]" />
                      Create Playlist
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setProfileOpen(false);
                        setImportLinkOpen(true, null);
                      }}
                      className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-left text-xs font-semibold text-[var(--accent-text)] hover:bg-[var(--bg-card)]"
                    >
                      <Link2 className="h-4 w-4" />
                      Import YT / Spotify Link
                    </button>
                  </div>

                  <div className="border-t border-[var(--border-subtle)] pt-1">
                    <button
                      type="button"
                      onClick={() => {
                        toggleTheme();
                        setProfileOpen(false);
                      }}
                      className="flex w-full items-center justify-between rounded-lg px-3 py-2 text-xs font-semibold text-[var(--text-primary)] hover:bg-[var(--bg-card)]"
                    >
                      <span className="flex items-center gap-2.5">
                        {theme === "dark" ? (
                          <Sun className="h-4 w-4 text-[var(--text-secondary)]" />
                        ) : (
                          <Moon className="h-4 w-4 text-[var(--text-secondary)]" />
                        )}
                        {theme === "dark" ? "Light Appearance" : "Dark Appearance"}
                      </span>
                      <span className="rounded bg-[var(--bg-card)] px-1.5 py-0.5 text-[10px] uppercase text-[var(--text-secondary)]">
                        {theme}
                      </span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setProfileOpen(false);
                        switchProfile(null);
                      }}
                      className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-left text-xs font-semibold text-rose-500 hover:bg-rose-500/10"
                    >
                      <LogOut className="h-4 w-4" />
                      Exit Profile
                    </button>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </div>
      </header>

      {/* Premium Plan Modal */}
      <AnimatePresence>
        {premiumOpen && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="fixed inset-0 z-50 flex items-center justify-center bg-[var(--modal-backdrop)] p-4 backdrop-blur-sm"
              onClick={() => setPremiumOpen(false)}
            >
              <motion.div
                initial={{ scale: 0.95, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                exit={{ scale: 0.95, opacity: 0 }}
                onClick={(e) => e.stopPropagation()}
                className="w-full max-w-md rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-secondary)] p-6 text-[var(--text-primary)] shadow-2xl"
              >
                <div className="flex items-start justify-between">
                  <div className="flex items-center gap-2.5">
                    <div className="flex h-10 w-10 items-center justify-center rounded-full bg-[#1ED760] text-black">
                      <Crown className="h-5 w-5" />
                    </div>
                    <div>
                      <h2 className="text-lg font-extrabold text-[var(--text-primary)]">MusicVerse Premium</h2>
                      <p className="text-xs text-[var(--text-secondary)]">Ad-free · High-fidelity experience</p>
                    </div>
                  </div>
                  <button
                    onClick={() => setPremiumOpen(false)}
                    aria-label="Close Premium modal"
                    className="rounded-full p-1 text-[var(--text-secondary)] hover:bg-[var(--surface-overlay)] hover:text-[var(--text-primary)]"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>

                <div className="mt-5 grid grid-cols-3 gap-2">
                  {[
                    { id: "individual" as const, name: "Individual", price: "Free Preview" },
                    { id: "duo" as const, name: "Duo", price: "2 Accounts" },
                    { id: "family" as const, name: "Family", price: "Up to 6" },
                  ].map((plan) => (
                    <button
                      key={plan.id}
                      type="button"
                      onClick={() => setSelectedPlan(plan.id)}
                      className={`rounded-xl border p-3 text-left transition-all ${
                        selectedPlan === plan.id
                          ? "border-[#1ED760] bg-[var(--accent-soft)] text-[var(--text-primary)]"
                          : "border-[var(--border-subtle)] bg-[var(--bg-card)] text-[var(--text-primary)] hover:border-[var(--border-strong)]"
                      }`}
                    >
                      <p className="text-xs font-bold">{plan.name}</p>
                      <p className="mt-1 text-[11px] text-[var(--text-secondary)]">{plan.price}</p>
                    </button>
                  ))}
                </div>

                <ul className="mt-5 space-y-2 text-xs text-[var(--text-primary)]">
                  <li className="flex items-center gap-2">
                    <Check className="h-4 w-4 text-[var(--accent-text)]" /> Clean ad-free interface
                  </li>
                  <li className="flex items-center gap-2">
                    <Check className="h-4 w-4 text-[var(--accent-text)]" /> Unlimited playlists &amp; queue control
                  </li>
                  <li className="flex items-center gap-2">
                    <Check className="h-4 w-4 text-[var(--accent-text)]" /> Fullscreen Now Playing &amp; lyrics
                  </li>
                </ul>

              <button
                type="button"
                onClick={() => {
                  setPremiumOpen(false);
                  showToast(`MusicVerse ${selectedPlan} mode active`, "success");
                }}
                className="mt-6 w-full rounded-full bg-[#1ED760] py-2.5 text-sm font-bold text-black transition-transform hover:scale-[1.02]"
              >
                Continue Listening
              </button>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
