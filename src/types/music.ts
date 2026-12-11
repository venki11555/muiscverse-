export interface LyricLine {
  time: number;
  text: string;
}

export interface Language {
  id: number;
  iso_code: string;
  name: string;
  native_name: string;
  script?: string | null;
  is_rtl: boolean;
  is_active: boolean;
}

export interface Genre {
  id: number;
  name: string;
  slug: string;
  tagline?: string | null;
  accent_color: string;
}

export interface Artist {
  id: number;
  audiusId?: string;
  youtubeBrowseId?: string;
  name: string;
  slug: string;
  initial_letter: string;
  avatar_path?: string | null;
  banner_path?: string | null;
  bio?: string | null;
  is_verified: boolean;
  monthly_listeners: number;
  language?: Language | null;
}

export interface Album {
  id: number;
  audiusId?: string;
  youtubeBrowseId?: string;
  title: string;
  slug: string;
  initial_letter: string;
  artwork_path?: string | null;
  release_date?: string | null;
  description?: string | null;
  language?: Language | null;
  artists?: Artist[];
  songs?: Track[];
}

export interface SongLyric {
  id: number;
  plain_text?: string | null;
  synced_lines: LyricLine[];
}

export interface Track {
  id: number;
  audiusId?: string;
  youtubeVideoId?: string;
  streamUrl?: string;
  fallbackStreamUrl?: string;
  fallbackSource?: string;
  source?: string;
  license?: string;
  accentColor?: string;
  title: string;
  alternative_title?: string | null;
  transliteration?: string | null;
  slug: string;
  initial_letter: string;
  duration_seconds: number;
  artwork_path?: string | null;
  release_date?: string | null;
  is_explicit: boolean;
  play_count: number;
  primary_artist?: Artist | null;
  album?: Album | null;
  language?: Language | null;
  genres?: Genre[];
  lyrics?: SongLyric[];
}

export interface Playlist {
  id: number;
  audiusId?: string;
  youtubeBrowseId?: string;
  user_id?: number | null;
  title: string;
  slug: string;
  description?: string | null;
  artwork_path?: string | null;
  is_editorial: boolean;
  is_public: boolean;
  category?: string | null;
  songs?: Track[];
  user?: { id: number; name: string } | null;
}

export interface User {
  id: number;
  name: string;
  email: string;
  status: "active" | "suspended";
  role?: { id: number; name: string; slug: string } | null;
}

export interface LocalUserProfile {
  id: string;
  name: string;
  language: string;
  createdAt: string;
}

export interface AdminDashboardMetrics {
  total_users: number;
  total_songs: number;
  total_artists: number;
  total_albums: number;
  total_playlists: number;
  tracks_awaiting_approval: number;
  expiring_licenses: number;
  recently_imported_tracks: Track[];
}

export type RepeatMode = "off" | "all" | "one";
export type RightPanelTab = "now-playing" | "queue" | "lyrics";
export type ThemeMode = "dark" | "light";

export interface ToastMessage {
  id: string;
  message: string;
  type?: "success" | "info" | "error";
}

export interface PlaybackAuth {
  session_id: string;
  stream_url: string;
  expires_at: string;
  format: string;
  quality: string;
}


