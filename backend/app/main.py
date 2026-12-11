from __future__ import annotations

import json
import os
import re
import time
import urllib.parse
from collections.abc import Callable
from concurrent.futures import ThreadPoolExecutor
from typing import Any, TypeVar, cast

import requests
from fastapi import FastAPI, HTTPException, Query
from fastapi.middleware.cors import CORSMiddleware
from ytmusicapi import YTMusic

app = FastAPI(title="Musicverse API", version="2.0.0")
ytmusic = YTMusic()
YT_CACHE_TTL_SECONDS = 300
CacheValue = TypeVar("CacheValue")
yt_cache: dict[str, tuple[float, object]] = {}

LANGUAGE_NAMES = {
    "en": "English",
    "te": "Telugu",
    "hi": "Hindi",
    "ta": "Tamil",
    "kn": "Kannada",
    "ml": "Malayalam",
    "pa": "Punjabi",
    "bn": "Bengali",
    "mr": "Marathi",
    "ur": "Urdu",
    "ar": "Arabic",
    "ko": "Korean",
    "ja": "Japanese",
    "es": "Spanish",
    "fr": "French",
}

LANGUAGE_ITUNES_STORE = {
    "te": "in",
    "hi": "in",
    "ta": "in",
    "kn": "in",
    "ml": "in",
    "pa": "in",
    "bn": "in",
    "mr": "in",
    "ur": "in",
    "ko": "kr",
    "ja": "jp",
    "es": "es",
    "fr": "fr",
    "ar": "ae",
    "en": "us",
}

RADIO_MIRRORS = [
    "https://fi1.api.radio-browser.info",
    "https://at1.api.radio-browser.info",
    "https://de2.api.radio-browser.info",
    "https://fr1.api.radio-browser.info",
]

origins = [
    origin.strip()
    for origin in os.getenv(
        "CORS_ORIGINS",
        "http://localhost:3000,http://127.0.0.1:3000,http://192.168.0.5:3000,http://192.168.0.6:3000",
    ).split(",")
    if origin.strip()
]
app.add_middleware(
    CORSMiddleware,
    allow_origins=origins,
    allow_origin_regex=r"^https?://(localhost|127\.0\.0\.1|192\.168\.[0-9.]+|10\.[0-9.]+|.*\.nip\.io|.*\.sslip\.io|musicverse\.local)(:[0-9]+)?$",
    allow_methods=["GET", "OPTIONS"],
    allow_headers=["*"],
)


@app.get("/health")
async def health() -> dict[str, object]:
    return {
        "status": "ok",
        "sources": ["youtube_music", "audius", "itunes", "radio_browser", "internet_archive"],
    }


def cached_ytmusic(key: str, load: Callable[[], CacheValue], ttl: int = YT_CACHE_TTL_SECONDS) -> CacheValue:
    cached = yt_cache.get(key)
    if cached and cached[0] > time.monotonic():
        return cast(CacheValue, cached[1])
    result = load()
    yt_cache[key] = (time.monotonic() + ttl, result)
    return result


def fetch_text(url: str, timeout: float = 8.0) -> str:
    resp = requests.get(
        url,
        headers={
            "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/125.0 Safari/537.36",
            "Accept-Language": "en-US,en;q=0.9",
        },
        timeout=timeout,
    )
    resp.raise_for_status()
    return resp.text


def fetch_json(url: str, timeout: float = 8.0) -> Any:
    resp = requests.get(
        url,
        headers={
            "User-Agent": "MusicVerse/2.0 (https://musicverse.local)",
            "Accept": "application/json",
        },
        timeout=timeout,
    )
    resp.raise_for_status()
    return resp.json()


def upgrade_thumb(url: str | None) -> str | None:
    if not url:
        return None
    if "googleusercontent.com" in url or "ggpht.com" in url:
        return re.sub(r"=w\d+-h\d+(-[^&\s]+)?$", "=w544-h544-l90-rj", url)
    return url


def parse_duration_seconds(item: dict[str, Any]) -> int:
    raw = item.get("duration_seconds")
    if isinstance(raw, (int, float)) and raw > 0:
        return int(raw)
    text = item.get("duration")
    if isinstance(text, str) and ":" in text:
        total = 0
        for part in text.split(":"):
            if part.isdigit():
                total = total * 60 + int(part)
        return total
    return 0


def map_yt_song(result: dict[str, Any], language: str | None = None, source: str = "YouTube Music") -> dict[str, Any] | None:
    video_id = result.get("videoId")
    if not video_id:
        return None
    thumbnails = result.get("thumbnails") or []
    artists = [a for a in (result.get("artists") or []) if isinstance(a, dict) and a.get("name")]
    album_obj = result.get("album") if isinstance(result.get("album"), dict) else None
    thumb = upgrade_thumb(thumbnails[-1].get("url")) if thumbnails else f"https://i.ytimg.com/vi/{video_id}/hqdefault.jpg"
    primary = artists[0] if artists else {}
    song: dict[str, Any] = {
        "videoId": video_id,
        "title": result.get("title") or "Unknown title",
        "artist": ", ".join(str(a.get("name", "")) for a in artists),
        "artistId": primary.get("id"),
        "album": album_obj.get("name") if album_obj else None,
        "albumId": album_obj.get("id") if album_obj else None,
        "duration": parse_duration_seconds(result),
        "thumb": thumb,
        "explicit": bool(result.get("isExplicit")),
        "source": source,
    }
    if language:
        song["language"] = language.lower()
    return song


def check_youtube_embeddable(video_id: str) -> bool:
    try:
        song = cached_ytmusic(f"song-meta:{video_id}", lambda: ytmusic.get_song(video_id), ttl=900)
        ps = song.get("playabilityStatus") or {}
        return ps.get("status") == "OK" and bool(ps.get("playableInEmbed", True))
    except Exception:
        return True


def fetch_itunes_tracks(query: str, country: str = "in", limit: int = 15) -> list[dict[str, Any]]:
    url = (
        f"https://itunes.apple.com/search?term={urllib.parse.quote(query)}"
        f"&media=music&entity=song&country={urllib.parse.quote(country)}&limit={limit}"
    )
    payload = fetch_json(url)
    rows: list[dict[str, Any]] = []
    for item in payload.get("results") or []:
        preview = item.get("previewUrl")
        if not preview:
            continue
        art = str(item.get("artworkUrl100") or "").replace("100x100bb", "600x600bb")
        rows.append(
            {
                "id": f"itunes-{item.get('trackId')}",
                "title": item.get("trackName") or "Unknown title",
                "artist": item.get("artistName") or "Unknown artist",
                "artistId": f"itunes-{item.get('artistId')}" if item.get("artistId") else None,
                "album": item.get("collectionName"),
                "albumId": f"itunes-{item.get('collectionId')}" if item.get("collectionId") else None,
                "duration": int((item.get("trackTimeMillis") or 30000) // 1000),
                "thumb": art or None,
                "streamUrl": preview,
                "source": "Apple 30s Preview",
                "releaseDate": item.get("releaseDate"),
            }
        )
    return rows


def fetch_audius_tracks(query: str, limit: int = 12) -> list[dict[str, Any]]:
    url = (
        f"https://api.audius.co/v1/tracks/search?query={urllib.parse.quote(query)}"
        f"&app_name=MusicVerse&limit={limit}"
    )
    payload = fetch_json(url)
    rows: list[dict[str, Any]] = []
    for item in payload.get("data") or []:
        tid = item.get("id")
        if not tid or not item.get("is_streamable", True):
            continue
        artwork = item.get("artwork") or {}
        user = item.get("user") or {}
        thumb = artwork.get("480x480") or artwork.get("150x150") or artwork.get("1000x1000")
        rows.append(
            {
                "id": f"audius-{tid}",
                "audiusId": tid,
                "title": item.get("title") or "Unknown title",
                "artist": user.get("name") or "Independent Artist",
                "artistId": f"audius-{user.get('id')}" if user.get("id") else None,
                "album": item.get("genre") or "Audius",
                "duration": int(item.get("duration") or 0),
                "thumb": thumb,
                "streamUrl": f"https://api.audius.co/v1/tracks/{urllib.parse.quote(str(tid))}/stream?app_name=MusicVerse",
                "source": "Audius",
            }
        )
    return rows


def fetch_archive_tracks(query: str, limit: int = 8) -> list[dict[str, Any]]:
    q_clean = re.sub(r"[^a-zA-Z0-9\s]", " ", query).strip()
    if not q_clean:
        return []
    url = (
        "https://archive.org/advancedsearch.php?q="
        + urllib.parse.quote(f"({q_clean}) AND mediatype:audio")
        + f"&fl=identifier,title,creator&rows={limit}&output=json"
    )
    payload = fetch_json(url)
    docs = (payload.get("response") or {}).get("docs") or []
    rows: list[dict[str, Any]] = []
    for doc in docs:
        ident = doc.get("identifier")
        if not ident:
            continue
        try:
            meta = fetch_json(f"https://archive.org/metadata/{urllib.parse.quote(ident)}/files", timeout=4.0)
            files = meta.get("result") or []
            mp3 = next(
                (f for f in files if str(f.get("name", "")).lower().endswith((".mp3", ".ogg", ".m4a"))),
                None,
            )
            if not mp3:
                continue
            rows.append(
                {
                    "id": f"archive-{ident}",
                    "title": doc.get("title") or ident,
                    "artist": doc.get("creator") or "Internet Archive",
                    "album": "Internet Archive Audio",
                    "duration": int(float(mp3.get("length") or 180)),
                    "thumb": f"https://archive.org/services/img/{urllib.parse.quote(ident)}",
                    "streamUrl": f"https://archive.org/download/{urllib.parse.quote(ident)}/{urllib.parse.quote(str(mp3['name']))}",
                    "source": "Internet Archive",
                }
            )
        except Exception:
            continue
    return rows


def fetch_radio_stations(tag: str = "", limit: int = 24) -> list[dict[str, Any]]:
    path = (
        f"/json/stations/bytag/{urllib.parse.quote(tag.lower())}?limit={limit}&order=clickcount&reverse=true&hidebroken=true"
        if tag.strip()
        else f"/json/stations/topclick/{limit}"
    )
    for mirror in RADIO_MIRRORS:
        try:
            data = fetch_json(f"{mirror}{path}", timeout=5.0)
            if not isinstance(data, list):
                continue
            stations: list[dict[str, Any]] = []
            for st in data:
                stream = st.get("url_resolved") or st.get("url")
                if not stream or str(stream).lower().endswith((".pls", ".m3u")):
                    continue
                stations.append(
                    {
                        "id": f"radio-{st.get('stationuuid') or len(stations)}",
                        "title": (st.get("name") or "Live Radio").strip(),
                        "artist": st.get("country") or st.get("language") or "Live Broadcast",
                        "album": st.get("tags") or "Internet Radio",
                        "duration": 0,
                        "thumb": st.get("favicon") or None,
                        "streamUrl": stream,
                        "source": "Radio Browser",
                    }
                )
            if stations:
                return stations
        except Exception:
            continue
    return []


def collect_yt_search(search_term: str, limit: int, language: str | None = None, include_videos: bool = True) -> list[dict[str, Any]]:
    seen: dict[str, dict[str, Any]] = {}

    def load_songs() -> list[dict[str, Any]]:
        return ytmusic.search(search_term, filter="songs", limit=limit)

    def load_videos() -> list[dict[str, Any]]:
        return ytmusic.search(search_term, filter="videos", limit=min(limit, 30))

    with ThreadPoolExecutor(max_workers=2 if include_videos else 1) as pool:
        songs_fut = pool.submit(cached_ytmusic, f"search:songs:{search_term}:{limit}", load_songs)
        videos_fut = (
            pool.submit(cached_ytmusic, f"search:videos:{search_term}:{min(limit, 30)}", load_videos)
            if include_videos
            else None
        )
        for item in songs_fut.result():
            mapped = map_yt_song(item, language=language, source="YouTube Music")
            if mapped:
                seen[mapped["videoId"]] = mapped
        if videos_fut is not None:
            try:
                for item in videos_fut.result():
                    mapped = map_yt_song(item, language=language, source="YouTube Music Video")
                    if mapped and mapped["videoId"] not in seen:
                        seen[mapped["videoId"]] = mapped
            except Exception:
                pass
    return list(seen.values())


@app.get("/api/ytmusic/search")
def ytmusic_search(
    q: str = Query(min_length=1, max_length=200),
    page: int = Query(default=1, ge=1, le=10),
    language: str | None = Query(default=None, min_length=2, max_length=2),
    type: str = Query(default="songs"),
) -> list[dict[str, Any]]:
    lang_code = language.lower() if language else None
    search_term = f"{q} {LANGUAGE_NAMES.get(lang_code, lang_code)}" if lang_code else q
    limit = min(page * 20, 120)
    try:
        if type == "artists":
            results = cached_ytmusic(
                f"search:artists:{search_term}:{limit}",
                lambda: ytmusic.search(search_term, filter="artists", limit=min(limit, 25)),
            )
            return [
                {
                    "browseId": r.get("browseId"),
                    "name": r.get("artist") or r.get("title") or "Unknown Artist",
                    "thumb": upgrade_thumb((r.get("thumbnails") or [{}])[-1].get("url")),
                    "subscribers": r.get("subscribers"),
                }
                for r in results
                if r.get("browseId")
            ]
        if type == "playlists":
            results = cached_ytmusic(
                f"search:playlists:{search_term}:{limit}",
                lambda: ytmusic.search(search_term, filter="playlists", limit=min(limit, 25)),
            )
            return [
                {
                    "browseId": r.get("browseId"),
                    "title": r.get("title") or "Playlist",
                    "author": r.get("author") or "YouTube Music",
                    "thumb": upgrade_thumb((r.get("thumbnails") or [{}])[-1].get("url")),
                }
                for r in results
                if r.get("browseId")
            ]
        if type == "podcasts":
            results = cached_ytmusic(
                f"search:podcasts:{search_term}:{limit}",
                lambda: ytmusic.search(search_term, filter="episodes", limit=min(limit, 30)),
            )
            mapped_eps = [map_yt_song(r, language=lang_code, source="YouTube Podcasts") for r in results]
            songs = [m for m in mapped_eps if m]
            if songs:
                return songs
        return collect_yt_search(search_term, limit=limit, language=lang_code, include_videos=(type in ("all", "songs")))
    except Exception as exc:
        raise HTTPException(status_code=502, detail="YouTube Music search is unavailable") from exc


@app.get("/api/ytmusic/suggestions")
def ytmusic_suggestions(q: str = Query(min_length=1, max_length=120)) -> list[str]:
    try:
        res = cached_ytmusic(f"suggest:{q}", lambda: ytmusic.get_search_suggestions(q), ttl=600)
        return [str(s) for s in res if isinstance(s, str)]
    except Exception:
        return []


@app.get("/api/ytmusic/fallback-video")
def ytmusic_fallback_video(
    q: str = Query(min_length=1, max_length=200),
    exclude: str = Query(default=""),
) -> dict[str, Any]:
    excluded = {v.strip() for v in exclude.split(",") if v.strip()}
    try:
        candidates: list[dict[str, Any]] = []
        for filt in ("songs", "videos"):
            res = cached_ytmusic(f"fallback:{filt}:{q}", lambda filt=filt: ytmusic.search(q, filter=filt, limit=12))
            for item in res:
                mapped = map_yt_song(item, source="YouTube Music")
                if mapped and mapped["videoId"] not in excluded:
                    candidates.append(mapped)
        for cand in candidates[:8]:
            if check_youtube_embeddable(cand["videoId"]):
                return {"found": True, "track": cand}
        if candidates:
            return {"found": True, "track": candidates[0]}
        return {"found": False, "track": None}
    except Exception:
        return {"found": False, "track": None}


@app.get("/api/ytmusic/language/{code}/songs")
def ytmusic_language_songs(code: str) -> list[dict[str, Any]]:
    language_queries = {
        "en": ["English pop hits", "English rock songs", "English R&B hits", "English hip hop hits"],
        "hi": ["Hindi film songs", "Hindi pop songs", "Hindi indie songs", "Hindi classics"],
        "te": ["Telugu film songs", "Telugu pop songs", "Telugu indie songs", "Telugu classics"],
        "ta": ["Tamil film songs", "Tamil pop songs", "Tamil indie songs", "Tamil classics"],
        "kn": ["Kannada film songs", "Kannada pop songs", "Kannada indie songs", "Kannada classics"],
        "ml": ["Malayalam film songs", "Malayalam pop songs", "Malayalam indie songs", "Malayalam classics"],
        "pa": ["Punjabi songs", "Punjabi pop hits", "Punjabi folk songs", "Punjabi classics"],
        "bn": ["Bengali film songs", "Bengali pop songs", "Bengali indie songs", "Bengali classics"],
        "mr": ["Marathi film songs", "Marathi pop songs", "Marathi indie songs", "Marathi classics"],
        "ur": ["Urdu songs", "Urdu ghazals", "Urdu pop songs", "Urdu classics"],
        "ar": ["Arabic pop songs", "Arabic classics", "Arabic indie songs", "Arabic hits"],
        "ko": ["Korean pop songs", "Korean indie songs", "Korean R&B songs", "Korean classics"],
        "ja": ["Japanese pop songs", "Japanese rock songs", "Japanese indie songs", "Japanese classics"],
        "es": ["Spanish pop songs", "Spanish rock songs", "Spanish indie songs", "Spanish hits"],
        "fr": ["French pop songs", "French rock songs", "French indie songs", "French hits"],
    }
    queries = language_queries.get(code.lower())
    if not queries:
        raise HTTPException(status_code=404, detail="Language is not supported")
    collected: dict[str, dict[str, Any]] = {}
    itunes_country = LANGUAGE_ITUNES_STORE.get(code.lower(), "in")
    try:
        with ThreadPoolExecutor(max_workers=5) as pool:
            futs = [
                pool.submit(
                    cached_ytmusic,
                    f"language:{code}:{query}",
                    lambda query=query: ytmusic.search(query, filter="songs", limit=35),
                )
                for query in queries
            ]
            itunes_fut = pool.submit(
                cached_ytmusic,
                f"itunes-lang:{code}",
                lambda: fetch_itunes_tracks(queries[0], itunes_country, 25),
            )
            for fut in futs:
                for result in fut.result():
                    mapped = map_yt_song(result, language=code.lower())
                    if mapped:
                        collected.setdefault(mapped["videoId"], mapped)
            try:
                audio_map = {
                    re.sub(r"[^a-z0-9]", "", str(r.get("title", "")).lower()): r
                    for r in itunes_fut.result()
                    if r.get("streamUrl")
                }
                for song in collected.values():
                    k = re.sub(r"[^a-z0-9]", "", str(song.get("title", "")).lower())
                    if k in audio_map:
                        song["fallbackStreamUrl"] = audio_map[k]["streamUrl"]
                        song["fallbackSource"] = audio_map[k]["source"]
            except Exception:
                pass
    except Exception as exc:
        raise HTTPException(status_code=502, detail="YouTube Music language catalog is unavailable") from exc
    return list(collected.values())


@app.get("/api/ytmusic/albums/search")
def ytmusic_album_search(q: str = Query(min_length=1, max_length=200)) -> list[dict[str, Any]]:
    try:
        results = cached_ytmusic(f"album-search:{q}", lambda: ytmusic.search(q, filter="albums", limit=24))
    except Exception as exc:
        raise HTTPException(status_code=502, detail="YouTube Music album search is unavailable") from exc
    albums = []
    for result in results:
        bid = result.get("browseId")
        if not bid:
            continue
        artists = [a for a in (result.get("artists") or []) if isinstance(a, dict) and a.get("name")]
        albums.append(
            {
                "browseId": bid,
                "title": result.get("title") or "Unknown album",
                "artist": ", ".join(str(a.get("name", "")) for a in artists),
                "artistId": artists[0].get("id") if artists else None,
                "year": result.get("year"),
                "thumb": upgrade_thumb((result.get("thumbnails") or [{}])[-1].get("url")),
            }
        )
    return albums


@app.get("/api/ytmusic/albums/{browse_id}")
def ytmusic_album(browse_id: str) -> dict[str, Any]:
    try:
        album = cached_ytmusic(f"album:{browse_id}", lambda: ytmusic.get_album(browse_id))
    except Exception as exc:
        raise HTTPException(status_code=502, detail="YouTube Music album is unavailable") from exc

    artists = [a for a in (album.get("artists") or []) if isinstance(a, dict) and a.get("name")]
    thumbnails = album.get("thumbnails") or []
    album_thumb = upgrade_thumb(thumbnails[-1].get("url")) if thumbnails else None
    tracks = []
    for track in album.get("tracks") or []:
        if not track.get("videoId"):
            continue
        t_artists = [a for a in (track.get("artists") or artists) if isinstance(a, dict) and a.get("name")]
        t_thumbs = track.get("thumbnails") or thumbnails
        t_thumb = upgrade_thumb(t_thumbs[-1].get("url")) if t_thumbs else album_thumb
        tracks.append(
            {
                "videoId": track.get("videoId"),
                "title": track.get("title") or "Unknown title",
                "artist": ", ".join(str(a.get("name", "")) for a in t_artists),
                "artistId": t_artists[0].get("id") if t_artists else (artists[0].get("id") if artists else None),
                "album": album.get("title"),
                "albumId": browse_id,
                "duration": parse_duration_seconds(track),
                "thumb": t_thumb,
                "source": "YouTube Music",
            }
        )
    return {
        "browseId": browse_id,
        "title": album.get("title") or "Unknown album",
        "artist": ", ".join(str(a.get("name", "")) for a in artists),
        "artistId": artists[0].get("id") if artists else None,
        "thumb": album_thumb,
        "year": album.get("year"),
        "description": album.get("description"),
        "tracks": tracks,
    }


@app.get("/api/ytmusic/artists/search")
def ytmusic_artist_search(q: str = Query(min_length=1, max_length=200)) -> list[dict[str, Any]]:
    try:
        results = cached_ytmusic(f"artist-search:{q}", lambda: ytmusic.search(q, filter="artists", limit=24))
    except Exception as exc:
        raise HTTPException(status_code=502, detail="YouTube Music artist search is unavailable") from exc
    return [
        {
            "browseId": r.get("browseId"),
            "name": r.get("artist") or r.get("title") or "Unknown Artist",
            "thumb": upgrade_thumb((r.get("thumbnails") or [{}])[-1].get("url")),
            "subscribers": r.get("subscribers"),
        }
        for r in results
        if r.get("browseId")
    ]


@app.get("/api/ytmusic/artists/{identifier}")
def ytmusic_artist(identifier: str) -> dict[str, Any]:
    browse_id = urllib.parse.unquote(identifier)
    if not browse_id.startswith("UC"):
        matches = ytmusic_artist_search(q=browse_id)
        if not matches:
            raise HTTPException(status_code=404, detail="Artist not found")
        browse_id = str(matches[0]["browseId"])
    try:
        artist = cached_ytmusic(f"artist:{browse_id}", lambda: ytmusic.get_artist(browse_id))
    except Exception as exc:
        raise HTTPException(status_code=502, detail="YouTube Music artist is unavailable") from exc

    thumbs = artist.get("thumbnails") or []
    avatar = upgrade_thumb(thumbs[-1].get("url")) if thumbs else None
    banner = upgrade_thumb(thumbs[-1].get("url")) if thumbs else None
    raw_songs = (artist.get("songs") or {}).get("results") or []
    songs = [m for m in (map_yt_song(s, source="YouTube Music") for s in raw_songs) if m]
    raw_albums = (artist.get("albums") or {}).get("results") or []
    raw_singles = (artist.get("singles") or {}).get("results") or []
    albums = [
        {
            "browseId": alb.get("browseId"),
            "title": alb.get("title") or "Album",
            "artist": artist.get("name") or "Artist",
            "artistId": browse_id,
            "year": alb.get("year"),
            "thumb": upgrade_thumb((alb.get("thumbnails") or [{}])[-1].get("url")),
        }
        for alb in [*raw_albums, *raw_singles]
        if alb.get("browseId")
    ]
    return {
        "browseId": artist.get("channelId") or browse_id,
        "name": artist.get("name") or "Unknown Artist",
        "description": artist.get("description"),
        "subscribers": artist.get("subscribers"),
        "monthlyListeners": artist.get("monthlyListeners"),
        "avatar": avatar,
        "banner": banner,
        "songs": songs,
        "albums": albums,
    }


@app.get("/api/ytmusic/playlists")
def ytmusic_playlists(q: str = Query(default=""), language: str | None = Query(default=None)) -> list[dict[str, Any]]:
    collected: dict[str, dict[str, Any]] = {}
    try:
        if q.strip():
            search_term = f"{q.strip()} {LANGUAGE_NAMES.get((language or '').lower(), '')}".strip()
            results = cached_ytmusic(
                f"pl-search:{search_term}",
                lambda: ytmusic.search(search_term, filter="playlists", limit=24),
            )
            for item in results:
                bid = item.get("browseId")
                if not bid:
                    continue
                collected[bid] = {
                    "browseId": bid,
                    "title": item.get("title") or "Playlist",
                    "description": item.get("author") or "YouTube Music Playlist",
                    "thumb": upgrade_thumb((item.get("thumbnails") or [{}])[-1].get("url")),
                }
        else:
            home = cached_ytmusic("yt-home", lambda: ytmusic.get_home(limit=10))
            for shelf in home:
                for item in shelf.get("contents") or []:
                    pid = item.get("playlistId") or item.get("browseId")
                    if not pid or str(pid).startswith("UC") or item.get("videoId"):
                        continue
                    collected[str(pid)] = {
                        "browseId": str(pid),
                        "title": item.get("title") or shelf.get("title") or "Featured Mix",
                        "description": item.get("description") or shelf.get("title") or "Curated by YouTube Music",
                        "thumb": upgrade_thumb((item.get("thumbnails") or [{}])[-1].get("url")),
                    }
    except Exception:
        pass
    if len(collected) < 6:
        try:
            explore = cached_ytmusic("yt-explore", lambda: ytmusic.get_explore())
            for item in explore.get("new_releases") or []:
                bid = item.get("browseId") or item.get("playlistId")
                if bid and not str(bid).startswith("MPREb_"):
                    collected.setdefault(str(bid), {
                        "browseId": str(bid),
                        "title": item.get("title") or "Curated Mix",
                        "description": "YouTube Music Discovery",
                        "thumb": upgrade_thumb((item.get("thumbnails") or [{}])[-1].get("url")),
                    })
        except Exception:
            pass
    if not collected:
        try:
            charts = cached_ytmusic("charts:IN", lambda: ytmusic.get_charts("IN"))
            for section in ("videos", "languages"):
                for item in charts.get(section) or []:
                    pid = item.get("playlistId")
                    if pid:
                        collected[pid] = {
                            "browseId": pid,
                            "title": item.get("title") or "Top Charts",
                            "description": "YouTube Music Chart Playlist",
                            "thumb": upgrade_thumb((item.get("thumbnails") or [{}])[-1].get("url")),
                        }
        except Exception:
            pass
    return list(collected.values())[:24]


@app.get("/api/ytmusic/playlists/{playlist_id}")
def ytmusic_playlist_detail(playlist_id: str) -> dict[str, Any]:
    clean_id = urllib.parse.unquote(playlist_id)
    if clean_id.startswith("VL"):
        clean_id = clean_id[2:]
    try:
        pl = cached_ytmusic(f"playlist:{clean_id}", lambda: ytmusic.get_playlist(clean_id, limit=60))
    except Exception as exc:
        raise HTTPException(status_code=502, detail="YouTube Music playlist is unavailable") from exc
    thumbs = pl.get("thumbnails") or []
    tracks = [m for m in (map_yt_song(t, source="YouTube Music") for t in (pl.get("tracks") or [])) if m]
    return {
        "browseId": clean_id,
        "title": pl.get("title") or "Playlist",
        "description": pl.get("description") or ((pl.get("author") or {}).get("name") if isinstance(pl.get("author"), dict) else "YouTube Music Playlist"),
        "thumb": upgrade_thumb(thumbs[-1].get("url")) if thumbs else (tracks[0]["thumb"] if tracks else None),
        "tracks": tracks,
    }


@app.get("/api/ytmusic/charts")
def ytmusic_charts(country: str = Query(default="IN", min_length=2, max_length=2)) -> list[dict[str, Any]]:
    try:
        charts = cached_ytmusic(f"charts:{country}", lambda: ytmusic.get_charts(country))
    except Exception:
        charts = {}

    # ytmusicapi get_charts returns chart playlists under "videos" / "songs"
    playlist_id: str | None = None
    for key in ("songs", "videos", "trending", "languages"):
        section = charts.get(key)
        if isinstance(section, dict) and isinstance(section.get("items"), list):
            direct = [m for m in (map_yt_song(item) for item in section["items"]) if m]
            if direct:
                return direct
            if section["items"] and section["items"][0].get("playlistId"):
                playlist_id = str(section["items"][0]["playlistId"])
                break
        elif isinstance(section, list) and section:
            direct = [m for m in (map_yt_song(item) for item in section) if m]
            if direct:
                return direct
            # Pick Daily Top Music Videos or Top 100 playlist if present, else first playlistId
            preferred = next(
                (item for item in section if "Top" in str(item.get("title", "")) or "Trending" in str(item.get("title", ""))),
                section[0],
            )
            if preferred.get("playlistId"):
                playlist_id = str(preferred["playlistId"])
                break

    if playlist_id:
        try:
            pl = cached_ytmusic(f"chart-pl:{playlist_id}", lambda: ytmusic.get_playlist(playlist_id, limit=60))
            tracks = [m for m in (map_yt_song(item, source="YouTube Music Charts") for item in (pl.get("tracks") or [])) if m]
            if tracks:
                return tracks
        except Exception:
            pass

    return collect_yt_search(f"Top chart hits {country}", limit=40, include_videos=True)


@app.get("/api/ytmusic/lyrics/{video_id}")
def ytmusic_lyrics(video_id: str) -> dict[str, Any]:
    try:
        watch = cached_ytmusic(f"watch:{video_id}", lambda: ytmusic.get_watch_playlist(video_id, limit=15), ttl=900)
        lyrics_browse_id = watch.get("lyrics")
        lyrics_text: str | None = None
        synced_lines: list[dict[str, Any]] = []
        if lyrics_browse_id:
            raw_lyrics = cached_ytmusic(f"lyrics:{lyrics_browse_id}", lambda: ytmusic.get_lyrics(lyrics_browse_id), ttl=1800)
            if isinstance(raw_lyrics, dict):
                body = raw_lyrics.get("lyrics")
                if isinstance(body, str):
                    lyrics_text = body
                    synced_lines = [{"time": idx * 4, "text": line.strip()} for idx, line in enumerate(body.splitlines()) if line.strip()]
                elif isinstance(body, list):
                    for line in body:
                        if hasattr(line, "text"):
                            synced_lines.append({"time": int((getattr(line, "start_time", 0) or 0) / 1000), "text": line.text})
                        elif isinstance(line, dict) and line.get("text"):
                            synced_lines.append({"time": int((line.get("start_time") or 0) / 1000), "text": line["text"]})
        up_next = [m for m in (map_yt_song(t, source="YouTube Music") for t in (watch.get("tracks") or [])) if m and m["videoId"] != video_id]
        return {
            "videoId": video_id,
            "lyricsText": lyrics_text,
            "syncedLines": synced_lines,
            "upNext": up_next[:12],
        }
    except Exception:
        return {"videoId": video_id, "lyricsText": None, "syncedLines": [], "upNext": []}


@app.get("/api/sources/search")
def multi_source_search(
    q: str = Query(min_length=1, max_length=200),
    language: str | None = Query(default=None),
) -> dict[str, Any]:
    lang_code = language.lower() if language else "en"
    lang_name = LANGUAGE_NAMES.get(lang_code, "")
    itunes_country = LANGUAGE_ITUNES_STORE.get(lang_code, "in")
    query_with_lang = f"{q} {lang_name}".strip() if lang_name and lang_code != "en" else q

    with ThreadPoolExecutor(max_workers=6) as pool:
        yt_songs_fut = pool.submit(collect_yt_search, query_with_lang, 30, lang_code, True)
        yt_albums_fut = pool.submit(ytmusic_album_search, query_with_lang)
        yt_artists_fut = pool.submit(ytmusic_artist_search, q)
        yt_playlists_fut = pool.submit(ytmusic_playlists, q, lang_code)
        audius_fut = pool.submit(fetch_audius_tracks, q, 10)
        itunes_fut = pool.submit(fetch_itunes_tracks, q, itunes_country, 15)

        yt_songs = yt_songs_fut.result() if not yt_songs_fut.exception() else []
        yt_albums = yt_albums_fut.result() if not yt_albums_fut.exception() else []
        yt_artists = yt_artists_fut.result() if not yt_artists_fut.exception() else []
        yt_playlists = yt_playlists_fut.result() if not yt_playlists_fut.exception() else []
        audius_tracks = audius_fut.result() if not audius_fut.exception() else []
        itunes_tracks = itunes_fut.result() if not itunes_fut.exception() else []

    # Attach direct HTML5 fallback streamUrl when a YouTube track matches an Apple Preview / Audius title
    audio_lookup: dict[str, tuple[str, str]] = {}
    for row in [*itunes_tracks, *audius_tracks]:
        key = re.sub(r"[^a-z0-9]", "", str(row.get("title", "")).lower())
        if key and row.get("streamUrl") and key not in audio_lookup:
            audio_lookup[key] = (str(row["streamUrl"]), str(row.get("source", "Open Audio")))

    for track in yt_songs:
        key = re.sub(r"[^a-z0-9]", "", str(track.get("title", "")).lower())
        if key in audio_lookup:
            track["fallbackStreamUrl"] = audio_lookup[key][0]
            track["fallbackSource"] = audio_lookup[key][1]

    return {
        "youtubeSongs": yt_songs,
        "audiusTracks": audius_tracks,
        "itunesTracks": itunes_tracks,
        "albums": yt_albums,
        "artists": yt_artists,
        "playlists": yt_playlists,
        "sourcesUsed": ["YouTube Music", "Audius", "Apple 30s Preview"],
    }


@app.get("/api/sources/resolve-audio")
def resolve_playable_audio(
    title: str = Query(min_length=1, max_length=200),
    artist: str = Query(default="", max_length=120),
    language: str = Query(default="en", max_length=4),
    exclude_video_id: str = Query(default=""),
) -> dict[str, Any]:
    q = f"{title} {artist}".strip()
    country = LANGUAGE_ITUNES_STORE.get(language.lower(), "in")

    with ThreadPoolExecutor(max_workers=4) as pool:
        yt_fut = pool.submit(ytmusic_fallback_video, q, exclude_video_id)
        audius_fut = pool.submit(fetch_audius_tracks, q, 5)
        itunes_fut = pool.submit(fetch_itunes_tracks, q, country, 6)
        archive_fut = pool.submit(fetch_archive_tracks, title, 4)

        yt_alt = yt_fut.result() if not yt_fut.exception() else {"found": False, "track": None}
        audius_hits = audius_fut.result() if not audius_fut.exception() else []
        itunes_hits = itunes_fut.result() if not itunes_fut.exception() else []
        archive_hits = archive_fut.result() if not archive_fut.exception() else []

    direct = (audius_hits[:1] or archive_hits[:1] or itunes_hits[:1])
    return {
        "youtubeFallback": yt_alt.get("track"),
        "directAudio": direct[0] if direct else None,
        "candidates": [*audius_hits[:2], *archive_hits[:2], *itunes_hits[:3]],
    }


@app.get("/api/sources/radio")
def api_radio_stations(tag: str = Query(default=""), limit: int = Query(default=24, ge=1, le=50)) -> list[dict[str, Any]]:
    return cached_ytmusic(f"radio:{tag.lower()}:{limit}", lambda: fetch_radio_stations(tag, limit), ttl=300)


@app.get("/api/sources/audius/trending")
def api_audius_trending(limit: int = Query(default=20, ge=1, le=40)) -> list[dict[str, Any]]:
    try:
        payload = cached_ytmusic(
            f"audius:trending:{limit}",
            lambda: fetch_json(f"https://api.audius.co/v1/tracks/trending?app_name=MusicVerse&limit={limit}"),
            ttl=300,
        )
        rows = []
        for item in payload.get("data") or []:
            tid = item.get("id")
            if not tid:
                continue
            art = item.get("artwork") or {}
            user = item.get("user") or {}
            rows.append(
                {
                    "id": f"audius-{tid}",
                    "audiusId": tid,
                    "title": item.get("title") or "Audius Track",
                    "artist": user.get("name") or "Audius Creator",
                    "album": item.get("genre") or "Audius Trending",
                    "duration": int(item.get("duration") or 0),
                    "thumb": art.get("480x480") or art.get("150x150"),
                    "streamUrl": f"https://api.audius.co/v1/tracks/{urllib.parse.quote(str(tid))}/stream?app_name=MusicVerse",
                    "source": "Audius",
                }
            )
        return rows
    except Exception:
        return []


def _match_playable_track(title: str, artist: str = "", preview_url: str | None = None) -> dict[str, Any] | None:
    query = f"{title} {artist}".strip()
    if not query:
        return None
    cache_key = f"match:{query.lower()}"

    def _lookup() -> dict[str, Any] | None:
        for filt in ("songs", "videos"):
            try:
                hits = ytmusic.search(query, filter=filt, limit=3)
                for item in hits:
                    mapped = map_yt_song(item, source="YouTube Music")
                    if mapped:
                        if preview_url:
                            mapped["fallbackStreamUrl"] = preview_url
                            mapped["fallbackSource"] = "Spotify 30s Preview"
                        return mapped
            except Exception:
                continue
        try:
            audius_hits = fetch_audius_tracks(query, 2)
            if audius_hits:
                return audius_hits[0]
        except Exception:
            pass
        return None

    return cached_ytmusic(cache_key, _lookup, ttl=900)


def _extract_youtube_song_by_id(video_id: str) -> dict[str, Any]:
    thumb = f"https://i.ytimg.com/vi/{video_id}/hqdefault.jpg"
    try:
        watch = cached_ytmusic(f"watch:{video_id}", lambda: ytmusic.get_watch_playlist(video_id, limit=2), ttl=900)
        for t in watch.get("tracks") or []:
            if t.get("videoId") == video_id:
                mapped = map_yt_song(t, source="YouTube Music")
                if mapped:
                    return mapped
    except Exception:
        pass
    try:
        song = cached_ytmusic(f"song-meta:{video_id}", lambda: ytmusic.get_song(video_id), ttl=900)
        details = song.get("videoDetails") or {}
        thumbs = (details.get("thumbnail") or {}).get("thumbnails") or []
        best_thumb = upgrade_thumb(thumbs[-1].get("url")) if thumbs else thumb
        title = details.get("title") or f"YouTube Track ({video_id})"
        artist = details.get("author") or "YouTube Music"
        return {
            "videoId": video_id,
            "title": title,
            "artist": artist,
            "artistId": details.get("channelId"),
            "album": "YouTube Music",
            "duration": int(details.get("lengthSeconds") or 0),
            "thumb": best_thumb,
            "source": "YouTube Music",
        }
    except Exception:
        return {
            "videoId": video_id,
            "title": f"YouTube Track ({video_id})",
            "artist": "YouTube Music",
            "album": "YouTube Music",
            "duration": 0,
            "thumb": thumb,
            "source": "YouTube Music",
        }


def _import_spotify_url(spotify_url: str) -> dict[str, Any]:
    parsed = urllib.parse.urlparse(spotify_url)
    host = (parsed.hostname or "").lower()
    if host in ("spotify.link", "spoti.fi"):
        resp = requests.get(
            spotify_url,
            headers={"User-Agent": "Mozilla/5.0"},
            allow_redirects=True,
            timeout=8.0,
        )
        spotify_url = resp.url
        parsed = urllib.parse.urlparse(spotify_url)
        host = (parsed.hostname or "").lower()

    if "spotify.com" not in host:
        raise HTTPException(status_code=400, detail="Unsupported Spotify URL.")

    match = re.search(r"/(track|album|playlist)/([A-Za-z0-9]+)", parsed.path)
    if not match:
        raise HTTPException(
            status_code=400,
            detail="Paste a Spotify track, album, or playlist link (e.g. open.spotify.com/playlist/...).",
        )
    kind, spot_id = match.group(1), match.group(2)

    embed_url = f"https://open.spotify.com/embed/{kind}/{spot_id}"
    html = fetch_text(embed_url, timeout=10.0)
    next_match = re.search(r'<script id="__NEXT_DATA__"[^>]*>(.*?)</script>', html)
    entity: dict[str, Any] = {}
    if next_match:
        data = json.loads(next_match.group(1))
        entity = (
            ((((data.get("props") or {}).get("pageProps") or {}).get("state") or {}).get("data") or {}).get("entity")
            or {}
        )

    oembed_thumb: str | None = None
    oembed_title: str | None = None
    try:
        oe = fetch_json(
            f"https://open.spotify.com/oembed?url={urllib.parse.quote(f'https://open.spotify.com/{kind}/{spot_id}')}",
            timeout=5.0,
        )
        oembed_thumb = oe.get("thumbnail_url")
        oembed_title = oe.get("title")
    except Exception:
        pass

    cover_sources = ((entity.get("coverArt") or {}).get("sources") or []) if isinstance(entity.get("coverArt"), dict) else []
    visual_imgs = ((entity.get("visualIdentity") or {}).get("image") or []) if isinstance(entity.get("visualIdentity"), dict) else []
    thumb = (
        (cover_sources[-1].get("url") if cover_sources else None)
        or (visual_imgs[-1].get("url") if visual_imgs else None)
        or oembed_thumb
    )
    title = entity.get("name") or entity.get("title") or oembed_title or f"Spotify {kind.title()}"

    if kind == "track":
        artists = ", ".join(a.get("name", "") for a in (entity.get("artists") or []) if a.get("name"))
        preview = (entity.get("audioPreview") or {}).get("url")
        matched = _match_playable_track(title, artists, preview)
        if not matched:
            raise HTTPException(status_code=404, detail=f'No playable stream found for "{title}".')
        if thumb and not matched.get("thumb"):
            matched["thumb"] = thumb
        return {
            "platform": "Spotify",
            "kind": "track",
            "title": title,
            "description": f"Imported from Spotify · {artists}".strip(" ·"),
            "thumb": thumb or matched.get("thumb"),
            "tracks": [matched],
            "totalRequested": 1,
            "matchedCount": 1,
        }

    raw_items = (entity.get("trackList") or [])[:40]
    if not raw_items:
        raise HTTPException(
            status_code=404,
            detail="Could not read tracks from this Spotify link (playlist may be private or empty).",
        )

    def _resolve_item(item: dict[str, Any]) -> dict[str, Any] | None:
        t_name = str(item.get("title") or "").strip()
        t_artist = str(item.get("subtitle") or "").strip()
        preview = ((item.get("audioPreview") or {}).get("url")) if isinstance(item.get("audioPreview"), dict) else None
        if not t_name:
            return None
        found = _match_playable_track(t_name, t_artist, preview)
        if found and thumb and not found.get("thumb"):
            found["thumb"] = thumb
        return found

    with ThreadPoolExecutor(max_workers=8) as pool:
        resolved = [track for track in pool.map(_resolve_item, raw_items) if track]

    if not resolved:
        raise HTTPException(status_code=404, detail="No playable matches found for tracks in this Spotify link.")

    return {
        "platform": "Spotify",
        "kind": kind,
        "title": title,
        "description": f"Imported from Spotify ({len(resolved)}/{len(raw_items)} tracks matched)",
        "thumb": thumb or resolved[0].get("thumb"),
        "tracks": resolved,
        "totalRequested": len(raw_items),
        "matchedCount": len(resolved),
    }


def _import_youtube_url(yt_url: str) -> dict[str, Any]:
    parsed = urllib.parse.urlparse(yt_url)
    host = (parsed.hostname or "").lower()
    qs = urllib.parse.parse_qs(parsed.query)
    list_id = (qs.get("list") or [None])[0]
    video_id = (qs.get("v") or [None])[0]

    if host == "youtu.be":
        video_id = parsed.path.strip("/").split("/")[0] or video_id
    elif "/shorts/" in parsed.path or "/embed/" in parsed.path or "/live/" in parsed.path:
        parts = [p for p in parsed.path.split("/") if p]
        if len(parts) >= 2:
            video_id = parts[1]

    if parsed.path.startswith("/browse/"):
        browse_id = parsed.path.split("/browse/", 1)[1].split("/")[0]
        if browse_id.startswith("MPRE"):
            alb = ytmusic_album(browse_id)
            tracks = alb.get("tracks") or []
            return {
                "platform": "YouTube Music",
                "kind": "album",
                "title": alb.get("title") or "YouTube Music Album",
                "description": f"Imported from YouTube Music · {alb.get('artist') or ''}".strip(" ·"),
                "thumb": alb.get("thumb"),
                "tracks": tracks,
                "totalRequested": len(tracks),
                "matchedCount": len(tracks),
            }
        clean_pl = browse_id[2:] if browse_id.startswith("VL") else browse_id
        pl = ytmusic_playlist_detail(clean_pl)
        tracks = pl.get("tracks") or []
        return {
            "platform": "YouTube Music",
            "kind": "playlist",
            "title": pl.get("title") or "YouTube Music Playlist",
            "description": pl.get("description") or "Imported from YouTube Music",
            "thumb": pl.get("thumb"),
            "tracks": tracks,
            "totalRequested": len(tracks),
            "matchedCount": len(tracks),
        }

    # Explicit playlist page or album OLAK list
    if list_id and (
        parsed.path.startswith("/playlist")
        or not video_id
        or list_id.startswith("OLAK")
    ):
        pl = ytmusic_playlist_detail(list_id)
        tracks = pl.get("tracks") or []
        return {
            "platform": "YouTube Music" if "music.youtube.com" in host else "YouTube",
            "kind": "album" if list_id.startswith("OLAK") else "playlist",
            "title": pl.get("title") or "YouTube Playlist",
            "description": pl.get("description") or "Imported from YouTube",
            "thumb": pl.get("thumb"),
            "tracks": tracks,
            "totalRequested": len(tracks),
            "matchedCount": len(tracks),
        }

    if video_id:
        track = _extract_youtube_song_by_id(video_id)
        return {
            "platform": "YouTube Music" if "music.youtube.com" in host else "YouTube",
            "kind": "track",
            "title": track.get("title") or "YouTube Track",
            "description": f"Imported from YouTube · {track.get('artist') or ''}".strip(" ·"),
            "thumb": track.get("thumb"),
            "tracks": [track],
            "totalRequested": 1,
            "matchedCount": 1,
        }

    raise HTTPException(
        status_code=400,
        detail="Could not recognize a video, album, or playlist ID in this YouTube link.",
    )


@app.get("/api/sources/import-link")
def import_from_link(url: str = Query(min_length=8, max_length=1000)) -> dict[str, Any]:
    raw = url.strip()
    parsed = urllib.parse.urlparse(raw)
    if parsed.scheme not in ("http", "https") or not parsed.hostname:
        raise HTTPException(status_code=400, detail="Paste a full https:// YouTube or Spotify URL.")

    host = parsed.hostname.lower()
    if any(h in host for h in ("spotify.com", "spotify.link", "spoti.fi")):
        return cached_ytmusic(f"import:{raw}", lambda: _import_spotify_url(raw), ttl=300)
    if any(h in host for h in ("youtube.com", "youtu.be")):
        return cached_ytmusic(f"import:{raw}", lambda: _import_youtube_url(raw), ttl=300)

    raise HTTPException(
        status_code=400,
        detail="Only YouTube, YouTube Music, and Spotify links are supported.",
    )
