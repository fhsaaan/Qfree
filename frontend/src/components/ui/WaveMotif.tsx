import React from "react";

interface WaveMotifProps {
  className?: string;
  variant?: "card" | "hero";
}

export function WaveMotif({ className = "", variant = "card" }: WaveMotifProps) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 360 220"
      fill="none"
      className={`pointer-events-none select-none ${className}`}
      preserveAspectRatio="xMidYMid slice"
    >
      <defs>
        <linearGradient id={`wave-blue-${variant}`} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#1A73E8" stopOpacity="0.85" />
          <stop offset="100%" stopColor="#2BC48A" stopOpacity="0.65" />
        </linearGradient>
        <linearGradient id={`wave-green-${variant}`} x1="0%" y1="100%" x2="100%" y2="0%">
          <stop offset="0%" stopColor="#2BC48A" stopOpacity="0.5" />
          <stop offset="100%" stopColor="#1A73E8" stopOpacity="0.2" />
        </linearGradient>
      </defs>

      <path
        d="M-20 155 C 55 85, 130 195, 215 110 C 280 45, 330 85, 385 45 L 385 240 L -20 240 Z"
        fill={`url(#wave-green-${variant})`}
      />
      <path
        d="M-10 185 C 75 110, 155 180, 235 125 C 295 85, 335 115, 385 75"
        stroke={`url(#wave-blue-${variant})`}
        strokeWidth="3"
        strokeLinecap="round"
      />
      <path
        d="M15 205 C 95 140, 175 195, 255 145 C 310 110, 345 130, 385 100"
        stroke="#2BC48A"
        strokeOpacity="0.55"
        strokeWidth="2"
        strokeLinecap="round"
      />
      <circle cx="235" cy="125" r="4" fill="#2BC48A" />
      <circle cx="135" cy="145" r="3" fill="#1A73E8" />
    </svg>
  );
}
