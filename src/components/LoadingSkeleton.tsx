"use client";

import React from "react";

export function CardSkeleton() {
  return (
    <div className="animate-pulse rounded-2xl bg-[var(--bg-card)] p-3.5">
      <div className="aspect-square w-full rounded-xl bg-[var(--surface-overlay)]" />
      <div className="mt-3 h-4 w-3/4 rounded bg-[var(--surface-overlay-hover)]" />
      <div className="mt-2 h-3 w-1/2 rounded bg-[var(--surface-overlay)]" />
    </div>
  );
}

export function TrackRowSkeleton() {
  return (
    <div className="flex animate-pulse items-center gap-3 rounded-xl px-3 py-2.5">
      <div className="h-10 w-10 rounded-lg bg-[var(--surface-overlay-hover)]" />
      <div className="flex-1 space-y-2">
        <div className="h-3.5 w-40 rounded bg-[var(--surface-overlay-hover)]" />
        <div className="h-3 w-24 rounded bg-[var(--surface-overlay)]" />
      </div>
      <div className="h-3 w-10 rounded bg-[var(--surface-overlay)]" />
    </div>
  );
}
