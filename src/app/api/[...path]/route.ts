import { NextRequest, NextResponse } from "next/server";
import {
  fetchAudiusTrending,
  fetchRadioStations,
  getAlbumDetails,
  getArtistDetails,
  getCharts,
  getFallbackVideo,
  getLanguageSongs,
  getLyrics,
  getPlaylistDetails,
  getSuggestions,
  importFromLink,
  multiSourceSearch,
  resolvePlayableAudio,
  searchAlbums,
  searchArtists,
  searchPlaylists,
  searchYouTubeVideos,
} from "@/lib/server/music-service";

export const dynamic = "force-dynamic";

const CORS_HEADERS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Accept",
};

async function handleNativeRequest(path: string[], searchParams: URLSearchParams) {
  const [section, sub1, sub2, sub3] = path;

  // 1. YouTube Music API (/api/ytmusic/...)
  if (section === "ytmusic") {
    // /api/ytmusic/language/:code/songs
    if (sub1 === "language" && sub2 && sub3 === "songs") {
      const songs = await getLanguageSongs(sub2);
      return songs;
    }

    // /api/ytmusic/search
    if (sub1 === "search") {
      const q = searchParams.get("q") || "";
      const type = searchParams.get("type") || "songs";
      const language = searchParams.get("language") || undefined;
      const page = Math.min(Math.max(Number(searchParams.get("page")) || 1, 1), 10);
      const limit = Math.min(page * 15, 60);

      if (type === "artists") {
        return await searchArtists(q, limit);
      }
      if (type === "playlists") {
        return await searchPlaylists(q, language);
      }
      if (type === "podcasts") {
        return await searchYouTubeVideos(q, limit, language, "YouTube Podcasts");
      }
      return await searchYouTubeVideos(q, limit, language);
    }

    // /api/ytmusic/charts
    if (sub1 === "charts") {
      const country = searchParams.get("country") || "IN";
      return await getCharts(country);
    }

    // /api/ytmusic/albums/search
    if (sub1 === "albums" && sub2 === "search") {
      const q = searchParams.get("q") || "";
      return await searchAlbums(q, 20);
    }

    // /api/ytmusic/albums/:id
    if (sub1 === "albums" && sub2) {
      const album = await getAlbumDetails(sub2);
      if (!album) {
        return { detail: "Album not found" };
      }
      return album;
    }

    // /api/ytmusic/artists/search
    if (sub1 === "artists" && sub2 === "search") {
      const q = searchParams.get("q") || "";
      return await searchArtists(q, 20);
    }

    // /api/ytmusic/artists/:id
    if (sub1 === "artists" && sub2) {
      const artist = await getArtistDetails(sub2);
      if (!artist) {
        return { detail: "Artist not found" };
      }
      return artist;
    }

    // /api/ytmusic/playlists
    if (sub1 === "playlists" && !sub2) {
      const q = searchParams.get("q") || "";
      const language = searchParams.get("language") || "";
      return await searchPlaylists(q, language);
    }

    // /api/ytmusic/playlists/:id
    if (sub1 === "playlists" && sub2) {
      const pl = await getPlaylistDetails(sub2);
      if (!pl) {
        return { detail: "Playlist not found" };
      }
      return pl;
    }

    // /api/ytmusic/lyrics/:videoId
    if (sub1 === "lyrics" && sub2) {
      return await getLyrics(sub2);
    }

    // /api/ytmusic/suggestions
    if (sub1 === "suggestions") {
      const q = searchParams.get("q") || "";
      return await getSuggestions(q);
    }

    // /api/ytmusic/fallback-video
    if (sub1 === "fallback-video") {
      const q = searchParams.get("q") || "";
      const exclude = searchParams.get("exclude") || "";
      return await getFallbackVideo(q, exclude);
    }
  }

  // 2. Multi-source Open Audio API (/api/sources/...)
  if (section === "sources") {
    // /api/sources/search
    if (sub1 === "search") {
      const q = searchParams.get("q") || "";
      const language = searchParams.get("language") || undefined;
      return await multiSourceSearch(q, language);
    }

    // /api/sources/resolve-audio
    if (sub1 === "resolve-audio") {
      const title = searchParams.get("title") || "";
      const artist = searchParams.get("artist") || "";
      const language = searchParams.get("language") || "en";
      const excludeVideoId = searchParams.get("exclude_video_id") || "";
      return await resolvePlayableAudio(title, artist, language, excludeVideoId);
    }

    // /api/sources/radio
    if (sub1 === "radio") {
      const tag = searchParams.get("tag") || "";
      const limit = Math.min(Math.max(Number(searchParams.get("limit")) || 24, 1), 50);
      return await fetchRadioStations(tag, limit);
    }

    // /api/sources/audius/trending
    if (sub1 === "audius" && sub2 === "trending") {
      const limit = Math.min(Math.max(Number(searchParams.get("limit")) || 20, 1), 40);
      return await fetchAudiusTrending(limit);
    }

    // /api/sources/import-link
    if (sub1 === "import-link") {
      const url = searchParams.get("url") || "";
      return await importFromLink(url);
    }
  }

  return null;
}

export async function GET(
  request: NextRequest,
  context: { params: Promise<{ path: string[] }> }
) {
  const { path } = await context.params;
  const searchParams = request.nextUrl.searchParams;

  // If a valid external origin is configured (and NOT localhost/127.0.0.1 which fails in serverless),
  // attempt proxying first, but gracefully fall back to native if it fails or is unreachable.
  const customOrigin = process.env.MUSICVERSE_API_ORIGIN;
  const isExternalProxy =
    customOrigin &&
    !customOrigin.includes("127.0.0.1") &&
    !customOrigin.includes("localhost");

  if (isExternalProxy) {
    try {
      const origin = customOrigin.replace(/\/+$/, "");
      const targetUrl = new URL(`${origin}/api/${path.join("/")}`);
      targetUrl.search = request.nextUrl.search;
      const res = await fetch(targetUrl.toString(), {
        headers: { Accept: request.headers.get("accept") || "application/json" },
        cache: "no-store",
        signal: AbortSignal.timeout(10000),
      });
      if (res.ok) {
        const contentType = res.headers.get("content-type") || "application/json";
        const body = await res.arrayBuffer();
        return new NextResponse(body, {
          status: res.status,
          headers: {
            "Content-Type": contentType,
            "Cache-Control": "public, max-age=120, stale-while-revalidate=600",
            ...CORS_HEADERS,
          },
        });
      }
    } catch {
      // Proxy failed: continue to native handler below
    }
  }

  try {
    const data = await handleNativeRequest(path, searchParams);
    if (data !== null) {
      return NextResponse.json(data, {
        headers: {
          "Cache-Control": "public, max-age=120, stale-while-revalidate=600",
          ...CORS_HEADERS,
        },
      });
    }

    return NextResponse.json(
      { detail: `Endpoint not found: /api/${path.join("/")}` },
      { status: 404, headers: CORS_HEADERS }
    );
  } catch (error) {
    const message = error instanceof Error ? error.message : "Internal API error";
    return NextResponse.json(
      { detail: message },
      { status: 500, headers: CORS_HEADERS }
    );
  }
}

export async function POST(
  request: NextRequest,
  context: { params: Promise<{ path: string[] }> }
) {
  return GET(request, context);
}

export async function OPTIONS() {
  return new NextResponse(null, { status: 204, headers: CORS_HEADERS });
}
