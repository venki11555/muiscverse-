// Generates high-craft, deterministic SVG data-URI artwork so every album,
// playlist, and artist has crisp, instant-loading, editorial-grade visuals.

function encodeSvg(svg: string): string {
  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
}

export function createCoverArt(
  seed: string,
  primary: string,
  secondary: string,
  accent: string,
  variant: "orb" | "vinyl" | "waves" | "prism" | "grid" | "horizon" = "orb"
): string {
  const safeId = seed.replace(/[^a-zA-Z0-9]/g, "");
  let motif = "";

  if (variant === "orb") {
    motif = `
      <circle cx="320" cy="240" r="170" fill="url(#g2_${safeId})" opacity="0.88" />
      <circle cx="190" cy="400" r="120" fill="${accent}" opacity="0.45" />
      <circle cx="300" cy="300" r="220" stroke="rgba(255,255,255,0.16)" stroke-width="1.5" fill="none" />
      <circle cx="300" cy="300" r="145" stroke="rgba(255,255,255,0.22)" stroke-width="1" fill="none" />
    `;
  } else if (variant === "vinyl") {
    motif = `
      <circle cx="300" cy="300" r="215" fill="#0B0C12" stroke="rgba(255,255,255,0.12)" stroke-width="2" />
      <circle cx="300" cy="300" r="180" stroke="rgba(255,255,255,0.08)" stroke-width="1" fill="none" />
      <circle cx="300" cy="300" r="145" stroke="rgba(255,255,255,0.08)" stroke-width="1" fill="none" />
      <circle cx="300" cy="300" r="110" stroke="rgba(255,255,255,0.10)" stroke-width="1" fill="none" />
      <circle cx="300" cy="300" r="78" fill="url(#g2_${safeId})" />
      <circle cx="300" cy="300" r="16" fill="#090A0F" />
    `;
  } else if (variant === "waves") {
    motif = `
      <path d="M0 360 Q 150 250 300 340 T 600 310 L 600 600 L 0 600 Z" fill="url(#g2_${safeId})" opacity="0.7" />
      <path d="M0 430 Q 180 340 340 410 T 600 380 L 600 600 L 0 600 Z" fill="${accent}" opacity="0.45" />
      <circle cx="430" cy="170" r="85" fill="rgba(255,255,255,0.18)" />
    `;
  } else if (variant === "prism") {
    motif = `
      <polygon points="300,85 505,465 95,465" fill="url(#g2_${safeId})" opacity="0.82" />
      <polygon points="300,150 450,430 150,430" stroke="rgba(255,255,255,0.3)" stroke-width="2" fill="none" />
      <line x1="60" y1="320" x2="540" y2="230" stroke="${accent}" stroke-width="3" opacity="0.8" />
    `;
  } else if (variant === "grid") {
    motif = `
      <rect x="95" y="95" width="410" height="410" rx="48" fill="url(#g2_${safeId})" opacity="0.65" />
      <rect x="155" y="155" width="290" height="290" rx="36" stroke="rgba(255,255,255,0.28)" stroke-width="2" fill="none" />
      <circle cx="300" cy="300" r="75" fill="${accent}" opacity="0.75" />
    `;
  } else {
    motif = `
      <ellipse cx="300" cy="340" rx="260" ry="130" fill="url(#g2_${safeId})" opacity="0.8" />
      <circle cx="300" cy="240" r="115" fill="${accent}" opacity="0.7" />
      <rect x="0" y="340" width="600" height="260" fill="rgba(9,10,15,0.45)" />
    `;
  }

  const svg = `
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 600 600" width="600" height="600">
      <defs>
        <linearGradient id="bg_${safeId}" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stop-color="${primary}" />
          <stop offset="100%" stop-color="${secondary}" />
        </linearGradient>
        <linearGradient id="g2_${safeId}" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stop-color="${accent}" />
          <stop offset="100%" stop-color="${primary}" />
        </linearGradient>
      </defs>
      <rect width="600" height="600" fill="url(#bg_${safeId})" />
      ${motif}
      <rect width="600" height="600" fill="url(#bg_${safeId})" opacity="0.08" />
    </svg>
  `.trim();

  return encodeSvg(svg);
}

export function createArtistAvatar(
  seed: string,
  initials: string,
  primary: string,
  secondary: string,
  accent: string
): string {
  const safeId = seed.replace(/[^a-zA-Z0-9]/g, "");
  const svg = `
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 400" width="400" height="400">
      <defs>
        <linearGradient id="av_${safeId}" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stop-color="${primary}" />
          <stop offset="55%" stop-color="${secondary}" />
          <stop offset="100%" stop-color="${accent}" />
        </linearGradient>
      </defs>
      <rect width="400" height="400" fill="url(#av_${safeId})" />
      <circle cx="200" cy="155" r="68" fill="rgba(255,255,255,0.18)" />
      <path d="M85 385 C 85 280, 315 280, 315 385" fill="rgba(255,255,255,0.16)" />
      <circle cx="200" cy="200" r="175" stroke="rgba(255,255,255,0.18)" stroke-width="2" fill="none" />
      <text x="200" y="220" text-anchor="middle" font-family="system-ui, sans-serif" font-size="92" font-weight="800" fill="rgba(255,255,255,0.92)" letter-spacing="-2">${initials}</text>
    </svg>
  `.trim();
  return encodeSvg(svg);
}
