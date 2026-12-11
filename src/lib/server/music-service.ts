import { RawSong } from "@/lib/api";

export interface RawAlbum {
  browseId: string;
  title: string;
  artist?: string;
  artistId?: string | null;
  thumb?: string | null;
  year?: string | null;
  description?: string | null;
  tracks?: RawSong[];
}

export interface RawArtist {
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
}

export interface RawPlaylist {
  browseId: string;
  title: string;
  description?: string | null;
  author?: string | null;
  thumb?: string | null;
  tracks?: RawSong[];
}

// In-memory cache with TTL
const cache = new Map<string, { expiresAt: number; data: unknown }>();

function getCached<T>(key: string): T | null {
  const entry = cache.get(key);
  if (!entry) return null;
  if (Date.now() > entry.expiresAt) {
    cache.delete(key);
    return null;
  }
  return entry.data as T;
}

function setCached<T>(key: string, data: T, ttlSeconds = 300): T {
  cache.set(key, { expiresAt: Date.now() + ttlSeconds * 1000, data });
  // Prevent unbounded cache growth
  if (cache.size > 2000) {
    const oldestKey = cache.keys().next().value;
    if (oldestKey) cache.delete(oldestKey);
  }
  return data;
}

export const LANGUAGE_NAMES: Record<string, string> = {
  en: "English",
  te: "Telugu",
  hi: "Hindi",
  ta: "Tamil",
  kn: "Kannada",
  ml: "Malayalam",
  pa: "Punjabi",
  bn: "Bengali",
  mr: "Marathi",
  ur: "Urdu",
  ar: "Arabic",
  ko: "Korean",
  ja: "Japanese",
  es: "Spanish",
  fr: "French",
};

export const LANGUAGE_ITUNES_STORE: Record<string, string> = {
  te: "in",
  hi: "in",
  ta: "in",
  kn: "in",
  ml: "in",
  pa: "in",
  bn: "in",
  mr: "in",
  ur: "in",
  ko: "kr",
  ja: "jp",
  es: "es",
  fr: "fr",
  ar: "ae",
  en: "us",
};

export const LANGUAGE_QUERIES: Record<string, string[]> = {
  en: ["English pop hits", "English rock songs", "English R&B hits", "English hip hop hits"],
  hi: ["Hindi film songs", "Hindi pop songs", "Hindi indie songs", "Hindi classics"],
  te: ["Telugu film songs", "Telugu pop songs", "Telugu indie songs", "Telugu classics"],
  ta: ["Tamil film songs", "Tamil pop songs", "Tamil indie songs", "Tamil classics"],
  kn: ["Kannada film songs", "Kannada pop songs", "Kannada indie songs", "Kannada classics"],
  ml: ["Malayalam film songs", "Malayalam pop songs", "Malayalam indie songs", "Malayalam classics"],
  pa: ["Punjabi songs", "Punjabi pop hits", "Punjabi folk songs", "Punjabi classics"],
  bn: ["Bengali film songs", "Bengali pop songs", "Bengali indie songs", "Bengali classics"],
  mr: ["Marathi film songs", "Marathi pop songs", "Marathi indie songs", "Marathi classics"],
  ur: ["Urdu songs", "Urdu ghazals", "Urdu pop songs", "Urdu classics"],
  ar: ["Arabic pop songs", "Arabic classics", "Arabic indie songs", "Arabic hits"],
  ko: ["Korean pop songs", "Korean indie songs", "Korean R&B songs", "Korean classics"],
  ja: ["Japanese pop songs", "Japanese rock songs", "Japanese indie songs", "Japanese classics"],
  es: ["Spanish pop songs", "Spanish rock songs", "Spanish indie songs", "Spanish hits"],
  fr: ["French pop songs", "French rock songs", "French indie songs", "French hits"],
};

export const RADIO_MIRRORS = [
  "https://de1.api.radio-browser.info",
  "https://fi1.api.radio-browser.info",
  "https://at1.api.radio-browser.info",
  "https://de2.api.radio-browser.info",
  "https://fr1.api.radio-browser.info",
];

function upgradeThumb(url?: string | null): string | null {
  if (!url) return null;
  if (url.includes("googleusercontent.com") || url.includes("ggpht.com")) {
    return url.replace(/=w\d+-h\d+(-[^&\s]+)?$/, "=w544-h544-l90-rj");
  }
  return url;
}

function parseDuration(text?: string | number | null): number {
  if (typeof text === "number") return Math.round(text);
  if (!text) return 0;
  if (typeof text === "string" && text.includes(":")) {
    const parts = text.split(":").map((p) => parseInt(p, 10));
    if (parts.length === 2 && !isNaN(parts[0]) && !isNaN(parts[1])) {
      return parts[0] * 60 + parts[1];
    }
    if (parts.length === 3 && !isNaN(parts[0]) && !isNaN(parts[1]) && !isNaN(parts[2])) {
      return parts[0] * 3600 + parts[1] * 60 + parts[2];
    }
  }
  return 0;
}

function cleanTitleKey(str: string): string {
  return str.toLowerCase().replace(/[^a-z0-9]/g, "");
}

// ---------------------------------------------------------------------------
// YouTube Search via InnerTube (Node.js native)
// ---------------------------------------------------------------------------

interface InnerTubeText {
  simpleText?: string;
  runs?: { text?: string }[];
}

function extractText(obj?: InnerTubeText | string | null): string {
  if (!obj) return "";
  if (typeof obj === "string") return obj;
  if (obj.simpleText) return obj.simpleText;
  if (Array.isArray(obj.runs)) return obj.runs.map((r) => r.text || "").join("");
  return "";
}

export async function searchYouTubeVideos(
  query: string,
  limit = 25,
  language?: string,
  source = "YouTube Music"
): Promise<RawSong[]> {
  const cacheKey = `yt-search:${query}:${limit}:${language || ""}:${source}`;
  const cached = getCached<RawSong[]>(cacheKey);
  if (cached) return cached;

  try {
    const res = await fetch("https://www.youtube.com/youtubei/v1/search?prettyPrint=false", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "User-Agent":
          "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36",
      },
      body: JSON.stringify({
        context: {
          client: {
            clientName: "WEB",
            clientVersion: "2.20240101.01.00",
            hl: "en",
            gl: "US",
          },
        },
        query,
      }),
      cache: "no-store",
      signal: AbortSignal.timeout(8000),
    });

    if (!res.ok) return [];
    const json = (await res.json()) as Record<string, unknown>;
    const songs: RawSong[] = [];
    const seen = new Set<string>();

    function walk(node: unknown) {
      if (!node || typeof node !== "object" || songs.length >= limit) return;
      const record = node as Record<string, any>;

      if (record.videoRenderer) {
        const v = record.videoRenderer;
        const videoId = v.videoId;
        if (videoId && !seen.has(videoId)) {
          seen.add(videoId);
          const title = extractText(v.title) || "Unknown title";
          const artist =
            extractText(v.ownerText) || extractText(v.longBylineText) || "YouTube Music";
          const channelId =
            v.ownerText?.runs?.[0]?.navigationEndpoint?.browseEndpoint?.browseId || null;
          const dur = parseDuration(v.lengthText?.simpleText);
          const thumbs = v.thumbnail?.thumbnails || [];
          const thumb = thumbs.length
            ? thumbs[thumbs.length - 1].url
            : `https://i.ytimg.com/vi/${videoId}/hqdefault.jpg`;

          songs.push({
            videoId,
            title,
            artist,
            artistId: channelId,
            album: source,
            duration: dur,
            thumb: upgradeThumb(thumb),
            source,
            language: language ? language.toLowerCase() : undefined,
          });
        }
        return;
      }

      if (record.lockupViewModel && record.lockupViewModel.contentType === "LOCKUP_CONTENT_TYPE_VIDEO") {
        const l = record.lockupViewModel;
        const videoId =
          l.contentId ||
          l.rendererContext?.commandContext?.onTap?.innertubeCommand?.watchEndpoint?.videoId;
        if (videoId && !seen.has(videoId)) {
          seen.add(videoId);
          const title = l.metadata?.lockupMetadataViewModel?.title?.content || "Unknown title";
          const rows =
            l.metadata?.lockupMetadataViewModel?.metadata?.contentMetadataViewModel?.metadataRows ||
            [];
          const artist = rows[0]?.parts?.[0]?.text?.content || "YouTube Music";
          const thumbs = l.contentImage?.thumbnailViewModel?.image?.sources || [];
          const thumb = thumbs.length
            ? thumbs[thumbs.length - 1].url
            : `https://i.ytimg.com/vi/${videoId}/hqdefault.jpg`;
          const badgeText =
            l.contentImage?.thumbnailViewModel?.overlays?.[0]?.thumbnailBottomOverlayViewModel
              ?.badges?.[0]?.thumbnailBadgeViewModel?.text;
          const dur = parseDuration(badgeText);

          songs.push({
            videoId,
            title,
            artist,
            album: source,
            duration: dur,
            thumb: upgradeThumb(thumb),
            source,
            language: language ? language.toLowerCase() : undefined,
          });
        }
        return;
      }

      for (const k of Object.keys(record)) {
        if (Array.isArray(record[k])) {
          for (const item of record[k]) walk(item);
        } else if (typeof record[k] === "object") {
          walk(record[k]);
        }
      }
    }

    walk(json);
    return setCached(cacheKey, songs, 300);
  } catch {
    return [];
  }
}

// ---------------------------------------------------------------------------
// iTunes Public API (Metadata & 30s Audio Previews)
// ---------------------------------------------------------------------------

export async function fetchItunesTracks(
  query: string,
  country = "in",
  limit = 15
): Promise<RawSong[]> {
  const cacheKey = `itunes-tracks:${query}:${country}:${limit}`;
  const cached = getCached<RawSong[]>(cacheKey);
  if (cached) return cached;

  try {
    const url = `https://itunes.apple.com/search?term=${encodeURIComponent(
      query
    )}&media=music&entity=song&country=${encodeURIComponent(country)}&limit=${limit}`;
    const res = await fetch(url, {
      headers: { "User-Agent": "MusicVerse/2.0" },
      signal: AbortSignal.timeout(6000),
      cache: "no-store",
    });
    if (!res.ok) return [];
    const payload = (await res.json()) as { results?: any[] };
    const rows: RawSong[] = [];

    for (const item of payload.results || []) {
      const preview = item.previewUrl;
      if (!preview) continue;
      const art = String(item.artworkUrl100 || "").replace("100x100bb", "600x600bb");
      rows.push({
        id: `itunes-${item.trackId}`,
        title: item.trackName || "Unknown title",
        artist: item.artistName || "Unknown artist",
        artistId: item.artistId ? `itunes-${item.artistId}` : null,
        album: item.collectionName || null,
        albumId: item.collectionId ? `itunes-${item.collectionId}` : null,
        duration: Math.round((item.trackTimeMillis || 30000) / 1000),
        thumb: art || null,
        streamUrl: preview,
        source: "Apple 30s Preview",
      });
    }

    return setCached(cacheKey, rows, 300);
  } catch {
    return [];
  }
}

// ---------------------------------------------------------------------------
// Audius Public API (Full Streams)
// ---------------------------------------------------------------------------

export async function fetchAudiusTracks(query: string, limit = 12): Promise<RawSong[]> {
  const cacheKey = `audius-tracks:${query}:${limit}`;
  const cached = getCached<RawSong[]>(cacheKey);
  if (cached) return cached;

  try {
    const url = `https://api.audius.co/v1/tracks/search?query=${encodeURIComponent(
      query
    )}&app_name=MusicVerse&limit=${limit}`;
    const res = await fetch(url, {
      headers: { Accept: "application/json" },
      signal: AbortSignal.timeout(6000),
      cache: "no-store",
    });
    if (!res.ok) return [];
    const payload = (await res.json()) as { data?: any[] };
    const rows: RawSong[] = [];

    for (const item of payload.data || []) {
      const tid = item.id;
      if (!tid || item.is_streamable === false) continue;
      const art = item.artwork || {};
      const user = item.user || {};
      const thumb = art["480x480"] || art["150x150"] || art["1000x1000"] || null;

      rows.push({
        id: `audius-${tid}`,
        audiusId: String(tid),
        title: item.title || "Unknown title",
        artist: user.name || "Independent Artist",
        artistId: user.id ? `audius-${user.id}` : null,
        album: item.genre || "Audius",
        duration: Math.round(item.duration || 0),
        thumb,
        streamUrl: `https://api.audius.co/v1/tracks/${encodeURIComponent(
          String(tid)
        )}/stream?app_name=MusicVerse`,
        source: "Audius",
      });
    }

    return setCached(cacheKey, rows, 300);
  } catch {
    return [];
  }
}

export async function fetchAudiusTrending(limit = 20): Promise<RawSong[]> {
  const cacheKey = `audius-trending:${limit}`;
  const cached = getCached<RawSong[]>(cacheKey);
  if (cached) return cached;

  try {
    const res = await fetch(
      `https://api.audius.co/v1/tracks/trending?app_name=MusicVerse&limit=${limit}`,
      {
        headers: { Accept: "application/json" },
        signal: AbortSignal.timeout(6000),
        cache: "no-store",
      }
    );
    if (!res.ok) return [];
    const payload = (await res.json()) as { data?: any[] };
    const rows: RawSong[] = [];

    for (const item of payload.data || []) {
      const tid = item.id;
      if (!tid) continue;
      const art = item.artwork || {};
      const user = item.user || {};
      rows.push({
        id: `audius-${tid}`,
        audiusId: String(tid),
        title: item.title || "Audius Track",
        artist: user.name || "Audius Creator",
        album: item.genre || "Audius Trending",
        duration: Math.round(item.duration || 0),
        thumb: art["480x480"] || art["150x150"] || null,
        streamUrl: `https://api.audius.co/v1/tracks/${encodeURIComponent(
          String(tid)
        )}/stream?app_name=MusicVerse`,
        source: "Audius",
      });
    }

    return setCached(cacheKey, rows, 300);
  } catch {
    return [];
  }
}

// ---------------------------------------------------------------------------
// Internet Archive (Free Open Audio)
// ---------------------------------------------------------------------------

export async function fetchArchiveTracks(query: string, limit = 6): Promise<RawSong[]> {
  const qClean = query.replace(/[^a-zA-Z0-9\s]/g, " ").trim();
  if (!qClean) return [];
  const cacheKey = `archive:${qClean}:${limit}`;
  const cached = getCached<RawSong[]>(cacheKey);
  if (cached) return cached;

  try {
    const url = `https://archive.org/advancedsearch.php?q=(${encodeURIComponent(
      qClean
    )})%20AND%20mediatype:audio&fl=identifier,title,creator&rows=${limit}&output=json`;
    const res = await fetch(url, { signal: AbortSignal.timeout(5000), cache: "no-store" });
    if (!res.ok) return [];
    const payload = (await res.json()) as { response?: { docs?: any[] } };
    const docs = payload.response?.docs || [];
    const rows: RawSong[] = [];

    for (const doc of docs.slice(0, limit)) {
      const ident = doc.identifier;
      if (!ident) continue;
      try {
        const metaRes = await fetch(
          `https://archive.org/metadata/${encodeURIComponent(ident)}/files`,
          { signal: AbortSignal.timeout(4000), cache: "no-store" }
        );
        if (!metaRes.ok) continue;
        const meta = (await metaRes.json()) as { result?: any[] };
        const files = meta.result || [];
        const mp3 = files.find((f: any) =>
          String(f.name || "")
            .toLowerCase()
            .endsWith(".mp3")
        );
        if (!mp3) continue;

        rows.push({
          id: `archive-${ident}`,
          title: doc.title || ident,
          artist: doc.creator || "Internet Archive",
          album: "Internet Archive Audio",
          duration: Math.round(parseFloat(mp3.length || "180")),
          thumb: `https://archive.org/services/img/${encodeURIComponent(ident)}`,
          streamUrl: `https://archive.org/download/${encodeURIComponent(ident)}/${encodeURIComponent(
            String(mp3.name)
          )}`,
          source: "Internet Archive",
        });
      } catch {
        continue;
      }
    }

    return setCached(cacheKey, rows, 600);
  } catch {
    return [];
  }
}

// ---------------------------------------------------------------------------
// Radio Browser Public API
// ---------------------------------------------------------------------------

export async function fetchRadioStations(tag = "", limit = 24): Promise<RawSong[]> {
  const cacheKey = `radio:${tag.toLowerCase()}:${limit}`;
  const cached = getCached<RawSong[]>(cacheKey);
  if (cached) return cached;

  const path = tag.trim()
    ? `/json/stations/bytag/${encodeURIComponent(
        tag.toLowerCase()
      )}?limit=${limit}&order=clickcount&reverse=true&hidebroken=true`
    : `/json/stations/topclick/${limit}`;

  for (const mirror of RADIO_MIRRORS) {
    try {
      const res = await fetch(`${mirror}${path}`, {
        headers: { "User-Agent": "MusicVerse/2.0" },
        signal: AbortSignal.timeout(5000),
        cache: "no-store",
      });
      if (!res.ok) continue;
      const data = (await res.json()) as any[];
      if (!Array.isArray(data)) continue;

      const stations: RawSong[] = [];
      for (const st of data) {
        const stream = st.url_resolved || st.url;
        if (!stream || String(stream).toLowerCase().endsWith(".pls") || String(stream).toLowerCase().endsWith(".m3u")) {
          continue;
        }
        stations.push({
          id: `radio-${st.stationuuid || stations.length}`,
          title: (st.name || "Live Radio").trim(),
          artist: st.country || st.language || "Live Broadcast",
          album: st.tags || "Internet Radio",
          duration: 0,
          thumb: st.favicon || null,
          streamUrl: stream,
          source: "Radio Browser",
        });
      }

      if (stations.length > 0) {
        return setCached(cacheKey, stations, 600);
      }
    } catch {
      continue;
    }
  }

  return [];
}

// ---------------------------------------------------------------------------
// Language Songs & Fallback Attachment
// ---------------------------------------------------------------------------

export async function getLanguageSongs(code: string): Promise<RawSong[]> {
  const normCode = code.toLowerCase();
  const cacheKey = `lang-songs:${normCode}`;
  const cached = getCached<RawSong[]>(cacheKey);
  if (cached) return cached;

  const queries = LANGUAGE_QUERIES[normCode] || [`${LANGUAGE_NAMES[normCode] || normCode} songs`];
  const country = LANGUAGE_ITUNES_STORE[normCode] || "in";

  const [ytResults, itunesTracks] = await Promise.all([
    Promise.all(queries.map((q) => searchYouTubeVideos(q, 15, normCode))),
    fetchItunesTracks(queries[0], country, 25),
  ]);

  const seen = new Map<string, RawSong>();
  for (const batch of ytResults) {
    for (const song of batch) {
      if (song.videoId && !seen.has(song.videoId)) {
        seen.set(song.videoId, song);
      }
    }
  }

  // Cross-reference with iTunes preview streams as direct fallbacks
  const audioMap = new Map<string, { streamUrl: string; source: string }>();
  for (const it of itunesTracks) {
    if (it.streamUrl && it.title) {
      audioMap.set(cleanTitleKey(it.title), { streamUrl: it.streamUrl, source: it.source || "Apple Preview" });
    }
  }

  for (const song of seen.values()) {
    const k = cleanTitleKey(song.title);
    const matched = audioMap.get(k);
    if (matched) {
      song.fallbackStreamUrl = matched.streamUrl;
      song.fallbackSource = matched.source;
    }
  }

  const result = Array.from(seen.values());
  return setCached(cacheKey, result, 300);
}

// ---------------------------------------------------------------------------
// Charts
// ---------------------------------------------------------------------------

export async function getCharts(country = "IN"): Promise<RawSong[]> {
  const cacheKey = `charts:${country.toUpperCase()}`;
  const cached = getCached<RawSong[]>(cacheKey);
  if (cached) return cached;

  const queries = [
    `Top 50 songs hits 2025 2026 ${country}`,
    `Billboard Hot 100 songs`,
    `Viral top music chart`,
  ];

  const results = await Promise.all(queries.map((q) => searchYouTubeVideos(q, 15)));
  const seen = new Map<string, RawSong>();
  for (const batch of results) {
    for (const song of batch) {
      if (song.videoId && !seen.has(song.videoId)) {
        seen.set(song.videoId, { ...song, source: "YouTube Music Charts" });
      }
    }
  }

  const list = Array.from(seen.values());
  return setCached(cacheKey, list, 300);
}

// ---------------------------------------------------------------------------
// Albums Search & Detail
// ---------------------------------------------------------------------------

export async function searchAlbums(query: string, limit = 20): Promise<RawAlbum[]> {
  const cacheKey = `album-search:${query}:${limit}`;
  const cached = getCached<RawAlbum[]>(cacheKey);
  if (cached) return cached;

  try {
    const itunesUrl = `https://itunes.apple.com/search?term=${encodeURIComponent(
      query
    )}&media=music&entity=album&limit=${limit}`;
    const res = await fetch(itunesUrl, {
      headers: { "User-Agent": "MusicVerse/2.0" },
      signal: AbortSignal.timeout(6000),
      cache: "no-store",
    });

    if (res.ok) {
      const json = (await res.json()) as { results?: any[] };
      const albums: RawAlbum[] = (json.results || []).map((a) => ({
        browseId: String(a.collectionId),
        title: a.collectionName || "Unknown album",
        artist: a.artistName || "Unknown artist",
        artistId: a.artistId ? String(a.artistId) : null,
        year: a.releaseDate ? a.releaseDate.slice(0, 4) : null,
        thumb: (a.artworkUrl100 || "").replace("100x100bb", "600x600bb") || null,
        description: a.primaryGenreName ? `${a.primaryGenreName} · ${a.trackCount || 0} tracks` : undefined,
      }));

      if (albums.length > 0) {
        return setCached(cacheKey, albums, 300);
      }
    }
  } catch {
    // fallback to youtube search
  }

  // Fallback: search YouTube for album playlist
  const ytSongs = await searchYouTubeVideos(`${query} full album`, limit);
  const albums: RawAlbum[] = ytSongs.map((s, idx) => ({
    browseId: s.videoId || `album-${idx}`,
    title: s.title,
    artist: s.artist,
    artistId: s.artistId,
    thumb: s.thumb,
    year: "2025",
    description: "YouTube Music Album",
  }));

  return setCached(cacheKey, albums, 300);
}

export async function getAlbumDetails(browseId: string): Promise<RawAlbum | null> {
  const cacheKey = `album-details:${browseId}`;
  const cached = getCached<RawAlbum>(cacheKey);
  if (cached) return cached;

  // 1. Try iTunes collection lookup if numeric
  if (/^\d+$/.test(browseId)) {
    try {
      const res = await fetch(
        `https://itunes.apple.com/lookup?id=${browseId}&entity=song`,
        { signal: AbortSignal.timeout(6000), cache: "no-store" }
      );
      if (res.ok) {
        const json = (await res.json()) as { results?: any[] };
        const items = json.results || [];
        const albumItem = items.find((i) => i.wrapperType === "collection");
        const songItems = items.filter((i) => i.wrapperType === "track");

        if (albumItem) {
          const thumb = String(albumItem.artworkUrl100 || "").replace("100x100bb", "600x600bb");
          const tracks: RawSong[] = songItems.map((s) => ({
            id: `itunes-${s.trackId}`,
            title: s.trackName || "Unknown title",
            artist: s.artistName || albumItem.artistName,
            album: albumItem.collectionName,
            albumId: browseId,
            duration: Math.round((s.trackTimeMillis || 30000) / 1000),
            thumb: String(s.artworkUrl100 || thumb).replace("100x100bb", "600x600bb"),
            streamUrl: s.previewUrl,
            source: "Apple 30s Preview",
          }));

          const album: RawAlbum = {
            browseId,
            title: albumItem.collectionName || "Album",
            artist: albumItem.artistName || "Artist",
            artistId: albumItem.artistId ? String(albumItem.artistId) : null,
            year: albumItem.releaseDate ? albumItem.releaseDate.slice(0, 4) : null,
            thumb,
            description: `${albumItem.primaryGenreName || "Music"} · ${tracks.length} tracks`,
            tracks,
          };
          return setCached(cacheKey, album, 600);
        }
      }
    } catch {
      // ignore
    }
  }

  // 2. Try YouTube playlist details
  const pl = await getPlaylistDetails(browseId);
  if (pl) {
    const album: RawAlbum = {
      browseId,
      title: pl.title,
      artist: pl.author || "Various Artists",
      thumb: pl.thumb,
      description: pl.description || undefined,
      tracks: pl.tracks,
    };
    return setCached(cacheKey, album, 600);
  }

  return null;
}

// ---------------------------------------------------------------------------
// Artists Search & Detail
// ---------------------------------------------------------------------------

export async function searchArtists(query: string, limit = 20): Promise<RawArtist[]> {
  const cacheKey = `artist-search:${query}:${limit}`;
  const cached = getCached<RawArtist[]>(cacheKey);
  if (cached) return cached;

  try {
    const res = await fetch(
      `https://itunes.apple.com/search?term=${encodeURIComponent(
        query
      )}&media=music&entity=musicArtist&limit=${limit}`,
      { headers: { "User-Agent": "MusicVerse/2.0" }, signal: AbortSignal.timeout(6000), cache: "no-store" }
    );
    if (res.ok) {
      const json = (await res.json()) as { results?: any[] };
      const artists: RawArtist[] = await Promise.all(
        (json.results || []).map(async (a) => {
          // Find an image from their top song
          let thumb: string | null = null;
          try {
            const songRes = await fetch(
              `https://itunes.apple.com/lookup?id=${a.artistId}&entity=song&limit=1`,
              { signal: AbortSignal.timeout(3000), cache: "no-store" }
            );
            if (songRes.ok) {
              const songJson = (await songRes.json()) as { results?: any[] };
              const track = songJson.results?.find((r) => r.wrapperType === "track");
              if (track?.artworkUrl100) {
                thumb = String(track.artworkUrl100).replace("100x100bb", "600x600bb");
              }
            }
          } catch {
            // ignore
          }
          return {
            browseId: String(a.artistId),
            name: a.artistName || "Unknown Artist",
            thumb,
            avatar: thumb,
            subscribers: `${a.primaryGenreName || "Music"} Artist`,
          };
        })
      );

      if (artists.length > 0) {
        return setCached(cacheKey, artists, 600);
      }
    }
  } catch {
    // ignore
  }

  // Fallback: derive from YouTube song search
  const ytSongs = await searchYouTubeVideos(`${query} official songs`, limit);
  const seenArtists = new Map<string, RawArtist>();
  for (const s of ytSongs) {
    if (s.artist && !seenArtists.has(s.artist)) {
      seenArtists.set(s.artist, {
        browseId: s.artistId || cleanTitleKey(s.artist),
        name: s.artist,
        thumb: s.thumb,
        avatar: s.thumb,
        subscribers: "Popular Artist",
      });
    }
  }

  const list = Array.from(seenArtists.values()).slice(0, limit);
  return setCached(cacheKey, list, 300);
}

export async function getArtistDetails(identifier: string): Promise<RawArtist | null> {
  const cacheKey = `artist-details:${identifier}`;
  const cached = getCached<RawArtist>(cacheKey);
  if (cached) return cached;

  let artistName = identifier;

  // 1. If numeric iTunes artist ID, lookup details
  if (/^\d+$/.test(identifier)) {
    try {
      const [artistRes, songsRes, albumsRes] = await Promise.all([
        fetch(`https://itunes.apple.com/lookup?id=${identifier}`, {
          signal: AbortSignal.timeout(5000),
          cache: "no-store",
        }).then((r) => r.json()),
        fetch(`https://itunes.apple.com/lookup?id=${identifier}&entity=song&limit=25`, {
          signal: AbortSignal.timeout(5000),
          cache: "no-store",
        }).then((r) => r.json()),
        fetch(`https://itunes.apple.com/lookup?id=${identifier}&entity=album&limit=15`, {
          signal: AbortSignal.timeout(5000),
          cache: "no-store",
        }).then((r) => r.json()),
      ]);

      const artistItem = (artistRes.results || [])[0];
      if (artistItem) {
        artistName = artistItem.artistName || identifier;
        const tracks: RawSong[] = (songsRes.results || [])
          .filter((r: any) => r.wrapperType === "track")
          .map((s: any) => ({
            id: `itunes-${s.trackId}`,
            title: s.trackName,
            artist: s.artistName,
            album: s.collectionName,
            albumId: String(s.collectionId),
            duration: Math.round((s.trackTimeMillis || 30000) / 1000),
            thumb: String(s.artworkUrl100 || "").replace("100x100bb", "600x600bb"),
            streamUrl: s.previewUrl,
            source: "Apple 30s Preview",
          }));

        const albums: RawAlbum[] = (albumsRes.results || [])
          .filter((r: any) => r.wrapperType === "collection")
          .map((a: any) => ({
            browseId: String(a.collectionId),
            title: a.collectionName,
            artist: a.artistName,
            artistId: String(a.artistId),
            thumb: String(a.artworkUrl100 || "").replace("100x100bb", "600x600bb"),
            year: a.releaseDate ? a.releaseDate.slice(0, 4) : null,
          }));

        const thumb = tracks[0]?.thumb || albums[0]?.thumb || null;
        const artist: RawArtist = {
          browseId: identifier,
          name: artistName,
          description: `${artistItem.primaryGenreName || "Music"} Artist`,
          subscribers: "Verified Artist",
          avatar: thumb,
          banner: thumb,
          thumb,
          songs: tracks,
          albums,
        };
        return setCached(cacheKey, artist, 600);
      }
    } catch {
      // ignore
    }
  }

  // 2. Fallback: Search YouTube songs and albums for this artist name
  const [ytSongs, ytAlbums] = await Promise.all([
    searchYouTubeVideos(`${artistName} songs hits`, 25),
    searchAlbums(artistName, 10),
  ]);

  const thumb = ytSongs[0]?.thumb || null;
  const artist: RawArtist = {
    browseId: identifier,
    name: artistName,
    description: "Featured Artist",
    subscribers: "Popular Creator",
    avatar: thumb,
    banner: thumb,
    thumb,
    songs: ytSongs,
    albums: ytAlbums,
  };

  return setCached(cacheKey, artist, 300);
}

// ---------------------------------------------------------------------------
// Playlists Search & Details
// ---------------------------------------------------------------------------

const CURATED_PLAYLISTS: RawPlaylist[] = [
  {
    browseId: "curated-top-hits",
    title: "Today's Top Hits",
    description: "The hottest tracks right now across all genres.",
    author: "MusicVerse Editorial",
    thumb: "https://images.unsplash.com/photo-1511671782779-c97d3d27a1d4?w=600&auto=format&fit=crop&q=80",
  },
  {
    browseId: "curated-chill-vibes",
    title: "Chill & Focus Beats",
    description: "Mellow grooves and ambient soundscapes for deep concentration.",
    author: "MusicVerse Editorial",
    thumb: "https://images.unsplash.com/photo-1518609878373-06d740f60d8b?w=600&auto=format&fit=crop&q=80",
  },
  {
    browseId: "curated-pop-rising",
    title: "Pop Rising",
    description: "Tomorrow's biggest pop anthems today.",
    author: "MusicVerse Editorial",
    thumb: "https://images.unsplash.com/photo-1470225620780-dba8ba36b745?w=600&auto=format&fit=crop&q=80",
  },
  {
    browseId: "curated-bollywood",
    title: "Bollywood Superhits",
    description: "The most iconic Hindi film and pop melodies.",
    author: "MusicVerse Editorial",
    thumb: "https://images.unsplash.com/photo-1514525253161-7a46d19cd819?w=600&auto=format&fit=crop&q=80",
  },
  {
    browseId: "curated-tollywood",
    title: "Tollywood Masala",
    description: "High-voltage Telugu chartbusters and melodies.",
    author: "MusicVerse Editorial",
    thumb: "https://images.unsplash.com/photo-1493225457124-a3eb161ffa5f?w=600&auto=format&fit=crop&q=80",
  },
  {
    browseId: "curated-acoustic",
    title: "Acoustic Afternoons",
    description: "Warm acoustics, dreamy guitars, and intimate vocals.",
    author: "MusicVerse Editorial",
    thumb: "https://images.unsplash.com/photo-1465847899084-d164df4dedc6?w=600&auto=format&fit=crop&q=80",
  },
];

export async function searchPlaylists(query = "", language = ""): Promise<RawPlaylist[]> {
  const cacheKey = `playlists:${query}:${language}`;
  const cached = getCached<RawPlaylist[]>(cacheKey);
  if (cached) return cached;

  if (!query.trim()) {
    return setCached(cacheKey, CURATED_PLAYLISTS, 600);
  }

  // Search YouTube for matching playlists
  const ytSongs = await searchYouTubeVideos(`${query} playlist`, 20, language);
  const derivedPlaylists: RawPlaylist[] = [
    ...CURATED_PLAYLISTS.filter((p) =>
      p.title.toLowerCase().includes(query.toLowerCase())
    ),
    {
      browseId: `pl-${cleanTitleKey(query)}`,
      title: `${query} Mix`,
      description: `Curated mix based on ${query}`,
      author: "MusicVerse Mix",
      thumb: ytSongs[0]?.thumb || null,
      tracks: ytSongs,
    },
  ];

  return setCached(cacheKey, derivedPlaylists, 300);
}

export async function getPlaylistDetails(playlistId: string): Promise<RawPlaylist | null> {
  const cleanId = decodeURIComponent(playlistId).replace(/^VL/, "");
  const cacheKey = `playlist-details:${cleanId}`;
  const cached = getCached<RawPlaylist>(cacheKey);
  if (cached) return cached;

  // 1. Check curated playlists
  const curated = CURATED_PLAYLISTS.find((p) => p.browseId === cleanId);
  if (curated) {
    let query = "Top global hits";
    if (cleanId === "curated-chill-vibes") query = "chill lofi focus beats";
    else if (cleanId === "curated-pop-rising") query = "pop rising new hits";
    else if (cleanId === "curated-bollywood") query = "Bollywood hit songs";
    else if (cleanId === "curated-tollywood") query = "Telugu hit songs";
    else if (cleanId === "curated-acoustic") query = "acoustic guitar songs";

    const tracks = await searchYouTubeVideos(query, 30);
    const full = { ...curated, tracks };
    return setCached(cacheKey, full, 600);
  }

  // 2. Fetch YouTube playlist via InnerTube browse
  try {
    const res = await fetch("https://www.youtube.com/youtubei/v1/browse?prettyPrint=false", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "User-Agent":
          "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36",
      },
      body: JSON.stringify({
        context: {
          client: {
            clientName: "WEB",
            clientVersion: "2.20240101.01.00",
            hl: "en",
            gl: "US",
          },
        },
        browseId: cleanId.startsWith("PL") || cleanId.startsWith("RD") ? `VL${cleanId}` : cleanId,
      }),
      cache: "no-store",
      signal: AbortSignal.timeout(8000),
    });

    if (res.ok) {
      const json = (await res.json()) as Record<string, any>;
      const tracks: RawSong[] = [];
      const seen = new Set<string>();

      function walk(node: unknown) {
        if (!node || typeof node !== "object" || tracks.length >= 60) return;
        const rec = node as Record<string, any>;

        if (rec.playlistVideoRenderer) {
          const v = rec.playlistVideoRenderer;
          if (v.videoId && !seen.has(v.videoId)) {
            seen.add(v.videoId);
            const title = extractText(v.title) || "Unknown title";
            const artist = extractText(v.shortBylineText) || "YouTube Music";
            const dur = parseDuration(v.lengthSeconds || v.lengthText?.simpleText);
            const thumbs = v.thumbnail?.thumbnails || [];
            const thumb = thumbs.length
              ? thumbs[thumbs.length - 1].url
              : `https://i.ytimg.com/vi/${v.videoId}/hqdefault.jpg`;

            tracks.push({
              videoId: v.videoId,
              title,
              artist,
              album: "YouTube Playlist",
              duration: dur,
              thumb: upgradeThumb(thumb),
              source: "YouTube Music",
            });
          }
          return;
        }

        if (rec.lockupViewModel && rec.lockupViewModel.contentType === "LOCKUP_CONTENT_TYPE_VIDEO") {
          const l = rec.lockupViewModel;
          const videoId =
            l.contentId ||
            l.rendererContext?.commandContext?.onTap?.innertubeCommand?.watchEndpoint?.videoId;
          if (videoId && !seen.has(videoId)) {
            seen.add(videoId);
            const title = l.metadata?.lockupMetadataViewModel?.title?.content || "Unknown title";
            const rows =
              l.metadata?.lockupMetadataViewModel?.metadata?.contentMetadataViewModel?.metadataRows ||
              [];
            const artist = rows[0]?.parts?.[0]?.text?.content || "YouTube Music";
            const thumbs = l.contentImage?.thumbnailViewModel?.image?.sources || [];
            const thumb = thumbs.length
              ? thumbs[thumbs.length - 1].url
              : `https://i.ytimg.com/vi/${videoId}/hqdefault.jpg`;
            const dur = parseDuration(
              l.contentImage?.thumbnailViewModel?.overlays?.[0]?.thumbnailBottomOverlayViewModel
                ?.badges?.[0]?.thumbnailBadgeViewModel?.text
            );

            tracks.push({
              videoId,
              title,
              artist,
              album: "YouTube Playlist",
              duration: dur,
              thumb: upgradeThumb(thumb),
              source: "YouTube Music",
            });
          }
          return;
        }

        for (const k of Object.keys(rec)) {
          if (Array.isArray(rec[k])) {
            for (const item of rec[k]) walk(item);
          } else if (typeof rec[k] === "object") {
            walk(rec[k]);
          }
        }
      }

      walk(json);
      const title =
        extractText(json.header?.playlistHeaderRenderer?.title) ||
        extractText(json.metadata?.playlistMetadataRenderer?.title) ||
        "YouTube Playlist";

      if (tracks.length > 0) {
        const pl: RawPlaylist = {
          browseId: cleanId,
          title,
          description: "Curated Playlist",
          author: "YouTube Music",
          thumb: tracks[0]?.thumb || null,
          tracks,
        };
        return setCached(cacheKey, pl, 600);
      }
    }
  } catch {
    // ignore
  }

  // 3. Fallback: generate mix tracks based on query
  const fallbackSongs = await searchYouTubeVideos(cleanId.replace(/-/g, " "), 25);
  return setCached(
    cacheKey,
    {
      browseId: cleanId,
      title: "Music Mix",
      description: "Auto-generated playlist",
      author: "MusicVerse",
      thumb: fallbackSongs[0]?.thumb || null,
      tracks: fallbackSongs,
    },
    300
  );
}

// ---------------------------------------------------------------------------
// Lyrics (via lrclib.net & open sources)
// ---------------------------------------------------------------------------

export interface LyricLine {
  time: number;
  text: string;
}

export async function getLyrics(videoId: string): Promise<{
  videoId: string;
  lyricsText: string | null;
  syncedLines: LyricLine[];
  upNext: RawSong[];
}> {
  const cacheKey = `lyrics:${videoId}`;
  const cached = getCached<{
    videoId: string;
    lyricsText: string | null;
    syncedLines: LyricLine[];
    upNext: RawSong[];
  }>(cacheKey);
  if (cached) return cached;

  let title = "";
  let artist = "";

  // 1. Resolve video title from oEmbed
  try {
    const oembedRes = await fetch(
      `https://www.youtube.com/oembed?url=https://www.youtube.com/watch?v=${videoId}&format=json`,
      { signal: AbortSignal.timeout(4000), cache: "no-store" }
    );
    if (oembedRes.ok) {
      const oembed = (await oembedRes.json()) as { title?: string; author_name?: string };
      title = (oembed.title || "").replace(/\s*[\(\[].*?[\)\]]/g, "").trim();
      artist = oembed.author_name || "";
      if (title.includes(" - ")) {
        const parts = title.split(" - ");
        artist = parts[0].trim();
        title = parts[1].trim();
      }
    }
  } catch {
    // ignore
  }

  let lyricsText: string | null = null;
  const syncedLines: LyricLine[] = [];

  // 2. Fetch lyrics from lrclib.net
  if (title) {
    try {
      const q = encodeURIComponent(`${title} ${artist}`.trim());
      const lrclibRes = await fetch(`https://lrclib.net/api/search?q=${q}`, {
        headers: { "User-Agent": "MusicVerse/2.0" },
        signal: AbortSignal.timeout(4000),
        cache: "no-store",
      });
      if (lrclibRes.ok) {
        const list = (await lrclibRes.json()) as any[];
        if (Array.isArray(list) && list.length > 0) {
          const item = list[0];
          lyricsText = item.plainLyrics || item.syncedLyrics || null;
          if (item.syncedLyrics) {
            const rawLines = item.syncedLyrics.split("\n");
            for (const line of rawLines) {
              const match = line.match(/^\[(\d+):(\d+(?:\.\d+)?)\]\s*(.*)$/);
              if (match) {
                const mins = parseInt(match[1], 10);
                const secs = parseFloat(match[2]);
                syncedLines.push({
                  time: Math.round(mins * 60 + secs),
                  text: match[3].trim(),
                });
              }
            }
          }
        }
      }
    } catch {
      // ignore
    }
  }

  // 3. UpNext recommendations
  const upNextQuery = artist ? `${artist} songs` : "Top trending songs";
  const upNextAll = await searchYouTubeVideos(upNextQuery, 12);
  const upNext = upNextAll.filter((s) => s.videoId !== videoId).slice(0, 8);

  const result = { videoId, lyricsText, syncedLines, upNext };
  return setCached(cacheKey, result, 900);
}

// ---------------------------------------------------------------------------
// Suggestions (Google / YouTube Autosuggest)
// ---------------------------------------------------------------------------

export async function getSuggestions(query: string): Promise<string[]> {
  const q = query.trim();
  if (!q) return [];
  const cacheKey = `suggest:${q.toLowerCase()}`;
  const cached = getCached<string[]>(cacheKey);
  if (cached) return cached;

  try {
    const url = `https://suggestqueries.google.com/complete/search?client=firefox&ds=yt&q=${encodeURIComponent(
      q
    )}`;
    const res = await fetch(url, { signal: AbortSignal.timeout(3000), cache: "no-store" });
    if (!res.ok) return [];
    const data = (await res.json()) as [string, string[]];
    const suggestions = Array.isArray(data[1]) ? data[1].slice(0, 10) : [];
    return setCached(cacheKey, suggestions, 600);
  } catch {
    return [];
  }
}

// ---------------------------------------------------------------------------
// Fallback Video
// ---------------------------------------------------------------------------

export async function getFallbackVideo(
  query: string,
  exclude = ""
): Promise<{ found: boolean; track: RawSong | null }> {
  const excludedSet = new Set(
    exclude
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean)
  );
  const candidates = await searchYouTubeVideos(`${query} audio`, 10);
  const available = candidates.find((c) => c.videoId && !excludedSet.has(c.videoId));

  if (available) {
    return { found: true, track: available };
  }
  return { found: false, track: null };
}

// ---------------------------------------------------------------------------
// Multi-source Search & Audio Resolution
// ---------------------------------------------------------------------------

export async function multiSourceSearch(
  query: string,
  language?: string
): Promise<{
  youtubeSongs: RawSong[];
  audiusTracks: RawSong[];
  itunesTracks: RawSong[];
  albums: RawAlbum[];
  artists: RawArtist[];
  playlists: RawPlaylist[];
  sourcesUsed: string[];
}> {
  const langCode = (language || "en").toLowerCase();
  const country = LANGUAGE_ITUNES_STORE[langCode] || "in";

  const [youtubeSongs, audiusTracks, itunesTracks, albums, artists, playlists] = await Promise.all([
    searchYouTubeVideos(query, 25, langCode),
    fetchAudiusTracks(query, 12),
    fetchItunesTracks(query, country, 15),
    searchAlbums(query, 10),
    searchArtists(query, 8),
    searchPlaylists(query, langCode),
  ]);

  // Match YouTube songs with direct HTML5 audio fallback streams
  const audioLookup = new Map<string, { streamUrl: string; source: string }>();
  for (const track of [...itunesTracks, ...audiusTracks]) {
    if (track.streamUrl && track.title) {
      const key = cleanTitleKey(track.title);
      if (!audioLookup.has(key)) {
        audioLookup.set(key, { streamUrl: track.streamUrl, source: track.source || "Open Audio" });
      }
    }
  }

  for (const yt of youtubeSongs) {
    const key = cleanTitleKey(yt.title);
    const hit = audioLookup.get(key);
    if (hit) {
      yt.fallbackStreamUrl = hit.streamUrl;
      yt.fallbackSource = hit.source;
    }
  }

  return {
    youtubeSongs,
    audiusTracks,
    itunesTracks,
    albums,
    artists,
    playlists,
    sourcesUsed: ["YouTube Music", "Audius", "Apple 30s Preview"],
  };
}

export async function resolvePlayableAudio(
  title: string,
  artist = "",
  language = "en",
  excludeVideoId = ""
): Promise<{
  youtubeFallback: RawSong | null;
  directAudio: RawSong | null;
  candidates: RawSong[];
}> {
  const q = `${title} ${artist}`.trim();
  const country = LANGUAGE_ITUNES_STORE[language.toLowerCase()] || "in";

  const [ytAlt, audiusHits, itunesHits, archiveHits] = await Promise.all([
    getFallbackVideo(q, excludeVideoId),
    fetchAudiusTracks(q, 5),
    fetchItunesTracks(q, country, 6),
    fetchArchiveTracks(title, 4),
  ]);

  const candidates = [...audiusHits, ...itunesHits, ...archiveHits];
  const direct = audiusHits[0] || itunesHits[0] || archiveHits[0] || null;

  return {
    youtubeFallback: ytAlt.track,
    directAudio: direct,
    candidates,
  };
}

// ---------------------------------------------------------------------------
// Link Import (Spotify / YouTube)
// ---------------------------------------------------------------------------

export async function importFromLink(url: string): Promise<{
  platform: string;
  kind: string;
  title: string;
  description?: string;
  thumb?: string | null;
  tracks: RawSong[];
  totalRequested: number;
  matchedCount: number;
}> {
  const raw = url.trim();
  if (raw.includes("spotify.com") || raw.includes("spotify.link")) {
    try {
      const oembedRes = await fetch(
        `https://open.spotify.com/oembed?url=${encodeURIComponent(raw)}`,
        { signal: AbortSignal.timeout(5000), cache: "no-store" }
      );
      if (oembedRes.ok) {
        const oe = (await oembedRes.json()) as { title?: string; thumbnail_url?: string };
        const title = oe.title || "Spotify Track";
        const matched = await searchYouTubeVideos(title, 1);
        return {
          platform: "Spotify",
          kind: "track",
          title,
          description: "Imported from Spotify",
          thumb: oe.thumbnail_url || matched[0]?.thumb || null,
          tracks: matched,
          totalRequested: 1,
          matchedCount: matched.length,
        };
      }
    } catch {
      // ignore
    }
  }

  if (raw.includes("youtube.com") || raw.includes("youtu.be")) {
    // Extract videoId or playlistId
    const parsed = new URL(raw.startsWith("http") ? raw : `https://${raw}`);
    const videoId =
      parsed.searchParams.get("v") ||
      (parsed.hostname === "youtu.be" ? parsed.pathname.slice(1) : null);
    const listId = parsed.searchParams.get("list");

    if (listId) {
      const pl = await getPlaylistDetails(listId);
      if (pl && pl.tracks) {
        return {
          platform: "YouTube",
          kind: "playlist",
          title: pl.title,
          description: pl.description || undefined,
          thumb: pl.thumb,
          tracks: pl.tracks,
          totalRequested: pl.tracks.length,
          matchedCount: pl.tracks.length,
        };
      }
    }

    if (videoId) {
      const song = await searchYouTubeVideos(videoId, 1);
      return {
        platform: "YouTube",
        kind: "track",
        title: song[0]?.title || "YouTube Track",
        description: "Imported from YouTube",
        thumb: song[0]?.thumb || null,
        tracks: song,
        totalRequested: 1,
        matchedCount: song.length,
      };
    }
  }

  throw new Error("Could not parse music link.");
}
