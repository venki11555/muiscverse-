"use client";

import React, { useId } from "react";

export function Logo({ collapsed = false }: { collapsed?: boolean }) {
  const uid = useId().replace(/:/g, "");
  const gradMainId = `mv-grad-main-${uid}`;
  const gradFoldId = `mv-grad-fold-${uid}`;
  const gradTipId = `mv-grad-tip-${uid}`;

  return (
    <div className="flex items-center gap-2.5 select-none">
      <svg
        viewBox="0 0 48 48"
        className="h-9 w-9 shrink-0 drop-shadow-[0_2px_10px_rgba(30,215,96,0.28)] transition-transform duration-200 hover:scale-105"
        fill="none"
        aria-hidden="true"
      >
        <defs>
          <linearGradient id={gradMainId} x1="6" y1="6" x2="36" y2="42" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#BAFF4C" />
            <stop offset="48%" stopColor="#26EB6B" />
            <stop offset="100%" stopColor="#00AA6C" />
          </linearGradient>
          <linearGradient id={gradFoldId} x1="18" y1="8" x2="43" y2="30" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#7CFF5B" />
            <stop offset="100%" stopColor="#00C46B" />
          </linearGradient>
          <linearGradient id={gradTipId} x1="22" y1="18" x2="44" y2="35" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#073D26" stopOpacity="0.48" />
            <stop offset="100%" stopColor="#00C86B" stopOpacity="0.1" />
          </linearGradient>
        </defs>

        {/* Rounded play triangle base */}
        <path
          d="M8 10.6C8 6.95 12.05 4.72 15.14 6.66L39.6 22.06C42.48 23.87 42.48 28.13 39.6 29.94L15.14 43.34C12.05 45.28 8 43.05 8 39.4V10.6Z"
          fill={`url(#${gradMainId})`}
        />

        {/* Ribbon fold depth along top-right contour */}
        <path
          d="M15.14 6.66C19.8 9.6 29.8 14.8 33.4 20.4C35.4 23.5 34.4 27.6 31.2 29.7L24.5 33.8L39.6 29.94C42.48 28.13 42.48 23.87 39.6 22.06L15.14 6.66Z"
          fill={`url(#${gradFoldId})`}
        />

        {/* Subtle ribbon crease shadow */}
        <path
          d="M21 15.2C26.5 16.5 32.8 20.1 33.4 24.4C33.8 27.2 31.2 30.2 26.8 32.8L38.2 28.6C40.8 27.2 40.9 23.9 38.4 22.2L21 15.2Z"
          fill={`url(#${gradTipId})`}
        />

        {/* Cutout musical eighth note silhouette */}
        <path
          d="M24.2 14.5C24.2 13.7 24.8 13.1 25.6 13.3L31.4 15.1C32.4 15.4 33 16.3 33 17.3V20.6C33 21.3 32.3 21.8 31.6 21.5L27.1 20.1V29.8C27.1 32.95 24.45 35.4 21.1 35.4C17.95 35.4 15.5 33.3 15.5 30.5C15.5 27.7 17.95 25.6 21.1 25.6C22.25 25.6 23.3 25.9 24.2 26.45V14.5Z"
          fill="#060809"
        />
      </svg>

      {!collapsed && (
        <span className="text-[19px] font-extrabold tracking-[-0.03em] leading-none">
          <span className="text-[var(--text-primary)]">Music</span>
          <span className="bg-gradient-to-r from-[#34F075] to-[#00C86B] bg-clip-text text-transparent">
            Verse
          </span>
        </span>
      )}
    </div>
  );
}
