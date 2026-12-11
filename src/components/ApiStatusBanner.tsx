"use client";

import React from "react";
import { AlertCircle, Music2 } from "lucide-react";

export function ApiStatusBanner({
  isError,
  error,
  isEmpty,
  emptyTitle = "No songs found",
  emptySubtitle = "Try a different search query, language, or genre.",
}: {
  isError?: boolean;
  error?: unknown;
  isEmpty?: boolean;
  emptyTitle?: string;
  emptySubtitle?: string;
  languageCode?: string;
  defaultQuery?: string;
}) {
  if (isError) {
    return (
      <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-5 text-sm">
        <div className="flex items-start gap-3">
          <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-amber-500" />
          <div>
            <p className="font-semibold text-[var(--text-primary)]">Could not load music catalog</p>
            <p className="mt-1 text-xs text-[var(--text-secondary)]">
              {error instanceof Error ? error.message : "Network request failed."}
            </p>
          </div>
        </div>
      </div>
    );
  }

  if (isEmpty) {
    return (
      <div className="flex flex-col items-center justify-center rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-card)] px-6 py-12 text-center">
        <Music2 className="h-8 w-8 text-[var(--accent-text)]" />
        <p className="mt-3 text-sm font-semibold text-[var(--text-primary)]">{emptyTitle}</p>
        <p className="mt-1 max-w-md text-xs text-[var(--text-secondary)]">{emptySubtitle}</p>
      </div>
    );
  }

  return null;
}
