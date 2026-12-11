import { Album, Artist, Genre, Language, LyricLine, PlaybackAuth, Playlist, Track } from "@/types/music";

const API = process.env.NEXT_PUBLIC_API_URL || "/api";
const YTM = `${API}/ytmusic`;
const SOURCES = `${API}/sources`;
const COLORS = ["#1DB954", "#10B981", "#0EA5E9", "#6366F1", "#EC4899", "#F59E0B", "#8B5CF6"];

const langRows = [
  ["en", "English", "English", "Latin"],
  ["te", "Telugu", "\u0c24\u0c46\u0c32\u0c41\u0c17\u0c41", "Telugu"],
  ["hi", "Hindi", "\u0939\u093f\u0928\u094d\u0926\u0940", "Devanagari"],
  ["ta", "Tamil", "\u0ba4\u0bae\u0bbf\u0bb4\u0bcd", "Tamil"],
  ["kn", "Kannada", "\u0c95\u0ca8\u0ccd\u0ca8\u0ca1", "Kannada"],
  ["ml", "Malayalam", "\u0d2e\u0d32\u0d2f\u0d3e\u0d33\u0d02", "Malayalam"],
  ["pa", "Punjabi", "\u0a2a\u0a70\u0a1c\u0a3e\u0a2c\u0a40", "Gurmukhi"],
  ["bn", "Bengali", "\u09ac\u09be\u0982\u09b2\u09be", "Bengali"],
  ["mr", "Marathi", "\u092e\u0930\u093e\u0920\u0940", "Devanagari"],
  ["ur", "Urdu", "\u0627\u0631\u062f\u0648", "Arabic"],
  ["ar", "Arabic", "\u0627\u0644\u0639\u0631\u0628\u064a\u0629", "Arabic"],
  ["ko", "Korean", "\ud55c\uad6d\uc5b4", "Hangul"],
  ["ja", "Japanese", "\u65e5\u672c\u8a9e", "Kanji"],
  ["es", "Spanish", "Espa\u00f1ol", "Latin"],
  ["fr", "French", "Fran\u00e7ais", "Latin"],
];

export const LANGUAGES: Language[] = langRows.map(([iso_code, name, native_name, script], index) => ({
  id: index + 1,
  iso_code,
  name,
  native_name,
  script,
  is_rtl: iso_code === "ur" || iso_code === "ar",
  is_active: true,
}));

export const GENRES: Genre[] = [
  ["Pop", "pop", "Global hooks & shimmering synths", "#E11D48"],
  ["Hip-Hop/Rap", "hip-hop", "Heavy 808s & sharp lyricism", "#EA580C"],
  ["Rock", "rock", "Electric riffs & arena energy", "#DC2626"],
  ["Classical", "classical", "Timeless symphonies & solo piano", "#4F46E5"],
  ["Electronic", "electronic", "Club pulses & euphoric drops", "#0891B2"],
  ["Jazz", "jazz", "Velvet brass & midnight sessions", "#B45309"],
  ["Acoustic", "acoustic", "Dreamy guitars & warm acoustics", "#059669"],
  ["R&B/Soul", "rnb-soul", "Smooth vocals & late-night grooves", "#9333EA"],
  ["Ambient", "ambient", "Calm soundscapes & deep focus", "#2563EB"],
  ["World", "world", "Global & regional traditions", "#16A34A"],
].map(([name, slug, tagline, accent_color], index) => ({
  id: index + 1,
  name,
  slug,
  tagline,
  accent_color,
}));

export type RawSong = {
  id?: string;
  audiusId?: string;
  videoId?: string;
  title: string;
  artist?: string;
  artistId?: string | null;
  album?: string | null;
  albumId?: string | null;
  duration?: number;
  thumb?: string | null;
  language?: string;
  explicit?: boolean;
  streamUrl?: string;
  fallbackStreamUrl?: string;
  fallbackSource?: string;
  source?: string;
};

type RawAlbum = {
  browseId: string;
  title: string;
  artist?: string;
  artistId?: string | null;
  thumb?: string | null;
  year?: string | null;
  description?: string | null;
  tracks?: RawSong[];
};

type RawArtist = {
  browseId: string;
  name: string;
  description?: string | null;
  subscribers?: string | null;
  monthlyListeners?: string | null;
  avatar?: string | null;
  banner?: string | null;
  thumb?: string | null;
  songs?: RawSong[];
  albums?: RawAlbum[];
};

type RawPlaylist = {
  browseId: string;
  title: string;
  description?: string | null;
  author?: string | null;
  thumb?: string | null;
  tracks?: RawSong[];
};

const artistLookupCache = new Map<string, string>();
const albumLookupCache = new Map<string, string>();
const playlistLookupCache = new Map<string, string>();

function idFor(value: string) {
  let hash = 0;
  for (const char of value) hash = (hash * 31 + char.charCodeAt(0)) | 0;
  return Math.abs(hash) || 1;
}

export function resolveArtworkUrl(path?: string | null) {
  return path || "";
}

function defaultLangCode() {
  if (typeof window === "undefined") return "en";
  try {
    const raw = localStorage.getItem("musicverse_frontend_v2");
    const saved = raw ? JSON.parse(raw).defaultLanguage : null;
    if (LANGUAGES.some((item) => item.iso_code === saved)) return String(saved);
  } catch {
    // ignore
  }
  return "en";
}

async function request<T>(url: string): Promise<T> {
  const response = await fetch(url);
  if (!response.ok) {
    let detail = `Music catalog error (${response.status})`;
    try {
      const errBody = (await response.json()) as { detail?: string; message?: string };
      if (errBody?.detail) detail = errBody.detail;
      else if (errBody?.message) detail = errBody.message;
    } catch {
      // ignore non-json error bodies
    }
    throw new Error(detail);
  }
  return response.json() as Promise<T>;
}

function parseListeners(text?: string | null): number {
  if (!text) return 0;
  const clean = text.toUpperCase().replace(/[^0-9.KMB]/g, "");
  const num = parseFloat(clean);
  if (!Number.isFinite(num)) return 0;
  if (clean.endsWith("B")) return Math.round(num * 1_000_000_000);
  if (clean.endsWith("M")) return Math.round(num * 1_000_000);
  if (clean.endsWith("K")) return Math.round(num * 1_000);
  return Math.round(num);
}

function rememberArtist(id: number, browseIdOrName: string) {
  artistLookupCache.set(String(id), browseIdOrName);
}

function artistFrom(name: string, artwork?: string | null, browseId?: string | null): Artist {
  const clean = (name || "Unknown artist").split(",")[0].trim() || "Unknown artist";
  const key = browseId || clean.toLowerCase();
  const numericId = idFor(key);
  const slug = browseId || clean;
  rememberArtist(numericId, slug);
  return {
    id: numericId,
    youtubeBrowseId: browseId || undefined,
    name: name || clean,
    slug,
    initial_letter: clean[0]?.toUpperCase() || "#",
    avatar_path: artwork || null,
    is_verified: Boolean(browseId?.startsWith("UC")),
    monthly_listeners: 0,
  };
}

export function mapSong(song: RawSong, languageCode?: string): Track {
  const rawKey = song.videoId || song.id || `${song.title}:${song.artist || ""}`;
  const artist = artistFrom(song.artist || "Unknown artist", song.thumb, song.artistId);
  const title = song.title || "Unknown title";
  const albumTitle = song.album || song.source || "YouTube Music";
  const albumIdNum = idFor(song.albumId || `${albumTitle}:${artist.name}`);
  if (song.albumId) {
    albumLookupCache.set(String(albumIdNum), song.albumId);
  }
  const album: Album = {
    id: albumIdNum,
    youtubeBrowseId: song.albumId || undefined,
    title: albumTitle,
    slug: song.albumId || encodeURIComponent(albumTitle),
    initial_letter: albumTitle.trim()[0]?.toUpperCase() || "#",
    artwork_path: song.thumb || null,
    artists: [artist],
  };
  return {
    id: idFor(rawKey),
    audiusId: song.audiusId,
    youtubeVideoId: song.videoId,
    streamUrl: song.streamUrl,
    fallbackStreamUrl: song.fallbackStreamUrl,
    fallbackSource: song.fallbackSource,
    source: song.source || "YouTube Music",
    accentColor: COLORS[idFor(rawKey) % COLORS.length],
    title,
    slug: title.toLowerCase().replace(/[^a-z0-9]+/g, "-"),
    initial_letter: title.trim()[0]?.toUpperCase() || "#",
    duration_seconds: Number(song.duration) || 0,
    artwork_path: song.thumb || null,
    is_explicit: Boolean(song.explicit),
    play_count: 0,
    primary_artist: artist,
    album,
    language: LANGUAGES.find((item) => item.iso_code === (song.language || languageCode)) || null,
  };
}

function mapAlbum(album: RawAlbum): Album {
  const artist = artistFrom(album.artist || "Various artists", album.thumb, album.artistId);
  const numericId = idFor(album.browseId);
  albumLookupCache.set(String(numericId), album.browseId);
  return {
    id: numericId,
    youtubeBrowseId: album.browseId,
    title: album.title || "Unknown album",
    slug: album.browseId,
    initial_letter: album.title?.trim()[0]?.toUpperCase() || "#",
    artwork_path: album.thumb || null,
    release_date: album.year || null,
    description: album.description || (album.year ? `YouTube Music album · ${album.year}` : "YouTube Music album"),
    artists: [artist],
    songs: album.tracks?.map((song) => mapSong(song)),
  };
}

function mapRawArtist(row: RawArtist): Artist {
  const key = row.browseId || row.name.toLowerCase();
  const id = idFor(key);
  rememberArtist(id, row.browseId || row.name);
  return {
    id,
    youtubeBrowseId: row.browseId,
    name: row.name,
    slug: row.browseId || row.name,
    initial_letter: row.name.trim()[0]?.toUpperCase() || "#",
    avatar_path: row.avatar || row.thumb || null,
    banner_path: row.banner || row.avatar || row.thumb || null,
    bio: row.description || null,
    is_verified: Boolean(row.browseId?.startsWith("UC")),
    monthly_listeners: parseListeners(row.monthlyListeners || row.subscribers),
  };
}

function mapRawPlaylist(pl: RawPlaylist): Playlist {
  const numericId = idFor(pl.browseId);
  playlistLookupCache.set(String(numericId), pl.browseId);
  return {
    id: numericId,
    youtubeBrowseId: pl.browseId,
    title: pl.title,
    slug: pl.browseId,
    description: pl.description || pl.author || "YouTube Music Mix",
    artwork_path: pl.thumb || null,
    is_editorial: true,
    is_public: true,
    songs: pl.tracks?.map((t) => mapSong(t)),
  };
}

async function ytSongs(path: string, languageCode?: string) {
  const rows = await request<RawSong[]>(`${YTM}${path}`);
  return rows.filter((song) => song.videoId || song.streamUrl).map((song) => mapSong(song, languageCode));
}

async function albumSearch(query: string) {
  const rows = await request<RawAlbum[]>(`${YTM}/albums/search?q=${encodeURIComponent(query)}`);
  return rows.filter((album) => album.browseId).map(mapAlbum);
}

function artistsFromSongs(songs: Track[]) {
  const artists = new Map<number, Artist>();
  for (const song of songs) {
    if (song.primary_artist) artists.set(song.primary_artist.id, song.primary_artist);
  }
  return [...artists.values()];
}

function resolveArtistIdentifier(id: string | number): string {
  const raw = decodeURIComponent(String(id));
  return artistLookupCache.get(raw) || raw;
}

function resolveAlbumIdentifier(id: string | number): string {
  const raw = decodeURIComponent(String(id));
  return albumLookupCache.get(raw) || raw;
}

function resolvePlaylistIdentifier(id: string | number): string {
  const raw = decodeURIComponent(String(id));
  return playlistLookupCache.get(raw) || raw;
}

const ok = <T,>(data: T) => ({ success: true, message: "OK", data });

export const musicApi = {
  getTrendingSongs: async (genre?: string) => {
    const lang = defaultLangCode();
    return ok(
      await ytSongs(
        genre
          ? `/search?q=${encodeURIComponent(`${genre} ${lang}`)}&page=3&language=${lang}`
          : `/language/${lang}/songs`,
        lang
      )
    );
  },

  getNewReleases: async () =>
    ok(await ytSongs(`/search?q=${encodeURIComponent("new music releases 2025 2026")}&page=3`)),

  getCharts: async (country = "IN") => ok(await ytSongs(`/charts?country=${encodeURIComponent(country)}`)),

  getPodcasts: async () =>
    ok(await ytSongs(`/search?q=${encodeURIComponent("music podcasts stories")}&type=podcasts&page=2`)),

  getRadioStations: async (tag = "") => {
    try {
      const rows = await request<RawSong[]>(`${SOURCES}/radio?tag=${encodeURIComponent(tag)}&limit=24`);
      return ok(rows.filter((r) => r.streamUrl).map((r) => mapSong(r)));
    } catch {
      return ok([] as Track[]);
    }
  },

  getAudiusTrending: async () => {
    try {
      const rows = await request<RawSong[]>(`${SOURCES}/audius/trending?limit=15`);
      return ok(rows.map((r) => mapSong(r)));
    } catch {
      return ok([] as Track[]);
    }
  },

  getSongs: async (params?: { letter?: string; language?: string; genre?: string }) => {
    if (params?.language) return musicApi.getLanguageSongs(params.language);
    const q = params?.genre || params?.letter || "top songs";
    const songs = await ytSongs(`/search?q=${encodeURIComponent(q)}&page=4`);
    return ok(
      params?.letter ? songs.filter((song) => song.initial_letter === params.letter?.toUpperCase()) : songs
    );
  },

  getArtists: async (params?: { letter?: string }) => {
    const query = params?.letter ? `${params.letter} singers` : "Arijit Singh, Taylor Swift, Shreya Ghoshal";
    try {
      const rows = await request<RawArtist[]>(`${YTM}/artists/search?q=${encodeURIComponent(query)}`);
      const artists = rows.map(mapRawArtist);
      return ok(
        params?.letter
          ? artists.filter((artist) => artist.initial_letter === params.letter?.toUpperCase())
          : artists
      );
    } catch {
      const songs = await ytSongs(`/search?q=${encodeURIComponent(params?.letter || "popular songs")}&page=4`);
      const artists = artistsFromSongs(songs);
      return ok(
        params?.letter
          ? artists.filter((artist) => artist.initial_letter === params.letter?.toUpperCase())
          : artists
      );
    }
  },

  getArtist: async (id: string | number) => {
    const identifier = resolveArtistIdentifier(id);
    try {
      const raw = await request<RawArtist>(`${YTM}/artists/${encodeURIComponent(identifier)}`);
      return ok(mapRawArtist(raw));
    } catch {
      return ok(null as Artist | null);
    }
  },

  getArtistSongs: async (id: string | number) => {
    const identifier = resolveArtistIdentifier(id);
    try {
      const raw = await request<RawArtist>(`${YTM}/artists/${encodeURIComponent(identifier)}`);
      return ok((raw.songs || []).map((s) => mapSong(s)));
    } catch {
      return ok([] as Track[]);
    }
  },

  getArtistAlbums: async (id: string | number) => {
    const identifier = resolveArtistIdentifier(id);
    try {
      const raw = await request<RawArtist>(`${YTM}/artists/${encodeURIComponent(identifier)}`);
      return ok((raw.albums || []).filter((a) => a.browseId).map(mapAlbum));
    } catch {
      return ok([] as Album[]);
    }
  },

  getAlbums: async (params?: { letter?: string; language?: string }) => {
    const lang = LANGUAGES.find((item) => item.iso_code === params?.language)?.name || "popular";
    const albums = await albumSearch(`${params?.letter || lang} music albums`);
    return ok(
      params?.letter ? albums.filter((album) => album.initial_letter === params.letter?.toUpperCase()) : albums
    );
  },

  getAlbum: async (id: string | number) => {
    const identifier = resolveAlbumIdentifier(id);
    if (!identifier.startsWith("MPRE") && !identifier.startsWith("OLAK")) {
      const found = await albumSearch(identifier);
      if (found[0]) {
        try {
          return ok(mapAlbum(await request<RawAlbum>(`${YTM}/albums/${encodeURIComponent(found[0].slug)}`)));
        } catch {
          return ok(found[0]);
        }
      }
      return ok(null as Album | null);
    }
    try {
      return ok(mapAlbum(await request<RawAlbum>(`${YTM}/albums/${encodeURIComponent(identifier)}`)));
    } catch {
      return ok(null as Album | null);
    }
  },

  getAlbumSongs: async (id: string | number) => ok((await musicApi.getAlbum(id)).data?.songs || []),

  getPlaylists: async (q?: string) => {
    try {
      const rows = await request<RawPlaylist[]>(
        `${YTM}/playlists${q ? `?q=${encodeURIComponent(q)}` : ""}`
      );
      return ok(rows.map(mapRawPlaylist));
    } catch {
      return ok([] as Playlist[]);
    }
  },

  getPlaylist: async (id: string | number) => {
    const identifier = resolvePlaylistIdentifier(id);
    try {
      const raw = await request<RawPlaylist>(`${YTM}/playlists/${encodeURIComponent(identifier)}`);
      return ok(mapRawPlaylist(raw));
    } catch {
      return ok(null as Playlist | null);
    }
  },

  getLanguages: async () => ok(LANGUAGES),

  getLanguageSongs: async (code: string) => ok(await ytSongs(`/language/${encodeURIComponent(code)}/songs`, code)),

  getLanguageArtists: async (code: string) => {
    const langName = LANGUAGES.find((l) => l.iso_code === code)?.name || code;
    try {
      const rows = await request<RawArtist[]>(`${YTM}/artists/search?q=${encodeURIComponent(`${langName} singers`)}`);
      if (rows.length > 0) return ok(rows.map(mapRawArtist));
    } catch {
      // fall through
    }
    return ok(artistsFromSongs(await ytSongs(`/language/${encodeURIComponent(code)}/songs`, code)));
  },

  getLanguageAlbums: async (code?: string) => musicApi.getAlbums({ language: code }),

  getGenres: async () => ok(GENRES),

  getGenreSongs: async (slug: string) => ok(await ytSongs(`/search?q=${encodeURIComponent(`${slug} music`)}&page=4`)),

  getSuggestions: async (q: string) => {
    try {
      return await request<string[]>(`${YTM}/suggestions?q=${encodeURIComponent(q)}`);
    } catch {
      return [] as string[];
    }
  },

  getLyrics: async (videoId: string): Promise<{ plainText: string | null; lines: LyricLine[]; upNext: Track[] }> => {
    try {
      const res = await request<{ lyricsText: string | null; syncedLines: LyricLine[]; upNext: RawSong[] }>(
        `${YTM}/lyrics/${encodeURIComponent(videoId)}`
      );
      return {
        plainText: res.lyricsText,
        lines: res.syncedLines || [],
        upNext: (res.upNext || []).map((t) => mapSong(t)),
      };
    } catch {
      return { plainText: null, lines: [], upNext: [] };
    }
  },

  resolvePlayableFallback: async (track: Track, failedVideoIds: string[] = []) => {
    try {
      const res = await request<{ youtubeFallback: RawSong | null; directAudio: RawSong | null; candidates: RawSong[] }>(
        `${SOURCES}/resolve-audio?title=${encodeURIComponent(track.title)}&artist=${encodeURIComponent(
          track.primary_artist?.name || ""
        )}&language=${encodeURIComponent(track.language?.iso_code || defaultLangCode())}&exclude_video_id=${encodeURIComponent(
          failedVideoIds.join(",")
        )}`
      );
      return {
        youtubeFallback: res.youtubeFallback ? mapSong(res.youtubeFallback) : null,
        directAudio: res.directAudio ? mapSong(res.directAudio) : null,
        candidates: (res.candidates || []).map((c) => mapSong(c)),
      };
    } catch {
      return { youtubeFallback: null, directAudio: null, candidates: [] as Track[] };
    }
  },

  search: async (q: string, language?: string) => {
    const res = await request<{
      youtubeSongs: RawSong[];
      audiusTracks: RawSong[];
      itunesTracks: RawSong[];
      albums: RawAlbum[];
      artists: RawArtist[];
      playlists: RawPlaylist[];
    }>(
      `${SOURCES}/search?q=${encodeURIComponent(q)}${language ? `&language=${encodeURIComponent(language)}` : ""}`
    );

    const ytSongsMapped = (res.youtubeSongs || []).map((s) => mapSong(s, language));
    const audiusMapped = (res.audiusTracks || []).map((s) => mapSong(s, language));
    const itunesMapped = (res.itunesTracks || []).map((s) => mapSong(s, language));

    // Prioritize full YouTube Music tracks alongside full Audius tracks and Apple Preview tracks
    const combinedSongs: Track[] = [];
    const seenIds = new Set<number>();
    for (const row of [...ytSongsMapped, ...audiusMapped, ...itunesMapped]) {
      if (!seenIds.has(row.id)) {
        seenIds.add(row.id);
        combinedSongs.push(row);
      }
    }

    return ok({
      songs: combinedSongs,
      artists: (res.artists || []).map(mapRawArtist),
      albums: (res.albums || []).filter((a) => a.browseId).map(mapAlbum),
      playlists: (res.playlists || []).filter((p) => p.browseId).map(mapRawPlaylist),
    });
  },

  importFromLink: async (url: string) => {
    const res = await request<{
      platform: string;
      kind: string;
      title: string;
      description?: string;
      thumb?: string | null;
      tracks: RawSong[];
      totalRequested: number;
      matchedCount: number;
    }>(`${SOURCES}/import-link?url=${encodeURIComponent(url.trim())}`);
    return {
      platform: res.platform,
      kind: res.kind,
      title: res.title,
      description: res.description || "",
      thumb: res.thumb || null,
      tracks: (res.tracks || []).map((t) => mapSong(t)),
      totalRequested: res.totalRequested ?? (res.tracks?.length || 0),
      matchedCount: res.matchedCount ?? (res.tracks?.length || 0),
    };
  },

  authorizePlay: async (track: Track): Promise<{ data: PlaybackAuth }> => ({
    data: {
      session_id: `${track.audiusId || track.youtubeVideoId || track.id}`,
      stream_url:
        track.streamUrl ||
        track.fallbackStreamUrl ||
        (track.youtubeVideoId ? `https://www.youtube.com/watch?v=${encodeURIComponent(track.youtubeVideoId)}` : ""),
      expires_at: new Date(Date.now() + 3600000).toISOString(),
      format: track.streamUrl ? "audio/mpeg" : "youtube-embed",
      quality: track.source || "YouTube Music",
    },
  }),
};
