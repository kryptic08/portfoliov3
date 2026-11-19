"use client";

import React from "react";
import { cn } from "@/lib/utils";

/**
 * Splits a single line of label text into per-character staggered slots that execute a
 * synchronized vertical text-shadow rollover (`-1.25em`, `0.62s cubic-bezier(0.65, 0.05, 0, 1)`)
 * when an ancestor `.ln-trigger` is hovered or keyboard-focused.
 */
export function LnRolloverText({
  text,
  className,
}: {
  text: string;
  className?: string;
}) {
  return (
    <span className={cn("ln-text-hover", className)} aria-label={text}>
      {text.split("").map((char, idx) => (
        <span
          key={`${char}-${idx}`}
          aria-hidden="true"
          className="ln-char"
          style={{ ["--ln-i" as string]: idx }}
        >
          {char === " " ? "\u00A0" : char}
        </span>
      ))}
    </span>
  );
}

/**
 * Two-tier editorial stacked wordmark using the portfolio's existing typography:
 * Instrument Serif italic `KIRBY` stacked over bold condensed `COPE`.
 */
export function LnStackedWordmark({ className }: { className?: string }) {
  return (
    <span
      className={cn(
        "inline-flex flex-col items-stretch select-none uppercase leading-none",
        className,
      )}
    >
      <span className="font-instrument-serif text-[25px] sm:text-[29px] leading-[0.78] tracking-[0.04em] font-normal">
        KIRBY
      </span>
      <span className="font-inter-tight text-[22px] sm:text-[26px] leading-[0.82] tracking-[0.11em] font-black">
        COPE
      </span>
    </span>
  );
}

/**
 * Topographic contour texture evocative of Mt. Mayon & Bicol elevation lines.
 */
export function LnTopographyPattern({
  stroke = "#1e293b",
  className,
}: {
  stroke?: string;
  className?: string;
}) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 1200 800"
      preserveAspectRatio="xMidYMid slice"
      className={cn("pointer-events-none select-none", className)}
    >
      <g fill="none" stroke={stroke} strokeWidth="1.25" opacity="0.65">
        <path d="M-80 140 C 180 60, 320 260, 560 190 C 810 115, 960 20, 1280 130" />
        <path d="M-60 250 C 210 150, 360 360, 620 280 C 880 195, 1020 95, 1290 220" />
        <path d="M-100 390 C 160 290, 350 470, 650 385 C 940 300, 1060 210, 1320 340" />
        <path d="M-90 540 C 190 450, 380 610, 690 515 C 980 425, 1110 340, 1340 480" />
        <path d="M-70 690 C 220 590, 410 730, 740 645 C 1020 570, 1150 485, 1350 610" />
        <path d="M220 840 C 260 660, 390 540, 560 580 C 730 620, 780 760, 740 860" />
        <path d="M840 -60 C 780 120, 920 270, 1120 230 C 1220 210, 1270 120, 1240 -50" />
      </g>
    </svg>
  );
}
