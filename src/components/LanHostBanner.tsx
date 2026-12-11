"use client";

import React from "react";
import { ExternalLink, ShieldCheck, X } from "lucide-react";
import { usePlayer } from "@/context/PlayerContext";

export function LanHostBanner() {
  const { isRawIpOrigin, suggestedPlayableUrl, ipBannerDismissed, dismissIpBanner } = usePlayer();

  if (!isRawIpOrigin || ipBannerDismissed) {
    return null;
  }

  return (
    <div
      role="region"
      aria-label="Playable hostname notice"
      className="mx-3 mt-2 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#1ED760]/35 bg-[var(--accent-soft)] px-3.5 py-2 text-xs text-[var(--text-primary)] sm:mx-6"
    >
      <div className="flex min-w-0 flex-1 items-center gap-2">
        <ShieldCheck className="h-4 w-4 shrink-0 text-[var(--accent-text)]" />
        <p className="sm:whitespace-normal">
          {suggestedPlayableUrl
            ? "Raw IP URLs restrict YouTube to 30s fallbacks. Switching to a hostname enables full YouTube Music tracks:"
            : "Raw IP URLs restrict YouTube embeds and fall back to 30s previews when Audius has no match. Open via localhost or a domain hostname for full YouTube songs."}
        </p>
      </div>
      <div className="flex shrink-0 items-center gap-2">
        {suggestedPlayableUrl && (
          <a
            href={suggestedPlayableUrl}
            className="inline-flex items-center gap-1 rounded-full bg-[#1ED760] px-3 py-1 text-[11px] font-bold text-black transition-transform hover:scale-105"
          >
            Open Full-Song URL
            <ExternalLink className="h-3 w-3" />
          </a>
        )}
        <button
          type="button"
          onClick={dismissIpBanner}
          aria-label="Dismiss notice"
          className="rounded-full p-1 text-[var(--text-secondary)] hover:bg-[var(--surface-overlay)] hover:text-[var(--text-primary)]"
        >
          <X className="h-3.5 w-3.5" />
        </button>
      </div>
    </div>
  );
}
