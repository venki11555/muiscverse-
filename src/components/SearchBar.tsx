"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { Search, X } from "lucide-react";
import { usePlayer } from "@/context/PlayerContext";

interface SearchBarProps {
  compact?: boolean;
  value?: string;
  onChange?: (val: string) => void;
  placeholder?: string;
}

export function SearchBar({
  compact = false,
  value,
  onChange,
  placeholder = "What do you want to play?",
}: SearchBarProps) {
  const router = useRouter();
  const { addRecentSearch } = usePlayer();
  const [internal, setInternal] = useState("");
  const isControlled = typeof value === "string" && typeof onChange === "function";
  const query = isControlled ? value : internal;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = query.trim();
    if (!trimmed) {
      router.push("/search");
      return;
    }
    addRecentSearch(trimmed);
    if (!isControlled) {
      router.push(`/search?q=${encodeURIComponent(trimmed)}`);
    }
  };

  const handleChange = (val: string) => {
    if (isControlled) {
      onChange(val);
    } else {
      setInternal(val);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="relative w-full">
      <Search
        className={`pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-[var(--text-secondary)] ${
          compact ? "h-4 w-4" : "h-5 w-5"
        }`}
      />
      <input
        type="search"
        value={query}
        onChange={(e) => handleChange(e.target.value)}
        placeholder={placeholder}
        aria-label="Search music"
        className={`w-full rounded-full border border-[var(--border-subtle)] bg-[var(--bg-card)] text-[var(--text-primary)] placeholder:text-[var(--text-secondary)] focus:border-[#1ED760] focus:outline-none focus:ring-2 focus:ring-[#1ED760]/25 transition-all ${
          compact ? "h-9 pl-9 pr-8 text-xs sm:text-sm" : "h-12 pl-12 pr-10 text-sm sm:text-base"
        }`}
      />
      {query && (
        <button
          type="button"
          onClick={() => handleChange("")}
          aria-label="Clear search"
          className="absolute right-3 top-1/2 -translate-y-1/2 text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
        >
          <X className="h-4 w-4" />
        </button>
      )}
    </form>
  );
}
