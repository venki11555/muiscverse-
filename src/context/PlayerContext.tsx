"use client";

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { useQuery } from "@tanstack/react-query";
import {
  Album,
  Artist,
  Playlist,
  RepeatMode,
  RightPanelTab,
  ThemeMode,
  ToastMessage,
  Track,
  LocalUserProfile,
  User,
} from "@/types/music";
import { musicApi } from "@/lib/api";

export interface YouTubePlayerHandle {
  loadVideoById: (videoId: string) => void;
  playVideo: () => void;
  pauseVideo: () => void;
  seekTo: (seconds: number, allowSeekAhead: boolean) => void;
  setVolume: (vol: number) => void;
  mute: () => void;
  unMute: () => void;
  getCurrentTime: () => number;
  getDuration: () => number;
  getPlayerState: () => number;
}

interface PlayerContextValue {
  user: User | null;
  authLoading: boolean;
  preferencesReady: boolean;
  activeProfile: LocalUserProfile | null;
  profiles: LocalUserProfile[];
  isProfileSwitcherOpen: boolean;
  setProfileSwitcherOpen: (open: boolean) => void;
  loginWithNameAndLanguage: (name: string, language: string) => LocalUserProfile;
  switchProfile: (profileId: string | null) => void;
  deleteProfile: (profileId: string) => void;
  login: (email: string, password: string) => Promise<void>;
  register: (name: string, email: string, password: string, passwordConfirmation: string) => Promise<void>;
  logout: () => Promise<void>;

  currentTrack: Track | null;
  activeVideoId: string | null;
  activeStreamUrl: string | null;
  activeSourceLabel: string;
  isRawIpOrigin: boolean;
  suggestedPlayableUrl: string | null;
  ipBannerDismissed: boolean;
  dismissIpBanner: () => void;

  isPlaying: boolean;
  isLoadingStream: boolean;
  playbackError: string | null;
  currentTime: number;
  duration: number;
  volume: number;
  isMuted: boolean;
  shuffle: boolean;
  repeat: RepeatMode;
  autoMix: boolean;
  isAutoMixing: boolean;
  autoMixTarget: Track | null;
  queue: Track[];
  historyTracks: Track[];

  likedTracks: Track[];
  likedTrackIds: number[];
  followedArtists: Artist[];
  followedArtistIds: number[];
  savedAlbums: Album[];
  savedAlbumIds: number[];
  savedPlaylists: Playlist[];
  savedPlaylistIds: number[];
  downloadedTracks: Track[];
  downloadedTrackIds: number[];
  userPlaylists: Playlist[];
  customPlaylists: Playlist[];
  recentSearches: string[];
  theme: ThemeMode;
  defaultLanguage: string;
  setDefaultLanguage: (code: string) => void;
  changeDefaultLanguage: (code: string) => void;

  isRightPanelOpen: boolean;
  rightPanelTab: RightPanelTab;
  isFullScreenPlayer: boolean;
  isSidebarCollapsed: boolean;
  isCreatePlaylistOpen: boolean;
  isImportLinkOpen: boolean;
  importTargetPlaylistId: number | null;
  addToPlaylistTrackId: number | null;
  toasts: ToastMessage[];

  playTrack: (track: Track, customQueue?: Track[]) => Promise<void>;
  playTrackList: (tracks: Track[], startIndex?: number, shuffleOverride?: boolean) => Promise<void>;
  togglePlay: () => void;
  nextTrack: () => void;
  prevTrack: () => void;
  seek: (time: number) => void;
  syncAudioTime: (time: number, total: number, deck?: "a" | "b") => void;
  setVolume: (vol: number) => void;
  toggleMute: () => void;
  toggleShuffle: () => void;
  cycleRepeat: () => void;
  toggleAutoMix: () => void;
  remixNext: () => void;
  addToQueue: (track: Track) => void;
  removeFromQueue: (index: number) => void;
  clearQueue: () => void;

  registerYouTubePlayer: (player: YouTubePlayerHandle | null) => void;
  handleYouTubeStateChange: (stateCode: number) => void;
  handleYouTubeError: (errorCode: number) => void;
  handleAudioEnded: (deck?: "a" | "b") => void;
  handleAudioError: (deck?: "a" | "b") => void;

  toggleLikeTrack: (trackId: number, trackObj?: Track) => Promise<void>;
  toggleFollowArtist: (artistId: number, artistObj?: Artist) => void;
  toggleSaveAlbum: (albumId: number, albumObj?: Album) => void;
  toggleSavePlaylist: (playlistId: number, playlistObj?: Playlist) => void;
  toggleDownloadTrack: (trackId: number, trackObj?: Track) => void;
  createPlaylist: (title: string, description: string, initialTrackId?: number) => Promise<void>;
  createPlaylistWithTracks: (
    title: string,
    description: string,
    tracks: Track[],
    artwork?: string | null
  ) => Playlist;
  updatePlaylist: (playlistId: number, title: string, description: string) => void;
  addTrackToPlaylist: (playlistId: number, trackId: number, trackObj?: Track) => Promise<void>;
  addTracksToPlaylist: (playlistId: number, tracks: Track[]) => number;
  importLinkToPlaylist: (
    url: string,
    targetPlaylistId?: number | null,
    customTitle?: string
  ) => Promise<{ playlist: Playlist; addedCount: number; matchedCount: number; platform: string }>;
  openAddToPlaylist: (track: Track) => void;
  removeTrackFromPlaylist: (playlistId: number, trackId: number) => Promise<void>;
  deletePlaylist: (playlistId: number) => void;

  addRecentSearch: (query: string) => void;
  clearRecentSearches: () => void;
  toggleTheme: () => void;
  setRightPanelOpen: (open: boolean) => void;
  setRightPanelTab: (tab: RightPanelTab) => void;
  setFullScreenPlayer: (open: boolean) => void;
  setSidebarCollapsed: (collapsed: boolean) => void;
  setCreatePlaylistOpen: (open: boolean) => void;
  setImportLinkOpen: (open: boolean, targetPlaylistId?: number | null) => void;
  setImportTargetPlaylistId: (playlistId: number | null) => void;
  setAddToPlaylistTrackId: (trackId: number | null) => void;
  showToast: (message: string, type?: ToastMessage["type"]) => void;
}

const PlayerContext = createContext<PlayerContextValue | null>(null);
const STORAGE_KEY = "musicverse_frontend_v2";
const PROFILES_INDEX_KEY = "musicverse_profiles_v1";
const PROFILE_DATA_PREFIX = "musicverse_profile_data_v1_";

function profileDataKey(profileId: string) {
  return `${PROFILE_DATA_PREFIX}${profileId}`;
}

function getAudioElement(deck: "a" | "b" = "a"): HTMLAudioElement | null {
  if (typeof document === "undefined") return null;
  const id = deck === "b" ? "musicverse-audio-b" : "musicverse-audio";
  return document.getElementById(id) as HTMLAudioElement | null;
}

function getOtherDeck(deck: "a" | "b"): "a" | "b" {
  return deck === "a" ? "b" : "a";
}

// 0.05s silent WAV data URI used solely to unlock iOS/Android <audio> within a synchronous tap gesture
const SILENT_UNLOCK_WAV =
  "data:audio/wav;base64,UklGRigAAABXQVZFZm10IBIAAAABAAEARKwAAIhYAQACABAAAABkYXRhAgAAAAEA";

function unlockAudioOnUserGesture() {
  for (const deck of ["a", "b"] as const) {
    const audio = getAudioElement(deck);
    if (!audio) continue;
    try {
      if (!audio.src || audio.paused) {
        if (!audio.src) audio.src = SILENT_UNLOCK_WAV;
        if (!audio.src || audio.src.startsWith("data:audio/wav")) {
          audio.play().then(() => audio.pause()).catch(() => {});
        }
      }
    } catch {
      // ignore
    }
  }
}

export function PlayerProvider({ children }: { children: React.ReactNode }) {
  const [currentTrack, setCurrentTrack] = useState<Track | null>(null);
  const [activeVideoId, setActiveVideoId] = useState<string | null>(null);
  const [activeStreamUrl, setActiveStreamUrl] = useState<string | null>(null);
  const [activeSourceLabel, setActiveSourceLabel] = useState("YouTube Music");
  const [isRawIpOrigin, setIsRawIpOrigin] = useState(false);
  const [suggestedPlayableUrl, setSuggestedPlayableUrl] = useState<string | null>(null);
  const [ipBannerDismissed, setIpBannerDismissed] = useState(false);

  const [isPlaying, setIsPlaying] = useState(false);
  const [isLoadingStream, setIsLoadingStream] = useState(false);
  const [playbackError, setPlaybackError] = useState<string | null>(null);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [volume, setVolumeState] = useState(0.8);
  const [isMuted, setIsMuted] = useState(false);
  const [shuffle, setShuffle] = useState(false);
  const [repeat, setRepeat] = useState<RepeatMode>("off");
  const [autoMix, setAutoMix] = useState(true);
  const [isAutoMixing, setIsAutoMixing] = useState(false);
  const [autoMixTarget, setAutoMixTarget] = useState<Track | null>(null);
  const [queue, setQueue] = useState<Track[]>([]);
  const [historyTracks, setHistoryTracks] = useState<Track[]>([]);
  const [likedTracks, setLikedTracks] = useState<Track[]>([]);
  const [customPlaylists, setCustomPlaylists] = useState<Playlist[]>([]);
  const [followedArtists, setFollowedArtists] = useState<Artist[]>([]);
  const [savedAlbums, setSavedAlbums] = useState<Album[]>([]);
  const [savedPlaylists, setSavedPlaylists] = useState<Playlist[]>([]);
  const [downloadedTracks, setDownloadedTracks] = useState<Track[]>([]);
  const [recentSearches, setRecentSearches] = useState<string[]>([]);
  const [theme, setTheme] = useState<ThemeMode>("dark");
  const [defaultLanguage, setDefaultLanguage] = useState("en");
  const [activeProfile, setActiveProfile] = useState<LocalUserProfile | null>(null);
  const [profiles, setProfiles] = useState<LocalUserProfile[]>([]);
  const [isProfileSwitcherOpen, setProfileSwitcherOpen] = useState(false);
  const [hydrated, setHydrated] = useState(false);

  const [isRightPanelOpen, setRightPanelOpen] = useState(true);
  const [rightPanelTab, setRightPanelTab] = useState<RightPanelTab>("now-playing");
  const [isFullScreenPlayer, setFullScreenPlayer] = useState(false);
  const [isSidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [isCreatePlaylistOpen, setCreatePlaylistOpen] = useState(false);
  const [isImportLinkOpen, setImportLinkOpenState] = useState(false);
  const [importTargetPlaylistId, setImportTargetPlaylistId] = useState<number | null>(null);
  const [addToPlaylistTrackId, setAddToPlaylistTrackId] = useState<number | null>(null);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  const knownTracksRef = useRef<Map<number, Track>>(new Map());
  const ytPlayerRef = useRef<YouTubePlayerHandle | null>(null);
  const failedVideosRef = useRef<Set<string>>(new Set());
  const triedFallbackRef = useRef<boolean>(false);
  const playRequestIdRef = useRef<number>(0);

  const activeDeckRef = useRef<"a" | "b">("a");
  const currentTrackRef = useRef<Track | null>(null);
  const activeVideoIdRef = useRef<string | null>(null);
  const activeStreamUrlRef = useRef<string | null>(null);
  const isPlayingRef = useRef(false);
  const queueRef = useRef<Track[]>([]);
  const historyTracksRef = useRef<Track[]>([]);
  const defaultLanguageRef = useRef("en");
  const shuffleRef = useRef(false);
  const repeatRef = useRef<RepeatMode>("off");
  const autoMixRef = useRef(true);
  const volumeRef = useRef(0.8);
  const isMutedRef = useRef(false);
  const mixIntervalRef = useRef<number | null>(null);
  const lastSeekAtRef = useRef(0);
  const scheduledNextRef = useRef<{ forTrackId: number; targetId: number } | null>(null);
  const upNextFetchedForRef = useRef<Set<number>>(new Set());
  const mixSessionRef = useRef<{
    active: boolean;
    sourceTrackId: number | null;
    targetTrackId: number | null;
    phase: "idle" | "crossfading" | "outro" | "intro";
  }>({ active: false, sourceTrackId: null, targetTrackId: null, phase: "idle" });
  const nextTrackRef = useRef<() => void>(() => {});
  const prevTrackRef = useRef<() => void>(() => {});
  const seekRef = useRef<(time: number) => void>(() => {});
  const togglePlayRef = useRef<() => void>(() => {});

  currentTrackRef.current = currentTrack;
  activeVideoIdRef.current = activeVideoId;
  activeStreamUrlRef.current = activeStreamUrl;
  isPlayingRef.current = isPlaying;
  queueRef.current = queue;
  historyTracksRef.current = historyTracks;
  defaultLanguageRef.current = defaultLanguage;
  shuffleRef.current = shuffle;
  repeatRef.current = repeat;
  autoMixRef.current = autoMix;
  volumeRef.current = volume;
  isMutedRef.current = isMuted;

  const showToast = useCallback((message: string, type: ToastMessage["type"] = "info") => {
    const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
    setToasts((prev) => [...prev.slice(-3), { id, message, type }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3400);
  }, []);

  // Detect raw IPv4 origins (where YouTube blocks iframe Referers and forces fallback streams)
  // and automatically upgrade to a verified hostname alias if reachable so full YouTube songs play.
  useEffect(() => {
    if (typeof window === "undefined") return;
    let cancelled = false;
    const { hostname, protocol, port, pathname, search } = window.location;
    if (!/^\d{1,3}(\.\d{1,3}){3}$/.test(hostname)) {
      setIsRawIpOrigin(false);
      setSuggestedPlayableUrl(null);
      return;
    }

    setIsRawIpOrigin(true);
    const portSuffix = port ? `:${port}` : "";

    const probeHost = async (candidateHost: string): Promise<boolean> => {
      const controller = new AbortController();
      const timer = window.setTimeout(() => controller.abort(), 2200);
      try {
        const res = await fetch(`${protocol}//${candidateHost}${portSuffix}/api/health`, {
          mode: "cors",
          signal: controller.signal,
        });
        if (!res.ok) return false;
        const json = (await res.json()) as { status?: string };
        return json?.status === "ok";
      } catch {
        return false;
      } finally {
        window.clearTimeout(timer);
      }
    };

    (async () => {
      const candidates: string[] = [];
      if (hostname === "127.0.0.1") {
        candidates.push("localhost");
      } else {
        candidates.push(`${hostname}.nip.io`, `${hostname.replace(/\./g, "-")}.sslip.io`);
        try {
          const selfRes = await fetch("/api/health");
          if (selfRes.ok) {
            const info = (await selfRes.json()) as { hostname?: string };
            if (info.hostname) candidates.push(`${info.hostname.toLowerCase()}.local`);
          }
        } catch {
          // ignore
        }
      }

      for (const candidateHost of candidates) {
        if (cancelled) return;
        const reachable = await probeHost(candidateHost);
        if (reachable && !cancelled) {
          const playableUrl = `${protocol}//${candidateHost}${portSuffix}${pathname}${search}`;
          setSuggestedPlayableUrl(playableUrl);
          if (!search.includes("stayIp=1")) {
            window.location.replace(playableUrl);
          }
          return;
        }
      }
    })();

    return () => {
      cancelled = true;
    };
  }, []);

  const dismissIpBanner = useCallback(() => setIpBannerDismissed(true), []);

  const flushProfileSnapshot = useCallback(
    (profileId: string) => {
      if (typeof window === "undefined") return;
      try {
        localStorage.setItem(
          profileDataKey(profileId),
          JSON.stringify({
            volume: volumeRef.current,
            isMuted: isMutedRef.current,
            shuffle: shuffleRef.current,
            repeat: repeatRef.current,
            autoMix: autoMixRef.current,
            recentSearches,
            likedTracks,
            customPlaylists,
            historyTracks,
            followedArtists,
            savedAlbums,
            savedPlaylists,
            downloadedTracks,
            theme,
            defaultLanguage,
          })
        );
      } catch {
        // ignore
      }
    },
    [
      recentSearches,
      likedTracks,
      customPlaylists,
      historyTracks,
      followedArtists,
      savedAlbums,
      savedPlaylists,
      downloadedTracks,
      theme,
      defaultLanguage,
      autoMix,
    ]
  );

  const hydrateFromProfile = useCallback((profile: LocalUserProfile | null) => {
    if (!profile || typeof window === "undefined") {
      setRecentSearches([]);
      setLikedTracks([]);
      setCustomPlaylists([]);
      setHistoryTracks([]);
      setFollowedArtists([]);
      setSavedAlbums([]);
      setSavedPlaylists([]);
      setDownloadedTracks([]);
      setActiveProfile(null);
      return;
    }

    let parsed: Record<string, unknown> = {};
    try {
      const raw = localStorage.getItem(profileDataKey(profile.id));
      if (raw) parsed = JSON.parse(raw) as Record<string, unknown>;
    } catch {
      parsed = {};
    }

    setVolumeState(typeof parsed.volume === "number" ? parsed.volume : 0.8);
    setIsMuted(typeof parsed.isMuted === "boolean" ? parsed.isMuted : false);
    setShuffle(typeof parsed.shuffle === "boolean" ? parsed.shuffle : false);
    setRepeat(
      parsed.repeat === "all" || parsed.repeat === "one" || parsed.repeat === "off"
        ? parsed.repeat
        : "off"
    );
    setAutoMix(typeof parsed.autoMix === "boolean" ? parsed.autoMix : true);
    setTheme(parsed.theme === "light" || parsed.theme === "dark" ? parsed.theme : "dark");
    setDefaultLanguage(profile.language || (typeof parsed.defaultLanguage === "string" ? parsed.defaultLanguage : "en"));
    setRecentSearches(Array.isArray(parsed.recentSearches) ? (parsed.recentSearches as string[]) : []);
    setLikedTracks(Array.isArray(parsed.likedTracks) ? (parsed.likedTracks as Track[]) : []);
    setCustomPlaylists(Array.isArray(parsed.customPlaylists) ? (parsed.customPlaylists as Playlist[]) : []);
    setHistoryTracks(Array.isArray(parsed.historyTracks) ? (parsed.historyTracks as Track[]) : []);
    setFollowedArtists(Array.isArray(parsed.followedArtists) ? (parsed.followedArtists as Artist[]) : []);
    setSavedAlbums(Array.isArray(parsed.savedAlbums) ? (parsed.savedAlbums as Album[]) : []);
    setSavedPlaylists(Array.isArray(parsed.savedPlaylists) ? (parsed.savedPlaylists as Playlist[]) : []);
    setDownloadedTracks(Array.isArray(parsed.downloadedTracks) ? (parsed.downloadedTracks as Track[]) : []);
    setActiveProfile(profile);
  }, []);

  useEffect(() => {
    try {
      localStorage.removeItem("musicverse_frontend_v1");
      const rawIndex = localStorage.getItem(PROFILES_INDEX_KEY);
      if (rawIndex) {
        const idx = JSON.parse(rawIndex) as { activeProfileId?: string | null; profiles?: LocalUserProfile[] };
        const savedProfiles = Array.isArray(idx.profiles) ? idx.profiles : [];
        setProfiles(savedProfiles);
        const found = savedProfiles.find((p) => p.id === idx.activeProfileId) || null;
        if (found) {
          hydrateFromProfile(found);
        } else {
          const savedTheme = localStorage.getItem("musicverse_theme_v1");
          if (savedTheme === "light" || savedTheme === "dark") {
            setTheme(savedTheme);
          }
        }
      } else {
        const savedTheme = localStorage.getItem("musicverse_theme_v1");
        if (savedTheme === "light" || savedTheme === "dark") {
          setTheme(savedTheme);
        }
      }
    } catch {
      // ignore
    } finally {
      setHydrated(true);
    }
  }, [hydrateFromProfile]);

  useEffect(() => {
    if (!hydrated || !activeProfile) return;
    flushProfileSnapshot(activeProfile.id);
    try {
      // Keep language preference synced for non-context api helpers without sharing library items
      localStorage.setItem(STORAGE_KEY, JSON.stringify({ defaultLanguage }));
    } catch {
      // ignore
    }
  }, [hydrated, activeProfile, defaultLanguage, flushProfileSnapshot]);

  useEffect(() => {
    if (!hydrated) return;
    try {
      localStorage.setItem(
        PROFILES_INDEX_KEY,
        JSON.stringify({
          activeProfileId: activeProfile?.id ?? null,
          profiles,
        })
      );
    } catch {
      // ignore
    }
  }, [hydrated, activeProfile, profiles]);

  useEffect(() => {
    document.documentElement.setAttribute("data-theme", theme);
    try {
      localStorage.setItem("musicverse_theme_v1", theme);
    } catch {
      // ignore
    }
  }, [theme]);

  useEffect(() => {
    const onLanguageChange = (event: Event) => {
      const code = (event as CustomEvent<string>).detail;
      if (typeof code === "string") setDefaultLanguage(code);
    };
    window.addEventListener("musicverse-language-change", onLanguageChange);
    return () => window.removeEventListener("musicverse-language-change", onLanguageChange);
  }, []);

  const { data: trendingPlaylistsRes } = useQuery({
    queryKey: ["playlists", "trending"],
    queryFn: () => musicApi.getPlaylists(),
  });

  const userPlaylists = useMemo(
    () => [...customPlaylists, ...(trendingPlaylistsRes?.data ?? [])],
    [customPlaylists, trendingPlaylistsRes]
  );

  const likedTrackIds = useMemo(() => likedTracks.map((t) => t.id), [likedTracks]);
  const followedArtistIds = useMemo(() => followedArtists.map((a) => a.id), [followedArtists]);
  const savedAlbumIds = useMemo(() => savedAlbums.map((a) => a.id), [savedAlbums]);
  const savedPlaylistIds = useMemo(() => savedPlaylists.map((p) => p.id), [savedPlaylists]);
  const downloadedTrackIds = useMemo(() => downloadedTracks.map((t) => t.id), [downloadedTracks]);

  const stopStandbyDeck = useCallback(() => {
    const standby = getAudioElement(getOtherDeck(activeDeckRef.current));
    if (!standby) return;
    try {
      standby.pause();
      standby.removeAttribute("src");
      standby.load();
    } catch {
      // ignore
    }
  }, []);

  const cancelAutoMixFade = useCallback(
    (restoreVolume = true, preserveCrossfadeDeck = false) => {
      if (mixIntervalRef.current !== null) {
        window.clearInterval(mixIntervalRef.current);
        mixIntervalRef.current = null;
      }
      mixSessionRef.current = {
        active: false,
        sourceTrackId: null,
        targetTrackId: null,
        phase: "idle",
      };
      setIsAutoMixing(false);
      setAutoMixTarget(null);
      if (!preserveCrossfadeDeck) {
        stopStandbyDeck();
      }
      if (restoreVolume) {
        const targetVol = isMutedRef.current ? 0 : volumeRef.current;
        const activeAudio = getAudioElement(activeDeckRef.current);
        if (activeAudio && activeStreamUrlRef.current) {
          activeAudio.volume = targetVol;
          activeAudio.muted = isMutedRef.current;
        }
        try {
          if (ytPlayerRef.current && activeVideoIdRef.current && !activeStreamUrlRef.current) {
            if (isMutedRef.current) ytPlayerRef.current.mute();
            else {
              ytPlayerRef.current.unMute();
              ytPlayerRef.current.setVolume(Math.round(volumeRef.current * 100));
            }
          }
        } catch {
          // ignore
        }
      }
    },
    [stopStandbyDeck]
  );

  useEffect(() => {
    return () => {
      if (mixIntervalRef.current !== null) {
        window.clearInterval(mixIntervalRef.current);
      }
    };
  }, []);

  const resolveDirectStream = useCallback(
    (track: Track): { url: string; source: string } | null => {
      if (track.streamUrl) {
        return { url: track.streamUrl, source: track.source || "Open Audio" };
      }
      if (isRawIpOrigin && track.fallbackStreamUrl) {
        return { url: track.fallbackStreamUrl, source: track.fallbackSource || "Open Audio" };
      }
      return null;
    },
    [isRawIpOrigin]
  );

  const ensureContinuousQueue = useCallback(
    async (seedTrack: Track, forceFetch = false): Promise<Track[]> => {
      const q = queueRef.current;
      const idx = q.findIndex((t) => t.id === seedTrack.id);
      const remainingAfter = idx >= 0 ? q.length - idx - 1 : 0;
      if (!autoMixRef.current && !forceFetch) return [];
      if (!forceFetch && (remainingAfter >= 2 || upNextFetchedForRef.current.has(seedTrack.id))) {
        return [];
      }
      upNextFetchedForRef.current.add(seedTrack.id);

      let candidates: Track[] = [];
      try {
        if (seedTrack.youtubeVideoId) {
          const lyricRes = await musicApi.getLyrics(seedTrack.youtubeVideoId);
          if (Array.isArray(lyricRes.upNext) && lyricRes.upNext.length > 0) {
            candidates = lyricRes.upNext;
          }
        }
        if (candidates.length === 0) {
          const langCode = seedTrack.language?.iso_code || defaultLanguageRef.current || "en";
          const langRes = await musicApi.getLanguageSongs(langCode);
          candidates = langRes.data ?? [];
        }
        if (candidates.length === 0) {
          const audiusRes = await musicApi.getAudiusTrending();
          candidates = audiusRes.data ?? [];
        }
      } catch {
        // fallback cleanly below
      }

      if (candidates.length === 0) return [];

      const seenIds = new Set<number>([
        seedTrack.id,
        ...queueRef.current.map((t) => t.id),
        ...historyTracksRef.current.slice(0, 6).map((t) => t.id),
      ]);
      const seenYts = new Set<string>(
        [seedTrack, ...queueRef.current, ...historyTracksRef.current.slice(0, 6)]
          .map((t) => t.youtubeVideoId)
          .filter((v): v is string => Boolean(v))
      );
      const seenTitles = new Set<string>(
        [seedTrack, ...queueRef.current, ...historyTracksRef.current.slice(0, 6)].map((t) =>
          t.title.trim().toLowerCase()
        )
      );

      const additions: Track[] = [];
      for (const item of candidates) {
        if (additions.length >= 8) break;
        const normTitle = item.title.trim().toLowerCase();
        if (
          seenIds.has(item.id) ||
          (item.youtubeVideoId && seenYts.has(item.youtubeVideoId)) ||
          seenTitles.has(normTitle)
        ) {
          continue;
        }
        seenIds.add(item.id);
        if (item.youtubeVideoId) seenYts.add(item.youtubeVideoId);
        seenTitles.add(normTitle);
        knownTracksRef.current.set(item.id, item);
        additions.push(item);
      }

      if (additions.length > 0) {
        setQueue((prev) => {
          const prevIds = new Set(prev.map((t) => t.id));
          const uniqueToAppend = additions.filter((a) => !prevIds.has(a.id));
          return uniqueToAppend.length > 0 ? [...prev, ...uniqueToAppend] : prev;
        });
      }
      return additions;
    },
    []
  );

  const getUpcomingTrack = useCallback((): Track | null => {
    const cur = currentTrackRef.current;
    const q = queueRef.current;
    if (!cur || q.length === 0 || repeatRef.current === "one") return null;
    const idx = q.findIndex((t) => t.id === cur.id);

    if (shuffleRef.current && q.length > 1) {
      if (scheduledNextRef.current?.forTrackId === cur.id) {
        const cached = q.find((t) => t.id === scheduledNextRef.current?.targetId);
        if (cached && cached.id !== cur.id) return cached;
      }
      let nextIdx = idx;
      do {
        nextIdx = Math.floor(Math.random() * q.length);
      } while (nextIdx === idx);
      const chosen = q[nextIdx];
      scheduledNextRef.current = { forTrackId: cur.id, targetId: chosen.id };
      return chosen;
    }

    if (idx >= 0 && idx + 1 < q.length) {
      return q[idx + 1];
    }
    if (idx === -1 && q[0] && q[0].id !== cur.id) {
      return q[0];
    }
    if (repeatRef.current === "all" && q[0] && (q.length > 1 || repeatRef.current === "all")) {
      return q[0];
    }
    return null;
  }, []);

  const runIntroSwell = useCallback(
    (mode: "html5" | "youtube", targetTrack: Track, durationMs = 1250) => {
      if (mixIntervalRef.current !== null) {
        window.clearInterval(mixIntervalRef.current);
        mixIntervalRef.current = null;
      }
      mixSessionRef.current = {
        active: true,
        sourceTrackId: null,
        targetTrackId: targetTrack.id,
        phase: "intro",
      };
      setIsAutoMixing(true);
      setAutoMixTarget(targetTrack);

      const startedAt = Date.now();
      const applyGain = (fraction: number) => {
        const baseVol = isMutedRef.current ? 0 : volumeRef.current;
        if (mode === "html5") {
          const activeEl = getAudioElement(activeDeckRef.current);
          if (activeEl) {
            activeEl.muted = isMutedRef.current;
            activeEl.volume = Math.max(0, Math.min(1, baseVol * fraction));
          }
        } else if (ytPlayerRef.current) {
          try {
            if (isMutedRef.current) ytPlayerRef.current.mute();
            else {
              ytPlayerRef.current.unMute();
              ytPlayerRef.current.setVolume(Math.round(baseVol * fraction * 100));
            }
          } catch {
            // ignore
          }
        }
      };

      applyGain(0.28);
      mixIntervalRef.current = window.setInterval(() => {
        const p = Math.min(1, (Date.now() - startedAt) / durationMs);
        const swell = 0.28 + 0.72 * Math.sin(p * Math.PI * 0.5);
        applyGain(swell);
        if (p >= 1) {
          cancelAutoMixFade(true, false);
        }
      }, 55);
    },
    [cancelAutoMixFade]
  );

  const startHtml5Audio = useCallback(
    async (streamUrl: string, sourceName: string, introSwellTrack?: Track) => {
      stopStandbyDeck();
      try {
        ytPlayerRef.current?.pauseVideo();
      } catch {
        // ignore
      }
      setActiveVideoId(null);
      setActiveStreamUrl(streamUrl);
      setActiveSourceLabel(sourceName);
      setPlaybackError(null);

      const audio = getAudioElement(activeDeckRef.current);
      if (!audio) {
        setIsLoadingStream(false);
        return false;
      }
      audio.src = streamUrl;
      const targetVol = isMutedRef.current ? 0 : volumeRef.current;
      audio.volume = introSwellTrack ? targetVol * 0.28 : targetVol;
      audio.muted = isMutedRef.current;
      try {
        await audio.play();
        setIsPlaying(true);
        setIsLoadingStream(false);
        if (introSwellTrack) {
          runIntroSwell("html5", introSwellTrack);
        }
        return true;
      } catch {
        setIsLoadingStream(false);
        setIsPlaying(false);
        setPlaybackError("Tap Play to start audio stream");
        return false;
      }
    },
    [runIntroSwell, stopStandbyDeck]
  );

  const startYouTubeEmbed = useCallback(
    (videoId: string, sourceName = "YouTube Music", introSwellTrack?: Track) => {
      for (const deck of ["a", "b"] as const) {
        const el = getAudioElement(deck);
        if (el) {
          el.pause();
          el.removeAttribute("src");
        }
      }
      setActiveStreamUrl(null);
      setActiveVideoId(videoId);
      setActiveSourceLabel(sourceName);
      setPlaybackError(null);
      setIsLoadingStream(true);

      const player = ytPlayerRef.current;
      if (player) {
        try {
          if (isMutedRef.current) player.mute();
          else {
            player.unMute();
            const gain = introSwellTrack ? 0.28 : 1;
            player.setVolume(Math.round(volumeRef.current * gain * 100));
          }
          player.loadVideoById(videoId);
          setIsPlaying(true);
          setIsLoadingStream(false);
          if (introSwellTrack) {
            runIntroSwell("youtube", introSwellTrack);
          }
        } catch {
          // YT player onReady will load activeVideoId once ready
        }
      }
    },
    [runIntroSwell]
  );

  const attemptAudioFallback = useCallback(
    async (track: Track, requestId: number) => {
      if (track.fallbackStreamUrl) {
        if (playRequestIdRef.current !== requestId) return;
        await startHtml5Audio(
          track.fallbackStreamUrl,
          track.fallbackSource || "Open Audio Fallback"
        );
        return;
      }

      const fallback = await musicApi.resolvePlayableFallback(
        track,
        Array.from(failedVideosRef.current)
      );
      if (playRequestIdRef.current !== requestId) return;

      if (!isRawIpOrigin && fallback.youtubeFallback?.youtubeVideoId && !triedFallbackRef.current) {
        triedFallbackRef.current = true;
        startYouTubeEmbed(
          fallback.youtubeFallback.youtubeVideoId,
          fallback.youtubeFallback.source || "YouTube Music"
        );
        return;
      }

      if (fallback.directAudio?.streamUrl) {
        await startHtml5Audio(
          fallback.directAudio.streamUrl,
          fallback.directAudio.source || "Open Audio"
        );
        showToast(
          `Playing from ${fallback.directAudio.source || "Open Audio"} fallback`,
          "info"
        );
        return;
      }

      setIsLoadingStream(false);
      setIsPlaying(false);
      const errMsg = isRawIpOrigin
        ? "Open the hostname URL banner above so YouTube Music embeds can play on this device."
        : "This track cannot be embedded here. Try another match in Search.";
      setPlaybackError(errMsg);
      showToast(errMsg, "error");
    },
    [isRawIpOrigin, showToast, startHtml5Audio, startYouTubeEmbed]
  );

  const playTrack = useCallback(
    async (
      track: Track,
      customQueue?: Track[],
      options?: { introSwell?: boolean; preserveActiveTransition?: boolean }
    ) => {
      const requestId = ++playRequestIdRef.current;
      if (!options?.preserveActiveTransition) {
        cancelAutoMixFade(false);
      }
      scheduledNextRef.current = null;
      failedVideosRef.current.clear();
      triedFallbackRef.current = false;
      unlockAudioOnUserGesture();

      if (customQueue && customQueue.length > 0) {
        setQueue(customQueue);
      } else if (!queueRef.current.some((t) => t.id === track.id)) {
        setQueue((prev) => [track, ...prev]);
      }

      setCurrentTrack(track);
      setFullScreenPlayer(true);
      setDuration(track.duration_seconds);
      setCurrentTime(0);
      setPlaybackError(null);
      setIsPlaying(false);
      setIsLoadingStream(true);
      setHistoryTracks((prev) => [track, ...prev.filter((t) => t.id !== track.id)].slice(0, 20));

      const swellTrack = options?.introSwell ? track : undefined;
      if (autoMixRef.current) {
        void ensureContinuousQueue(track);
      }

      // 1. Direct HTML5 Audio sources (Audius, Apple Preview, Radio Browser, Internet Archive)
      if (track.streamUrl) {
        await startHtml5Audio(track.streamUrl, track.source || "Open Audio", swellTrack);
        return;
      }

      // 2. On raw numeric IPv4 origins (192.168.x.x / 127.0.0.1), YouTube blocks iframe Referer.
      // Automatically fall back to open audio streams first when available.
      if (isRawIpOrigin) {
        await attemptAudioFallback(track, requestId);
        return;
      }

      // 3. Official YouTube IFrame Player API playback
      if (track.youtubeVideoId) {
        startYouTubeEmbed(track.youtubeVideoId, track.source || "YouTube Music", swellTrack);
        // Safety timeout: if YouTube embed doesn't start or load after 8s (e.g. adblocker or embed restriction), attempt fallback
        window.setTimeout(() => {
          if (
            playRequestIdRef.current === requestId &&
            !activeStreamUrlRef.current &&
            !isPlayingRef.current
          ) {
            void attemptAudioFallback(track, requestId);
          }
        }, 8000);
        return;
      }

      await attemptAudioFallback(track, requestId);
    },
    [
      attemptAudioFallback,
      cancelAutoMixFade,
      ensureContinuousQueue,
      isRawIpOrigin,
      startHtml5Audio,
      startYouTubeEmbed,
    ]
  );

  const playTrackList = useCallback(
    async (tracks: Track[], startIndex = 0, shuffleOverride?: boolean) => {
      if (tracks.length === 0) return;
      const shouldShuffle = shuffleOverride ?? shuffleRef.current;
      if (typeof shuffleOverride === "boolean") setShuffle(shuffleOverride);
      const target = shouldShuffle
        ? tracks[Math.floor(Math.random() * tracks.length)]
        : tracks[Math.max(0, Math.min(startIndex, tracks.length - 1))];
      await playTrack(target, tracks);
    },
    [playTrack]
  );

  const startDirectCrossfade = useCallback(
    async (
      outgoingTrack: Track,
      incomingTrack: Track,
      incomingDirect: { url: string; source: string },
      fadeMs = 3800
    ): Promise<boolean> => {
      if (mixSessionRef.current.active && mixSessionRef.current.phase === "crossfading") {
        return false;
      }
      if (mixIntervalRef.current !== null) {
        window.clearInterval(mixIntervalRef.current);
        mixIntervalRef.current = null;
      }

      const outgoingDeck = activeDeckRef.current;
      const incomingDeck = getOtherDeck(outgoingDeck);
      const outgoingEl = getAudioElement(outgoingDeck);
      const incomingEl = getAudioElement(incomingDeck);
      if (!outgoingEl || !incomingEl) return false;

      const reqId = ++playRequestIdRef.current;
      mixSessionRef.current = {
        active: true,
        sourceTrackId: outgoingTrack.id,
        targetTrackId: incomingTrack.id,
        phase: "crossfading",
      };
      setIsAutoMixing(true);
      setAutoMixTarget(incomingTrack);

      incomingEl.src = incomingDirect.url;
      incomingEl.volume = 0;
      incomingEl.muted = isMutedRef.current;

      try {
        await incomingEl.play();
      } catch {
        mixSessionRef.current = { active: false, sourceTrackId: null, targetTrackId: null, phase: "idle" };
        setIsAutoMixing(false);
        setAutoMixTarget(null);
        return false;
      }

      if (playRequestIdRef.current !== reqId) {
        incomingEl.pause();
        incomingEl.removeAttribute("src");
        return true;
      }

      scheduledNextRef.current = null;
      activeDeckRef.current = incomingDeck;
      activeStreamUrlRef.current = incomingDirect.url;
      activeVideoIdRef.current = null;
      setActiveStreamUrl(incomingDirect.url);
      setActiveVideoId(null);
      setActiveSourceLabel(incomingDirect.source);
      setCurrentTrack(incomingTrack);
      setDuration(incomingTrack.duration_seconds);
      setCurrentTime(0);
      setPlaybackError(null);
      setIsLoadingStream(false);
      setIsPlaying(true);
      setHistoryTracks((prev) => [incomingTrack, ...prev.filter((t) => t.id !== incomingTrack.id)].slice(0, 20));
      void ensureContinuousQueue(incomingTrack);

      const startedAt = Date.now();
      mixIntervalRef.current = window.setInterval(() => {
        const p = Math.min(1, (Date.now() - startedAt) / fadeMs);
        const baseVol = isMutedRef.current ? 0 : volumeRef.current;
        const outGain = Math.cos(p * Math.PI * 0.5);
        const inGain = Math.sin(p * Math.PI * 0.5);
        try {
          outgoingEl.volume = Math.max(0, Math.min(1, baseVol * outGain));
          incomingEl.volume = Math.max(0, Math.min(1, baseVol * inGain));
        } catch {
          // ignore
        }
        if (p >= 1) {
          if (mixIntervalRef.current !== null) {
            window.clearInterval(mixIntervalRef.current);
            mixIntervalRef.current = null;
          }
          try {
            outgoingEl.pause();
            outgoingEl.removeAttribute("src");
            outgoingEl.load();
            incomingEl.volume = baseVol;
          } catch {
            // ignore
          }
          mixSessionRef.current = {
            active: false,
            sourceTrackId: null,
            targetTrackId: null,
            phase: "idle",
          };
          setIsAutoMixing(false);
          setAutoMixTarget(null);
        }
      }, 55);

      return true;
    },
    [ensureContinuousQueue]
  );

  const triggerRemixTransition = useCallback(
    async (targetTrack: Track, immediate = false) => {
      const cur = currentTrackRef.current;
      if (!cur || cur.id === targetTrack.id) return;
      if (
        mixSessionRef.current.active &&
        mixSessionRef.current.sourceTrackId === cur.id &&
        mixSessionRef.current.targetTrackId === targetTrack.id
      ) {
        return;
      }

      if (immediate) {
        showToast(`AutoMix · Mixing into "${targetTrack.title}"`, "info");
      }

      // Case A: Dual HTML5 Audio Decks -> true overlapping equal-power crossfade
      const incomingDirect = resolveDirectStream(targetTrack);
      if (activeStreamUrlRef.current && incomingDirect) {
        const ok = await startDirectCrossfade(
          cur,
          targetTrack,
          incomingDirect,
          immediate ? 2600 : 3800
        );
        if (ok) return;
      }

      // Case B: YouTube IFrame / Mixed source -> cosine outro taper + smooth intro swell
      if (mixIntervalRef.current !== null) {
        window.clearInterval(mixIntervalRef.current);
        mixIntervalRef.current = null;
      }
      mixSessionRef.current = {
        active: true,
        sourceTrackId: cur.id,
        targetTrackId: targetTrack.id,
        phase: "outro",
      };
      setIsAutoMixing(true);
      setAutoMixTarget(targetTrack);

      const fadeOutMs = immediate ? 900 : 2200;
      const startedAt = Date.now();
      const sourceDeck = activeDeckRef.current;
      const sourceAudio = activeStreamUrlRef.current ? getAudioElement(sourceDeck) : null;

      mixIntervalRef.current = window.setInterval(() => {
        if (!currentTrackRef.current || currentTrackRef.current.id !== cur.id) {
          cancelAutoMixFade(false);
          return;
        }
        const p = Math.min(1, (Date.now() - startedAt) / fadeOutMs);
        const baseVol = isMutedRef.current ? 0 : volumeRef.current;
        const factor = 1 - 0.84 * (1 - Math.cos(p * Math.PI * 0.5));
        if (sourceAudio && activeStreamUrlRef.current) {
          sourceAudio.volume = Math.max(0, Math.min(1, baseVol * factor));
        } else if (ytPlayerRef.current && activeVideoIdRef.current) {
          try {
            if (!isMutedRef.current) {
              ytPlayerRef.current.setVolume(Math.max(5, Math.round(baseVol * factor * 100)));
            }
          } catch {
            // ignore
          }
        }
        if (p >= 1) {
          if (mixIntervalRef.current !== null) {
            window.clearInterval(mixIntervalRef.current);
            mixIntervalRef.current = null;
          }
          void playTrack(targetTrack, undefined, { introSwell: true, preserveActiveTransition: true });
        }
      }, 55);
    },
    [cancelAutoMixFade, playTrack, resolveDirectStream, showToast, startDirectCrossfade]
  );

  const advanceWithContinuation = useCallback(
    async (opts?: { fromAutoMix?: boolean; immediateRemix?: boolean }) => {
      const track = currentTrackRef.current;
      if (!track) return;

      if (repeatRef.current === "one" && !opts?.immediateRemix) {
        cancelAutoMixFade(true);
        if (activeStreamUrlRef.current) {
          const audio = getAudioElement(activeDeckRef.current);
          if (audio) {
            audio.currentTime = 0;
            audio.play().catch(() => {});
          }
        } else if (ytPlayerRef.current) {
          ytPlayerRef.current.seekTo(0, true);
          ytPlayerRef.current.playVideo();
        }
        setCurrentTime(0);
        setIsPlaying(true);
        return;
      }

      let upcoming = getUpcomingTrack();
      if (!upcoming && autoMixRef.current) {
        const added = await ensureContinuousQueue(track, true);
        if (added.length > 0) {
          upcoming = added[0];
          if (!opts?.immediateRemix) {
            showToast(`AutoMix · Continuing with "${upcoming.title}"`, "info");
          }
        }
      }

      if (!upcoming) {
        cancelAutoMixFade(true);
        setIsPlaying(false);
        return;
      }

      if (opts?.immediateRemix && autoMixRef.current) {
        await triggerRemixTransition(upcoming, true);
        return;
      }

      await playTrack(upcoming, undefined, {
        introSwell: Boolean(opts?.fromAutoMix && autoMixRef.current),
      });
    },
    [cancelAutoMixFade, ensureContinuousQueue, getUpcomingTrack, playTrack, showToast, triggerRemixTransition]
  );

  const nextTrack = useCallback(() => {
    void advanceWithContinuation({ fromAutoMix: false });
  }, [advanceWithContinuation]);

  nextTrackRef.current = nextTrack;

  const remixNext = useCallback(() => {
    const track = currentTrackRef.current;
    if (!track) return;
    if (!autoMixRef.current) {
      setAutoMix(true);
    }
    void advanceWithContinuation({ fromAutoMix: true, immediateRemix: true });
  }, [advanceWithContinuation]);

  const prevTrack = useCallback(() => {
    const track = currentTrackRef.current;
    const q = queueRef.current;
    if (!track || q.length === 0) return;
    const idx = q.findIndex((t) => t.id === track.id);
    const prevIdx = idx <= 0 ? q.length - 1 : idx - 1;
    playTrack(q[prevIdx]);
  }, [playTrack]);

  prevTrackRef.current = prevTrack;

  const togglePlay = useCallback(() => {
    if (!currentTrackRef.current) return;
    if (activeStreamUrlRef.current) {
      const audio = getAudioElement(activeDeckRef.current);
      if (!audio) return;
      if (audio.paused) {
        audio
          .play()
          .then(() => {
            setIsPlaying(true);
            setPlaybackError(null);
          })
          .catch(() => setPlaybackError("Tap Play again to start audio"));
      } else {
        cancelAutoMixFade(true);
        audio.pause();
        setIsPlaying(false);
      }
      return;
    }

    const player = ytPlayerRef.current;
    if (player) {
      try {
        const state = player.getPlayerState();
        if (state === 1 || state === 3) {
          cancelAutoMixFade(true);
          player.pauseVideo();
          setIsPlaying(false);
        } else {
          player.playVideo();
          setIsPlaying(true);
          setPlaybackError(null);
        }
      } catch {
        setIsPlaying((p) => !p);
      }
    }
  }, [cancelAutoMixFade]);

  togglePlayRef.current = togglePlay;

  const seek = useCallback(
    (time: number) => {
      lastSeekAtRef.current = Date.now();
      if (mixSessionRef.current.active && mixSessionRef.current.phase !== "intro") {
        cancelAutoMixFade(true);
      }
      setCurrentTime(time);
      if (activeStreamUrlRef.current) {
        const audio = getAudioElement(activeDeckRef.current);
        if (audio) audio.currentTime = time;
        return;
      }
      try {
        ytPlayerRef.current?.seekTo(time, true);
      } catch {
        // ignore
      }
    },
    [cancelAutoMixFade]
  );

  seekRef.current = seek;

  const syncAudioTime = useCallback(
    (time: number, total: number, deck?: "a" | "b") => {
      if (deck && deck !== activeDeckRef.current) return;
      if (Number.isFinite(time) && time >= 0) setCurrentTime(time);
      if (Number.isFinite(total) && total > 0) setDuration(total);
      if (
        typeof navigator !== "undefined" &&
        "mediaSession" in navigator &&
        typeof navigator.mediaSession.setPositionState === "function" &&
        Number.isFinite(total) &&
        total > 0 &&
        Number.isFinite(time) &&
        time >= 0
      ) {
        try {
          navigator.mediaSession.setPositionState({
            duration: total,
            playbackRate: 1,
            position: Math.min(time, total),
          });
        } catch {
          // ignore unsupported mediaSession timing edge cases
        }
      }

      const cur = currentTrackRef.current;
      if (!cur || !Number.isFinite(total) || total <= 0 || !Number.isFinite(time)) return;
      if (autoMixRef.current && time > 4) {
        void ensureContinuousQueue(cur);
      }
      if (!autoMixRef.current || repeatRef.current === "one" || !isPlayingRef.current) return;
      if (mixSessionRef.current.active) return;
      if (Date.now() - lastSeekAtRef.current < 1400) return;

      const upcoming = getUpcomingTrack();
      if (!upcoming || upcoming.id === cur.id) return;

      const dualHtml5 = Boolean(activeStreamUrlRef.current && resolveDirectStream(upcoming));
      const minDur = dualHtml5 ? 14 : 18;
      const leadSeconds = dualHtml5 ? (total > 45 ? 4.4 : 3.2) : total > 45 ? 3.0 : 2.2;
      const remaining = total - time;
      if (total >= minDur && time >= 6 && remaining <= leadSeconds && remaining > 0.3) {
        void triggerRemixTransition(upcoming, false);
      }
    },
    [ensureContinuousQueue, getUpcomingTrack, resolveDirectStream, triggerRemixTransition]
  );

  const setVolume = useCallback(
    (vol: number) => {
      const clamped = Math.max(0, Math.min(1, vol));
      cancelAutoMixFade(false);
      setVolumeState(clamped);
      if (clamped > 0) setIsMuted(false);

      const audio = getAudioElement(activeDeckRef.current);
      if (audio) {
        audio.volume = clamped;
        audio.muted = clamped === 0;
      }
      try {
        if (ytPlayerRef.current) {
          if (clamped === 0) ytPlayerRef.current.mute();
          else {
            ytPlayerRef.current.unMute();
            ytPlayerRef.current.setVolume(Math.round(clamped * 100));
          }
        }
      } catch {
        // ignore
      }
    },
    [cancelAutoMixFade]
  );

  const toggleMute = useCallback(() => {
    setIsMuted((muted) => {
      const nextMuted = !muted;
      const audio = getAudioElement(activeDeckRef.current);
      if (audio) audio.muted = nextMuted;
      try {
        if (ytPlayerRef.current) {
          if (nextMuted) ytPlayerRef.current.mute();
          else {
            ytPlayerRef.current.unMute();
            ytPlayerRef.current.setVolume(Math.round(volumeRef.current * 100));
          }
        }
      } catch {
        // ignore
      }
      return nextMuted;
    });
  }, []);

  const registerYouTubePlayer = useCallback((player: YouTubePlayerHandle | null) => {
    ytPlayerRef.current = player;
    if (player && activeVideoIdRef.current && !activeStreamUrlRef.current) {
      try {
        if (isMutedRef.current) player.mute();
        else {
          player.unMute();
          player.setVolume(Math.round(volumeRef.current * 100));
        }
        player.loadVideoById(activeVideoIdRef.current);
      } catch {
        // ignore
      }
    }
  }, []);

  const handleYouTubeStateChange = useCallback((stateCode: number) => {
    // -1: unstarted, 0: ended, 1: playing, 2: paused, 3: buffering, 5: cued
    if (activeStreamUrlRef.current) return;
    if (stateCode === 1) {
      setIsPlaying(true);
      setIsLoadingStream(false);
      setPlaybackError(null);
    } else if (stateCode === 2) {
      setIsPlaying(false);
      setIsLoadingStream(false);
    } else if (stateCode === 3) {
      setIsLoadingStream(true);
    } else if (stateCode === 0) {
      void advanceWithContinuation({ fromAutoMix: autoMixRef.current });
    } else if (stateCode === 5) {
      setIsLoadingStream(false);
      setIsPlaying(false);
      setPlaybackError("Tap the YouTube play button above to start playback");
    }
  }, [advanceWithContinuation]);

  const handleYouTubeError = useCallback(
    (errorCode: number) => {
      const track = currentTrackRef.current;
      const vid = activeVideoIdRef.current;
      if (!track || activeStreamUrlRef.current) return;
      if (vid) failedVideosRef.current.add(vid);
      const reqId = playRequestIdRef.current;
      if ([2, 5, 100, 101, 150, 152, 153].includes(errorCode)) {
        attemptAudioFallback(track, reqId);
      }
    },
    [attemptAudioFallback]
  );

  const handleAudioEnded = useCallback(
    (deck?: "a" | "b") => {
      if (deck && deck !== activeDeckRef.current) return;
      if (!activeStreamUrlRef.current) return;
      void advanceWithContinuation({ fromAutoMix: autoMixRef.current });
    },
    [advanceWithContinuation]
  );

  const handleAudioError = useCallback((deck?: "a" | "b") => {
    if (deck && deck !== activeDeckRef.current) return;
    if (!activeStreamUrlRef.current) return;
    setIsPlaying(false);
    setIsLoadingStream(false);
    setPlaybackError("Stream unavailable on this device");
  }, []);

  // Sync Web Media Session API (lock-screen / Control Center / desktop media keys)
  useEffect(() => {
    if (typeof navigator === "undefined" || !("mediaSession" in navigator)) return;
    const ms = navigator.mediaSession;
    if (!currentTrack) {
      ms.metadata = null;
      ms.playbackState = "none";
      return;
    }

    const artworkUrl = currentTrack.artwork_path || currentTrack.album?.artwork_path;
    try {
      ms.metadata = new MediaMetadata({
        title: currentTrack.title,
        artist: currentTrack.primary_artist?.name || "MusicVerse",
        album: currentTrack.album?.title || "MusicVerse",
        artwork: artworkUrl
          ? [
              { src: artworkUrl, sizes: "256x256" },
              { src: artworkUrl, sizes: "512x512" },
            ]
          : [],
      });
    } catch {
      // ignore invalid artwork metadata
    }
    ms.playbackState = isPlaying ? "playing" : "paused";
  }, [currentTrack, isPlaying]);

  useEffect(() => {
    if (typeof navigator === "undefined" || !("mediaSession" in navigator)) return;
    const ms = navigator.mediaSession;
    const registerAction = (action: MediaSessionAction, handler: MediaSessionActionHandler | null) => {
      try {
        ms.setActionHandler(action, handler);
      } catch {
        // unsupported action in this browser
      }
    };

    registerAction("play", () => {
      if (activeStreamUrlRef.current) {
        getAudioElement(activeDeckRef.current)
          ?.play()
          .then(() => setIsPlaying(true))
          .catch(() => {});
      } else if (ytPlayerRef.current) {
        ytPlayerRef.current.playVideo();
        setIsPlaying(true);
      } else {
        togglePlayRef.current();
      }
    });
    registerAction("pause", () => {
      if (activeStreamUrlRef.current) {
        getAudioElement(activeDeckRef.current)?.pause();
        setIsPlaying(false);
      } else if (ytPlayerRef.current) {
        ytPlayerRef.current.pauseVideo();
        setIsPlaying(false);
      } else {
        togglePlayRef.current();
      }
    });
    registerAction("previoustrack", () => prevTrackRef.current());
    registerAction("nexttrack", () => nextTrackRef.current());
    registerAction("seekto", (details) => {
      if (typeof details.seekTime === "number") seekRef.current(details.seekTime);
    });
    registerAction("seekbackward", (details) => {
      const audio = getAudioElement(activeDeckRef.current);
      const cur = activeStreamUrlRef.current
        ? (audio?.currentTime ?? 0)
        : (ytPlayerRef.current?.getCurrentTime?.() ?? 0);
      seekRef.current(Math.max(0, cur - (details.seekOffset || 10)));
    });
    registerAction("seekforward", (details) => {
      const audio = getAudioElement(activeDeckRef.current);
      const cur = activeStreamUrlRef.current
        ? (audio?.currentTime ?? 0)
        : (ytPlayerRef.current?.getCurrentTime?.() ?? 0);
      seekRef.current(cur + (details.seekOffset || 10));
    });

    return () => {
      (["play", "pause", "previoustrack", "nexttrack", "seekto", "seekbackward", "seekforward"] as MediaSessionAction[]).forEach(
        (a) => registerAction(a, null)
      );
    };
  }, []);

  // Resync UI when tab/browser returns from background
  useEffect(() => {
    if (typeof document === "undefined") return;
    const onVisibility = () => {
      if (document.hidden || !currentTrackRef.current) return;
      if (activeStreamUrlRef.current) {
        const audio = getAudioElement(activeDeckRef.current);
        if (audio) {
          setIsPlaying(!audio.paused);
          syncAudioTime(audio.currentTime, audio.duration);
        }
        return;
      }
      const yt = ytPlayerRef.current;
      if (yt && activeVideoIdRef.current) {
        try {
          const st = yt.getPlayerState();
          setIsPlaying(st === 1);
          syncAudioTime(yt.getCurrentTime(), yt.getDuration());
        } catch {
          // ignore
        }
      }
    };
    document.addEventListener("visibilitychange", onVisibility);
    return () => document.removeEventListener("visibilitychange", onVisibility);
  }, [syncAudioTime]);

  const toggleShuffle = useCallback(() => {
    setShuffle((p) => {
      showToast(!p ? "Shuffle enabled" : "Shuffle disabled", "info");
      return !p;
    });
  }, [showToast]);

  const cycleRepeat = useCallback(() => {
    setRepeat((p) => {
      const next: RepeatMode = p === "off" ? "all" : p === "all" ? "one" : "off";
      showToast(`Repeat: ${next}`, "info");
      return next;
    });
  }, [showToast]);

  const toggleAutoMix = useCallback(() => {
    setAutoMix((prev) => {
      const next = !prev;
      if (!next) {
        cancelAutoMixFade(true);
        showToast("AutoMix turned off", "info");
      } else {
        showToast("AutoMix enabled — seamless remix transitions & continue", "success");
        if (currentTrackRef.current) {
          void ensureContinuousQueue(currentTrackRef.current);
        }
      }
      return next;
    });
  }, [cancelAutoMixFade, ensureContinuousQueue, showToast]);

  const addToQueue = useCallback(
    (track: Track) => {
      setQueue((prev) => [...prev, track]);
      showToast(`Added "${track.title}" to queue`, "success");
    },
    [showToast]
  );

  const removeFromQueue = useCallback((index: number) => {
    setQueue((prev) => prev.filter((_, i) => i !== index));
  }, []);

  const clearQueue = useCallback(() => {
    setQueue(currentTrack ? [currentTrack] : []);
  }, [currentTrack]);

  const toggleLikeTrack = useCallback(
    async (trackId: number, trackObj?: Track) => {
      const target =
        trackObj ||
        queue.find((t) => t.id === trackId) ||
        historyTracks.find((t) => t.id === trackId) ||
        (currentTrack?.id === trackId ? currentTrack : undefined);
      setLikedTracks((prev) => {
        const exists = prev.some((t) => t.id === trackId);
        if (exists) {
          showToast("Removed from Liked Songs", "info");
          return prev.filter((t) => t.id !== trackId);
        }
        if (!target) return prev;
        showToast("Added to Liked Songs", "success");
        return [target, ...prev];
      });
    },
    [queue, historyTracks, currentTrack, showToast]
  );

  const toggleFollowArtist = useCallback(
    (artistId: number, artistObj?: Artist) => {
      setFollowedArtists((prev) => {
        const exists = prev.some((a) => a.id === artistId);
        if (exists) {
          showToast("Removed from Followed Artists", "info");
          return prev.filter((a) => a.id !== artistId);
        }
        const target =
          artistObj ||
          queue.find((t) => t.primary_artist?.id === artistId)?.primary_artist ||
          (currentTrack?.primary_artist?.id === artistId ? currentTrack.primary_artist : undefined);
        if (!target) return prev;
        showToast(`Following ${target.name}`, "success");
        return [target, ...prev];
      });
    },
    [queue, currentTrack, showToast]
  );

  const toggleSaveAlbum = useCallback(
    (albumId: number, albumObj?: Album) => {
      setSavedAlbums((prev) => {
        const exists = prev.some((a) => a.id === albumId);
        if (exists) {
          showToast("Removed album from Your Library", "info");
          return prev.filter((a) => a.id !== albumId);
        }
        if (!albumObj) return prev;
        showToast(`Saved "${albumObj.title}" to Your Library`, "success");
        return [albumObj, ...prev];
      });
    },
    [showToast]
  );

  const toggleSavePlaylist = useCallback(
    (playlistId: number, playlistObj?: Playlist) => {
      setSavedPlaylists((prev) => {
        const exists = prev.some((p) => p.id === playlistId);
        if (exists) {
          showToast("Removed playlist from Your Library", "info");
          return prev.filter((p) => p.id !== playlistId);
        }
        if (!playlistObj) return prev;
        showToast(`Saved "${playlistObj.title}" to Your Library`, "success");
        return [playlistObj, ...prev];
      });
    },
    [showToast]
  );

  const toggleDownloadTrack = useCallback(
    (trackId: number, trackObj?: Track) => {
      const target =
        trackObj ||
        queue.find((t) => t.id === trackId) ||
        historyTracks.find((t) => t.id === trackId) ||
        (currentTrack?.id === trackId ? currentTrack : undefined);
      setDownloadedTracks((prev) => {
        const exists = prev.some((t) => t.id === trackId);
        if (exists) {
          showToast("Removed from Offline Saved", "info");
          return prev.filter((t) => t.id !== trackId);
        }
        if (!target) return prev;
        showToast(`Saved "${target.title}" for Offline session`, "success");
        return [target, ...prev];
      });
    },
    [queue, historyTracks, currentTrack, showToast]
  );

  const updatePlaylist = useCallback(
    (playlistId: number, title: string, description: string) => {
      setCustomPlaylists((prev) =>
        prev.map((pl) =>
          pl.id === playlistId
            ? {
                ...pl,
                title: title.trim() || pl.title,
                description: description.trim() || pl.description,
              }
            : pl
        )
      );
      showToast("Playlist updated", "success");
    },
    [showToast]
  );

  const deletePlaylist = useCallback(
    (playlistId: number) => {
      setCustomPlaylists((prev) => prev.filter((p) => p.id !== playlistId));
      showToast("Playlist deleted", "info");
    },
    [showToast]
  );

  const createPlaylist = useCallback(
    async (title: string, description: string, initialTrackId?: number) => {
      const track = initialTrackId
        ? knownTracksRef.current.get(initialTrackId) ||
          queue.find((t) => t.id === initialTrackId) ||
          historyTracks.find((t) => t.id === initialTrackId)
        : undefined;
      const newPl: Playlist = {
        id: Date.now(),
        title: title.trim() || "Untitled Playlist",
        slug: `pl-${Date.now()}`,
        description: description.trim() || "Personal playlist",
        artwork_path: track?.artwork_path ?? null,
        is_editorial: false,
        is_public: true,
        songs: track ? [track] : [],
      };
      setCustomPlaylists((prev) => [newPl, ...prev]);
      showToast(`Playlist "${newPl.title}" created`, "success");
    },
    [queue, historyTracks, showToast]
  );

  const createPlaylistWithTracks = useCallback(
    (title: string, description: string, tracks: Track[], artwork?: string | null) => {
      const newPl: Playlist = {
        id: Date.now(),
        title: title.trim() || "Imported Playlist",
        slug: `pl-${Date.now()}`,
        description: description.trim() || "Imported from YouTube / Spotify",
        artwork_path: artwork ?? tracks[0]?.artwork_path ?? null,
        is_editorial: false,
        is_public: true,
        songs: tracks,
      };
      setCustomPlaylists((prev) => [newPl, ...prev]);
      return newPl;
    },
    []
  );

  const addTracksToPlaylist = useCallback((playlistId: number, incoming: Track[]): number => {
    if (incoming.length === 0) return 0;
    let addedCount = 0;
    setCustomPlaylists((prev) =>
      prev.map((pl) => {
        if (pl.id !== playlistId) return pl;
        const existing = pl.songs ?? [];
        const existingIds = new Set(existing.map((s) => s.id));
        const uniqueNew = incoming.filter((t) => !existingIds.has(t.id));
        addedCount = uniqueNew.length;
        return {
          ...pl,
          artwork_path: pl.artwork_path || uniqueNew[0]?.artwork_path || null,
          songs: [...existing, ...uniqueNew],
        };
      })
    );
    return addedCount || incoming.length;
  }, []);

  const addTrackToPlaylist = useCallback(
    async (playlistId: number, trackId: number, trackObj?: Track) => {
      const track =
        trackObj ||
        knownTracksRef.current.get(trackId) ||
        queue.find((t) => t.id === trackId) ||
        historyTracks.find((t) => t.id === trackId);
      if (!track) return;
      addTracksToPlaylist(playlistId, [track]);
      showToast("Added to playlist", "success");
    },
    [addTracksToPlaylist, queue, historyTracks, showToast]
  );

  const openAddToPlaylist = useCallback((track: Track) => {
    knownTracksRef.current.set(track.id, track);
    setAddToPlaylistTrackId(track.id);
  }, []);

  const setImportLinkOpen = useCallback((open: boolean, targetPlaylistId?: number | null) => {
    if (typeof targetPlaylistId !== "undefined") {
      setImportTargetPlaylistId(targetPlaylistId);
    } else if (!open) {
      setImportTargetPlaylistId(null);
    }
    setImportLinkOpenState(open);
  }, []);

  const importLinkToPlaylist = useCallback(
    async (url: string, targetPlaylistId?: number | null, customTitle?: string) => {
      const res = await musicApi.importFromLink(url);
      if (!res.tracks || res.tracks.length === 0) {
        throw new Error("No playable songs matched from that link.");
      }
      let targetPl: Playlist | undefined;
      if (targetPlaylistId) {
        const existingPl = customPlaylists.find((p) => p.id === targetPlaylistId);
        if (existingPl) {
          addTracksToPlaylist(existingPl.id, res.tracks);
          targetPl = {
            ...existingPl,
            songs: [...(existingPl.songs ?? []), ...res.tracks],
          };
          showToast(
            `Added ${res.tracks.length} track${res.tracks.length === 1 ? "" : "s"} from ${res.platform} to "${existingPl.title}"`,
            "success"
          );
          return {
            playlist: targetPl,
            addedCount: res.tracks.length,
            matchedCount: res.matchedCount,
            platform: res.platform,
          };
        }
      }
      const created = createPlaylistWithTracks(
        customTitle?.trim() || res.title,
        res.description || `Imported from ${res.platform}`,
        res.tracks,
        res.thumb
      );
      showToast(
        `Created "${created.title}" with ${res.tracks.length} track${res.tracks.length === 1 ? "" : "s"} from ${res.platform}`,
        "success"
      );
      return {
        playlist: created,
        addedCount: res.tracks.length,
        matchedCount: res.matchedCount,
        platform: res.platform,
      };
    },
    [addTracksToPlaylist, createPlaylistWithTracks, customPlaylists, showToast]
  );

  const removeTrackFromPlaylist = useCallback(
    async (playlistId: number, trackId: number) => {
      setCustomPlaylists((prev) =>
        prev.map((pl) =>
          pl.id === playlistId
            ? { ...pl, songs: (pl.songs ?? []).filter((s) => s.id !== trackId) }
            : pl
        )
      );
      showToast("Removed from playlist", "info");
    },
    [showToast]
  );

  const addRecentSearch = useCallback((query: string) => {
    const clean = query.trim();
    if (!clean) return;
    setRecentSearches((prev) => [clean, ...prev.filter((q) => q !== clean)].slice(0, 8));
  }, []);

  const clearRecentSearches = useCallback(() => setRecentSearches([]), []);
  const toggleTheme = useCallback(() => setTheme((p) => (p === "dark" ? "light" : "dark")), []);
  const changeDefaultLanguage = useCallback(
    (code: string) => {
      setDefaultLanguage(code);
      if (activeProfile) {
        const updated = { ...activeProfile, language: code };
        setActiveProfile(updated);
        setProfiles((prev) => prev.map((p) => (p.id === activeProfile.id ? updated : p)));
      }
    },
    [activeProfile]
  );

  const loginWithNameAndLanguage = useCallback(
    (rawName: string, language: string): LocalUserProfile => {
      if (activeProfile) {
        flushProfileSnapshot(activeProfile.id);
      }
      const cleanName = rawName.trim() || "Listener";
      const existing = profiles.find((p) => p.name.toLowerCase() === cleanName.toLowerCase());
      if (existing) {
        const updated: LocalUserProfile = { ...existing, name: cleanName, language };
        setProfiles((prev) => prev.map((p) => (p.id === existing.id ? updated : p)));
        hydrateFromProfile(updated);
        setProfileSwitcherOpen(false);
        showToast(`Welcome back, ${updated.name}`, "success");
        return updated;
      }

      const fresh: LocalUserProfile = {
        id: `u-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        name: cleanName,
        language,
        createdAt: new Date().toISOString(),
      };
      setProfiles((prev) => [fresh, ...prev]);
      hydrateFromProfile(fresh);
      setProfileSwitcherOpen(false);
      showToast(`Welcome, ${fresh.name}`, "success");
      return fresh;
    },
    [activeProfile, flushProfileSnapshot, hydrateFromProfile, profiles, showToast]
  );

  const switchProfile = useCallback(
    (profileId: string | null) => {
      if (activeProfile) {
        flushProfileSnapshot(activeProfile.id);
      }
      if (!profileId) {
        hydrateFromProfile(null);
        setProfileSwitcherOpen(false);
        return;
      }
      const target = profiles.find((p) => p.id === profileId) || null;
      if (target) {
        hydrateFromProfile(target);
        setProfileSwitcherOpen(false);
        showToast(`Switched to ${target.name}`, "success");
      }
    },
    [activeProfile, flushProfileSnapshot, hydrateFromProfile, profiles, showToast]
  );

  const deleteProfile = useCallback(
    (profileId: string) => {
      try {
        localStorage.removeItem(profileDataKey(profileId));
      } catch {
        // ignore
      }
      const remaining = profiles.filter((p) => p.id !== profileId);
      setProfiles(remaining);
      if (activeProfile?.id === profileId) {
        hydrateFromProfile(remaining[0] || null);
      }
      showToast("Profile removed", "info");
    },
    [activeProfile, hydrateFromProfile, profiles, showToast]
  );

  return (
    <PlayerContext.Provider
      value={{
        user: null,
        authLoading: false,
        preferencesReady: hydrated,
        activeProfile,
        profiles,
        isProfileSwitcherOpen,
        setProfileSwitcherOpen,
        loginWithNameAndLanguage,
        switchProfile,
        deleteProfile,
        login: async () => {},
        register: async () => {},
        logout: async () => {},
        currentTrack,
        activeVideoId,
        activeStreamUrl,
        activeSourceLabel,
        isRawIpOrigin,
        suggestedPlayableUrl,
        ipBannerDismissed,
        dismissIpBanner,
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
        queue,
        historyTracks,
        likedTracks,
        likedTrackIds,
        followedArtists,
        followedArtistIds,
        savedAlbums,
        savedAlbumIds,
        savedPlaylists,
        savedPlaylistIds,
        downloadedTracks,
        downloadedTrackIds,
        userPlaylists,
        customPlaylists,
        recentSearches,
        theme,
        defaultLanguage,
        setDefaultLanguage,
        changeDefaultLanguage,
        isRightPanelOpen,
        rightPanelTab,
        isFullScreenPlayer,
        isSidebarCollapsed,
        isCreatePlaylistOpen,
        isImportLinkOpen,
        importTargetPlaylistId,
        addToPlaylistTrackId,
        toasts,
        playTrack,
        playTrackList,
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
        addToQueue,
        removeFromQueue,
        clearQueue,
        registerYouTubePlayer,
        handleYouTubeStateChange,
        handleYouTubeError,
        handleAudioEnded,
        handleAudioError,
        toggleLikeTrack,
        toggleFollowArtist,
        toggleSaveAlbum,
        toggleSavePlaylist,
        toggleDownloadTrack,
        createPlaylist,
        createPlaylistWithTracks,
        updatePlaylist,
        addTrackToPlaylist,
        addTracksToPlaylist,
        importLinkToPlaylist,
        openAddToPlaylist,
        removeTrackFromPlaylist,
        deletePlaylist,
        addRecentSearch,
        clearRecentSearches,
        toggleTheme,
        setRightPanelOpen,
        setRightPanelTab,
        setFullScreenPlayer,
        setSidebarCollapsed,
        setCreatePlaylistOpen,
        setImportLinkOpen,
        setImportTargetPlaylistId,
        setAddToPlaylistTrackId,
        showToast,
      }}
    >
      {children}
    </PlayerContext.Provider>
  );
}

export function usePlayer() {
  const ctx = useContext(PlayerContext);
  if (!ctx) throw new Error("usePlayer must be used within PlayerProvider");
  return ctx;
}
