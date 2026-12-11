"use client";

import React, { useEffect, useState } from "react";
import { Music2 } from "lucide-react";
import { resolveArtworkUrl } from "@/lib/api";

interface ArtworkImageProps {
  src?: string | null;
  alt: string;
  className?: string;
}

export function ArtworkImage({ src, alt, className = "" }: ArtworkImageProps) {
  const resolved = resolveArtworkUrl(src);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    setFailed(false);
  }, [resolved]);

  if (!resolved || failed) {
    return (
      <div
        aria-label={alt}
        className={`flex items-center justify-center bg-gradient-to-br from-[var(--surface-overlay-hover)] to-[var(--surface-overlay)] text-[var(--text-muted)] ${className}`}
      >
        <Music2 className="h-1/3 w-1/3" />
      </div>
    );
  }

  return (
    <img
      src={resolved}
      alt={alt}
      loading="lazy"
      decoding="async"
      onError={() => setFailed(true)}
      className={`block object-cover select-none ${className}`}
    />
  );
}
