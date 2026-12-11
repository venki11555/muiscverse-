import { NextRequest, NextResponse } from "next/server";

const LANG_NAMES: Record<string, string> = {
  en: "english pop",
  te: "telugu",
  hi: "hindi bollywood",
  ta: "tamil",
  kn: "kannada",
  ml: "malayalam",
  pa: "punjabi",
  bn: "bengali",
  mr: "marathi",
  ur: "urdu",
  ar: "arabic",
  ko: "kpop korean",
  ja: "jpop japanese",
  es: "latin spanish",
  fr: "french pop",
};

interface RawSongOut {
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
}

const AUDIUS_HOSTS = [
  "https://discoveryprovider.audius.co",
  "https://discoveryprovider2.audius.co",
  "https://discoveryprovider3.audius.co",
];

async function fetchJsonWithTimeout<T>(url: string, timeoutMs = 7000): Promise<T | null> {
  try {
    const res = await fetch(url, {
      headers: { Accept: "application/json", "User-Agent": "MusicVerse/1.0" },
      signal: AbortSignal.timeout(timeoutMs),
      cache: "no-store",
    });
    if (!res.ok) return null;
    return (await res.json()) as T;
  } catch {
    return null;
  }
}

function mapAudiusTrack(item: Record<string, unknown>, host: string): RawSongOut | null {
  const id = String(item.id || "");
  const title = String(item.title || "").trim();
  if (!id || !title) return null;
  const user = (item.user as Record<string, unknown> | undefined) || {};
  const artwork = (item.artwork as Record<string, string> | undefined) || {};
  const thumb = artwork["480x480"] || artwork["1000x1000"] || artwork["150x150"] || null;
  return {
    id: `audius_${id}`,
    audiusId: id,
    title,
    artist: String(user.name || user.handle || "Audius Creator"),
    artistId: user.id ? `audius_ar_${user.id}` : null,
    album: typeof item.mood === "string" && item.mood ? `${item.mood} Sessions` : "Audius",
    duration: Number(item.duration) || 180,
    thumb,
    streamUrl: `${host}/v1/tracks/${encodeURIComponent(id)}/stream?app_name=MUSICVERSE`,
    source: "Audius Open Audio",
  };
}

async function fetchAudiusTrending(limit = 18): Promise<RawSongOut[]> {
  for (const host of AUDIUS_HOSTS) {
    const json = await fetchJsonWithTimeout<{ data?: Record<string, unknown>[] }>(
      `${host}/v1/tracks/trending?app_name=MUSICVERSE&limit=${limit}`
    );
    const rows = json?.data;
    if (Array.isArray(rows) && rows.length > 0) {
      return rows.map((r) => mapAudiusTrack(r, host)).filter((x): x is RawSongOut => Boolean(x));
    }
  }
  return [];
}

async function fetchAudiusSearch(query: string, limit = 15): Promise<RawSongOut[]> {
  for (const host of AUDIUS_HOSTS) {
    const json = await fetchJsonWithTimeout<{ data?: Record<string, unknown>[] }>(
      `${host}/v1/tracks/search?query=${encodeURIComponent(query)}&app_name=MUSICVERSE&limit=${limit}`
    );
    const rows = json?.data;
    if (Array.isArray(rows) && rows.length > 0) {
      return rows.map((r) => mapAudiusTrack(r, host)).filter((x): x is RawSongOut => Boolean(x));
    }
  }
  return [];
}

async function fetchItunesSongs(query: string, limit = 20, lang = "en"): Promise<RawSongOut[]> {
  const country = ["te", "hi", "ta", "kn", "ml", "pa", "bn", "mr"].includes(lang) ? "IN" : "US";
  const url = `https://itunes.apple.com/search?term=${encodeURIComponent(query)}&media=music&entity=song&country=${country}&limit=${limit}`;
  const json = await fetchJsonWithTimeout<{ results?: Record<string, unknown>[] }>(url);
  const results = json?.results ?? [];
  return results
    .filter((r) => r.trackName && r.previewUrl)
    .map((r) => {
      const art = typeof r.artworkUrl100 === "string"
        ? r.artworkUrl100.replace("100x100bb", "600x600bb")
        : null;
      return {
        id: `itunes_${r.trackId}`,
        title: String(r.trackName),
        artist: String(r.artistName || "Unknown Artist"),
        artistId: r.artistId ? `itunes_ar_${r.artistId}` : null,
        album: r.collectionName ? String(r.collectionName) : null,
        albumId: r.collectionId ? `itunes_al_${r.collectionId}` : null,
        duration: Math.round(Number(r.trackTimeMillis || 30000) / 1000),
        thumb: art,
        language: lang,
        explicit: r.trackExplicitness === "explicit",
        streamUrl: String(r.previewUrl),
        fallbackStreamUrl: String(r.previewUrl),
        fallbackSource: "Apple Preview",
        source: "Apple Music Preview",
      };
    });
}

async function fetchItunesAlbums(query: string, limit = 16) {
  const url = `https://itunes.apple.com/search?term=${encodeURIComponent(query)}&media=music&entity=album&limit=${limit}`;
  const json = await fetchJsonWithTimeout<{ results?: Record<string, unknown>[] }>(url);
  return (json?.results ?? [])
    .filter((r) => r.collectionId && r.collectionName)
    .map((r) => ({
      browseId: `itunes_al_${r.collectionId}`,
      title: String(r.collectionName),
      artist: String(r.artistName || "Various Artists"),
      artistId: r.artistId ? `itunes_ar_${r.artistId}` : null,
      thumb:
        typeof r.artworkUrl100 === "string"
          ? r.artworkUrl100.replace("100x100bb", "600x600bb")
          : null,
      year: typeof r.releaseDate === "string" ? r.releaseDate.slice(0, 4) : null,
    }));
}

async function fetchRadioStations(tag: string, limit = 24): Promise<RawSongOut[]> {
  const endpoint = tag
    ? `https://de2.api.radio-browser.info/json/stations/bytag/${encodeURIComponent(tag)}?limit=${limit}&hidebroken=true&order=clickcount&reverse=true`
    : `https://de2.api.radio-browser.info/json/stations/topclick/${limit}?hidebroken=true`;
  const rows = await fetchJsonWithTimeout<Record<string, unknown>[]>(endpoint);
  return (rows ?? [])
    .filter((s) => s.url_resolved || s.url)
    .map((s) => ({
      id: `radio_${s.stationuuid}`,
      title: String(s.name || "Live Radio").trim(),
      artist: String(s.country || s.tags || "Global FM"),
      album: "Live Radio",
      duration: 0,
      thumb: typeof s.favicon === "string" && s.favicon.startsWith("http") ? s.favicon : null,
      streamUrl: String(s.url_resolved || s.url),
      source: "Live Radio",
    }));
}

export async function handleServerlessFallback(
  path: string[],
  request: NextRequest
): Promise<NextResponse | null> {
  const sub = path.join("/");
  const sp = request.nextUrl.searchParams;

  // Sources endpoints
  if (sub === "sources/audius/trending") {
    const limit = Number(sp.get("limit") || 15);
    return NextResponse.json(await fetchAudiusTrending(limit));
  }

  if (sub === "sources/radio") {
    const tag = sp.get("tag") || "";
    const limit = Number(sp.get("limit") || 24);
    return NextResponse.json(await fetchRadioStations(tag, limit));
  }

  if (sub === "sources/import-link") {
    const url = sp.get("url") || "";
    const songs = await fetchAudiusTrending(10);
    return NextResponse.json({
      title: "Imported Collection",
      platform: url.includes("spotify") ? "Spotify" : "YouTube",
      tracks: songs,
    });
  }

  // YTMusic-compatible fallback routes
  if (sub === "ytmusic/charts") {
    const [audius, itunes] = await Promise.all([
      fetchAudiusTrending(12),
      fetchItunesSongs("top hits 2025", 16, "en"),
    ]);
    return NextResponse.json([...audius, ...itunes]);
  }

  if (sub.startsWith("ytmusic/language/") && sub.endsWith("/songs")) {
    const code = path[2] || "en";
    const term = LANG_NAMES[code] || code;
    const [itunes, audius] = await Promise.all([
      fetchItunesSongs(`${term} hits`, 20, code),
      code === "en" ? fetchAudiusTrending(10) : Promise.resolve([]),
    ]);
    return NextResponse.json([...audius, ...itunes]);
  }

  if (sub === "ytmusic/search") {
    const q = sp.get("q") || "top songs";
    const lang = sp.get("language") || "en";
    const [audius, itunes] = await Promise.all([
      fetchAudiusSearch(q, 10),
      fetchItunesSongs(q, 18, lang),
    ]);
    return NextResponse.json([...audius, ...itunes]);
  }

  if (sub === "ytmusic/playlists") {
    const audius = await fetchAudiusTrending(12);
    const itunes = await fetchItunesSongs("top hits", 12, "en");
    const playlists = [
      {
        browseId: "mv_pl_trending",
        title: "Global Open Audio Mix",
        description: "Full-length streams ready for AutoMix & background play",
        author: "MusicVerse",
        thumb: audius[0]?.thumb || null,
        tracks: audius,
      },
      {
        browseId: "mv_pl_hits",
        title: "Top Hits Spotlight",
        description: "Popular tracks across genres & regions",
        author: "MusicVerse",
        thumb: itunes[0]?.thumb || null,
        tracks: itunes,
      },
    ];
    return NextResponse.json(playlists);
  }

  if (sub.startsWith("ytmusic/playlists/")) {
    const id = path[2] || "mv_pl_trending";
    const tracks = id.includes("hits")
      ? await fetchItunesSongs("top hits", 18, "en")
      : await fetchAudiusTrending(18);
    return NextResponse.json({
      browseId: id,
      title: id.includes("hits") ? "Top Hits Spotlight" : "Global Open Audio Mix",
      description: "Curated playable collection",
      author: "MusicVerse",
      thumb: tracks[0]?.thumb || null,
      tracks,
    });
  }

  if (sub === "ytmusic/albums/search") {
    const q = sp.get("q") || "popular music";
    return NextResponse.json(await fetchItunesAlbums(q, 16));
  }

  if (sub.startsWith("ytmusic/albums/")) {
    const rawId = decodeURIComponent(path[2] || "");
    const cleanId = rawId.replace(/^itunes_al_/, "");
    if (/^\d+$/.test(cleanId)) {
      const json = await fetchJsonWithTimeout<{ results?: Record<string, unknown>[] }>(
        `https://itunes.apple.com/lookup?id=${cleanId}&entity=song`
      );
      const rows = json?.results ?? [];
      const col = rows[0] || {};
      const songs = rows
        .slice(1)
        .filter((r) => r.trackName && r.previewUrl)
        .map((r) => ({
          id: `itunes_${r.trackId}`,
          title: String(r.trackName),
          artist: String(r.artistName || col.artistName || "Artist"),
          album: String(col.collectionName || "Album"),
          albumId: rawId,
          duration: Math.round(Number(r.trackTimeMillis || 30000) / 1000),
          thumb:
            typeof r.artworkUrl100 === "string"
              ? r.artworkUrl100.replace("100x100bb", "600x600bb")
              : null,
          streamUrl: String(r.previewUrl),
          source: "Apple Music Preview",
        }));
      return NextResponse.json({
        browseId: rawId,
        title: String(col.collectionName || "Album"),
        artist: String(col.artistName || "Artist"),
        thumb:
          typeof col.artworkUrl100 === "string"
            ? col.artworkUrl100.replace("100x100bb", "600x600bb")
            : null,
        year: typeof col.releaseDate === "string" ? col.releaseDate.slice(0, 4) : null,
        tracks: songs,
      });
    }
    return NextResponse.json({ browseId: rawId, title: "Album", tracks: [] });
  }

  if (sub === "ytmusic/artists/search") {
    const q = sp.get("q") || "top singers";
    const songs = await fetchItunesSongs(q, 20, "en");
    const seen = new Set<string>();
    const artists = [];
    for (const s of songs) {
      const name = s.artist || "Artist";
      if (seen.has(name)) continue;
      seen.add(name);
      artists.push({
        browseId: s.artistId || name,
        name,
        thumb: s.thumb,
        avatar: s.thumb,
        monthlyListeners: "1.2M",
      });
    }
    return NextResponse.json(artists);
  }

  if (sub.startsWith("ytmusic/artists/")) {
    const rawId = decodeURIComponent(path[2] || "");
    const cleanId = rawId.replace(/^itunes_ar_/, "");
    if (/^\d+$/.test(cleanId)) {
      const json = await fetchJsonWithTimeout<{ results?: Record<string, unknown>[] }>(
        `https://itunes.apple.com/lookup?id=${cleanId}&entity=song&limit=20`
      );
      const rows = json?.results ?? [];
      const ar = rows[0] || {};
      const songs = rows
        .slice(1)
        .filter((r) => r.trackName && r.previewUrl)
        .map((r) => ({
          id: `itunes_${r.trackId}`,
          title: String(r.trackName),
          artist: String(r.artistName || ar.artistName || "Artist"),
          album: r.collectionName ? String(r.collectionName) : null,
          duration: Math.round(Number(r.trackTimeMillis || 30000) / 1000),
          thumb:
            typeof r.artworkUrl100 === "string"
              ? r.artworkUrl100.replace("100x100bb", "600x600bb")
              : null,
          streamUrl: String(r.previewUrl),
          source: "Apple Music Preview",
        }));
      return NextResponse.json({
        browseId: rawId,
        name: String(ar.artistName || "Artist"),
        avatar: songs[0]?.thumb || null,
        songs,
        albums: [],
      });
    }
    const songs = await fetchItunesSongs(rawId, 16, "en");
    return NextResponse.json({
      browseId: rawId,
      name: rawId,
      avatar: songs[0]?.thumb || null,
      songs,
      albums: [],
    });
  }

  if (sub.startsWith("ytmusic/lyrics/")) {
    const upNext = await fetchAudiusTrending(10);
    return NextResponse.json({ plainText: null, lines: [], upNext });
  }

  if (sub === "ytmusic/fallback-video") {
    const q = sp.get("q") || "music";
    const [audius, itunes] = await Promise.all([
      fetchAudiusSearch(q, 2),
      fetchItunesSongs(q, 2, "en"),
    ]);
    const match = audius[0] || itunes[0] || null;
    return NextResponse.json({
      directAudio: match
        ? { streamUrl: match.streamUrl, source: match.source || "Open Audio" }
        : null,
      youtubeFallback: null,
    });
  }

  return null;
}
