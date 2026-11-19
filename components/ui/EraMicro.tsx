"use client";

import React, { useId, useState } from "react";
import Link from "next/link";
import {
  motion,
  MotionValue,
  useTransform,
  AnimatePresence,
} from "framer-motion";
import { cn } from "@/lib/utils";
import { useTheme } from "@/context/ThemeProvider";

/**
 * Dual-layer vertical rollover text micro-interaction (Era Residence nav & CTA links).
 * Requires an ancestor with `group` or direct hover on `.era-rollover`.
 */
export function RolloverText({
  children,
  className,
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <span className={cn("era-rollover", className)}>
      <span className="era-rollover__track">
        <span className="inline-block">{children}</span>
        <span aria-hidden="true" className="era-rollover__clone">
          {children}
        </span>
      </span>
    </span>
  );
}

interface FillRiseButtonProps {
  children: React.ReactNode;
  href?: string;
  onClick?: () => void;
  target?: string;
  rel?: string;
  download?: string | boolean;
  className?: string;
  variant?: "dark" | "light" | "crimson" | "emerald" | "outline";
  size?: "sm" | "md" | "lg";
  trailingIcon?: React.ReactNode;
  ariaLabel?: string;
}

/**
 * Era-inspired pill/chamfered action button whose curved fill rises from bottom-up
 * (`border-radius: 100%` -> `0%`) while the label executes a synchronized vertical rollover.
 */
export function FillRiseButton({
  children,
  href,
  onClick,
  target,
  rel,
  download,
  className,
  variant = "crimson",
  size = "md",
  trailingIcon,
  ariaLabel,
}: FillRiseButtonProps) {
  const { theme } = useTheme();
  const isDark = theme === "dark";

  const sizeStyles = {
    sm: "px-3.5 py-1.5 text-[10px] tracking-[0.18em]",
    md: "px-5 py-2.5 text-[11px] tracking-[0.2em]",
    lg: "px-7 py-3.5 text-xs tracking-[0.22em]",
  }[size];

  const crimsonPalette = {
    base: isDark
      ? "border-transparent text-white bg-[#C1121F] hover:text-[#001427] hover:border-white"
      : "border-transparent text-white bg-[#C1121F] hover:text-white hover:border-[#001427]",
    fill: isDark ? "bg-white" : "bg-[#001427]",
  };

  const palette = {
    crimson: crimsonPalette,
    emerald: crimsonPalette,
    dark: {
      base: "border-white/20 text-white bg-[#001427]/90 hover:text-[#001427] hover:border-white",
      fill: "bg-white",
    },
    light: {
      base: "border-[#001427]/20 text-[#001427] bg-white/95 hover:text-white hover:border-[#001427]",
      fill: "bg-[#001427]",
    },
    outline: {
      base: isDark
        ? "border-white/20 text-white bg-transparent hover:text-[#001427] hover:border-white"
        : "border-[#001427]/25 text-[#001427] bg-transparent hover:text-white hover:border-[#001427]",
      fill: isDark ? "bg-white" : "bg-[#001427]",
    },
  }[variant];

  const innerContent = (
    <>
      <span aria-hidden="true" className={cn("era-fill-btn__bg", palette.fill)} />
      <span className="relative z-10 inline-flex items-center gap-2 font-mono font-semibold uppercase">
        <RolloverText>{children}</RolloverText>
        {trailingIcon && (
          <span className="inline-flex transition-transform duration-500 ease-[cubic-bezier(0.25,1,0.5,1)] group-hover:translate-x-0.5 group-hover:-translate-y-0.5">
            {trailingIcon}
          </span>
        )}
      </span>
    </>
  );

  const sharedClass = cn(
    "era-fill-btn group inline-flex w-fit items-center justify-center rounded-full border backdrop-blur-md transition-colors duration-500 cursor-pointer select-none",
    sizeStyles,
    palette.base,
    className,
  );

  if (href) {
    const isExternalOrFile =
      Boolean(download) ||
      target === "_blank" ||
      href.startsWith("http") ||
      href.startsWith("mailto:") ||
      href.endsWith(".pdf");

    if (isExternalOrFile) {
      return (
        <a
          href={href}
          target={target}
          rel={rel}
          download={download === true ? "" : download || undefined}
          onClick={onClick}
          aria-label={ariaLabel}
          className={sharedClass}
        >
          {innerContent}
        </a>
      );
    }

    return (
      <Link href={href} onClick={onClick} aria-label={ariaLabel} className={sharedClass}>
        {innerContent}
      </Link>
    );
  }

  return (
    <button type="button" onClick={onClick} aria-label={ariaLabel} className={sharedClass}>
      {innerContent}
    </button>
  );
}

interface HotspotPinProps {
  x: string;
  y: string;
  eyebrow: string;
  title: string;
  description: string;
  align?: "left" | "right";
  className?: string;
}

/**
 * Interactive architectural hotspot pin (`[hover-pin]`) with concentric ripple rings,
 * rotating cross reticle, and chamfered floating tooltip card.
 */
export function HotspotPin({
  x,
  y,
  eyebrow,
  title,
  description,
  align = "right",
  className,
}: HotspotPinProps) {
  const [open, setOpen] = useState(false);

  return (
    <div
      className={cn("pointer-events-auto absolute z-40", className)}
      style={{ left: x, top: y }}
      onMouseEnter={() => setOpen(true)}
      onMouseLeave={() => setOpen(false)}
    >
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        onFocus={() => setOpen(true)}
        onBlur={() => setOpen(false)}
        aria-expanded={open}
        aria-label={`${title}: ${description}`}
        className="group relative flex h-8 w-8 -translate-x-1/2 -translate-y-1/2 cursor-pointer items-center justify-center rounded-full focus:outline-none"
      >
        <span
          aria-hidden="true"
          className="era-pin-ring absolute inset-0 rounded-full border border-white/65"
        />
        <span
          aria-hidden="true"
          className={cn(
            "relative flex items-center justify-center rounded-full border border-white/80 bg-white/15 backdrop-blur-sm transition-all duration-500 ease-[cubic-bezier(0.76,0,0.24,1)]",
            open ? "h-8 w-8 bg-white/90" : "h-3.5 w-3.5 group-hover:h-7 group-hover:w-7",
          )}
        >
          <span
            className={cn(
              "block h-1.5 w-1.5 rounded-full transition-all duration-500",
              open ? "scale-125 bg-slate-900" : "bg-white",
            )}
          />
        </span>
      </button>

      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, scale: 0.78, y: 6 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.82, y: 4 }}
            transition={{ duration: 0.38, ease: [0.25, 1, 0.5, 1] }}
            className={cn(
              "era-chamfer-sm pointer-events-none absolute top-4 w-56 sm:w-64 bg-[#f5f4ef]/95 dark:bg-[#0d1424]/95 p-4 text-left shadow-[0_14px_34px_rgba(2,6,23,0.24)] border border-slate-900/10 dark:border-white/15 backdrop-blur-md",
              align === "left" ? "right-4 origin-top-right" : "left-4 origin-top-left",
            )}
          >
            <p className="font-mono text-[9px] uppercase tracking-[0.24em] text-slate-500 dark:text-sky-300/80">
              {eyebrow}
            </p>
            <h4 className="mt-1 font-instrument-serif text-xl leading-none text-slate-900 dark:text-[#F7F7EE]">
              {title}
            </h4>
            <p className="mt-2 font-instrument-sans text-[11px] leading-relaxed text-slate-700 dark:text-slate-300">
              {description}
            </p>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

interface CurvedArcHeaderProps {
  arcText: string;
  leftTag: string;
  rightTag: string;
  caption?: string;
  className?: string;
  showHairline?: boolean;
}

/**
 * Curved SVG arc header + twin flanked metadata + central vertical hairline
 * inspired by Era Residence's architectural arch transitions.
 */
export function CurvedArcHeader({
  arcText,
  leftTag,
  rightTag,
  caption,
  className,
  showHairline = true,
}: CurvedArcHeaderProps) {
  const uid = useId().replace(/[^a-zA-Z0-9_-]/g, "");
  const pathId = `era-arc-${uid}`;

  return (
    <div className={cn("flex flex-col items-center text-center select-none", className)}>
      <svg
        viewBox="0 0 420 96"
        className="w-[260px] sm:w-[340px] md:w-[400px] overflow-visible"
        aria-hidden="true"
      >
        <defs>
          <path id={pathId} d="M 30 88 Q 210 10 390 88" fill="none" />
        </defs>
        <text
          fill="currentColor"
          className="font-instrument-serif uppercase tracking-[0.24em] text-[13px] sm:text-[14px]"
        >
          <textPath href={`#${pathId}`} startOffset="50%" textAnchor="middle">
            {arcText}
          </textPath>
        </text>
      </svg>

      <div className="-mt-3 flex items-center justify-center gap-4 sm:gap-7 font-mono text-[9px] sm:text-[10px] uppercase tracking-[0.26em] opacity-80">
        <span>{leftTag}</span>
        <span
          aria-hidden="true"
          className="inline-block h-2.5 w-2.5 rotate-45 border border-current opacity-65"
        />
        <span>{rightTag}</span>
      </div>

      {showHairline && (
        <div
          aria-hidden="true"
          className="my-5 h-12 sm:h-16 w-px bg-current opacity-30"
        />
      )}

      {caption && (
        <p className="max-w-xs font-mono text-[9px] sm:text-[10px] uppercase tracking-[0.22em] leading-relaxed opacity-75">
          {caption}
        </p>
      )}
    </div>
  );
}

interface ArchTransitionCurtainProps {
  progress: MotionValue<number>;
  className?: string;
  bgColor: string;
}

/**
 * Scroll-driven rising architectural arch dome that bridges two full-bleed scenes smoothly.
 */
export function ArchTransitionCurtain({
  progress,
  className,
  bgColor,
}: ArchTransitionCurtainProps) {
  const scaleY = useTransform(progress, [0, 0.75, 1], [1, 0.74, 0], { clamp: true });

  return (
    <motion.div
      aria-hidden="true"
      className={cn("pointer-events-none origin-bottom will-change-transform", className)}
      style={{
        backgroundColor: bgColor,
        borderTopLeftRadius: "50% 80%",
        borderTopRightRadius: "50% 80%",
        scaleY,
      }}
    />
  );
}

export function EditorialStatRule({
  label,
  value,
  subValue,
  className,
}: {
  label: string;
  value: string;
  subValue?: string;
  className?: string;
}) {
  return (
    <div className={cn("flex flex-col gap-1", className)}>
      <span className="font-mono text-[9px] sm:text-[10px] uppercase tracking-[0.24em] opacity-60">
        {label}
      </span>
      <div className="flex items-baseline gap-2">
        <span className="font-instrument-serif text-2xl sm:text-3xl leading-none tracking-tight">
          {value}
        </span>
        {subValue && (
          <span className="font-mono text-[10px] uppercase tracking-[0.2em] opacity-70">
            {subValue}
          </span>
        )}
      </div>
    </div>
  );
}

/**
 * Outward-opening dual semi-circle arrow tip (`──⋗` / sculpted architectural prong)
 * where both arcs bow inward tangent to the shaft point and flare outward away from the axis.
 */
function OutwardSemiCircleTip({
  direction,
  size = 16,
}: {
  direction: "right" | "left" | "down" | "up";
  size?: number;
}) {
  const rotateDeg =
    direction === "right"
      ? 0
      : direction === "down"
        ? 90
        : direction === "left"
          ? 180
          : -90;

  return (
    <svg
      width={size}
      height={Math.round(size * 1.375)}
      viewBox="0 0 16 22"
      fill="none"
      aria-hidden="true"
      className="shrink-0 overflow-visible"
      style={{ transform: `rotate(${rotateDeg}deg)` }}
    >
      <line x1="0" y1="11" x2="14" y2="11" stroke="currentColor" strokeWidth="1" />
      <path
        d="M 5 3 A 7 7 0 0 0 14 11"
        stroke="currentColor"
        strokeWidth="1"
        strokeLinecap="round"
      />
      <path
        d="M 5 19 A 7 7 0 0 1 14 11"
        stroke="currentColor"
        strokeWidth="1"
        strokeLinecap="round"
      />
    </svg>
  );
}

interface SvgArrowLineProps {
  direction?: "right" | "left" | "up" | "down" | "both-x" | "both-y";
  className?: string;
  tipSize?: number;
}

/**
 * Responsive 1px architectural hairline with outward-opening dual semi-circle arrow ends.
 * Never squashes or distorts the circular arcs when flexing horizontally or vertically.
 */
export function SvgArrowLine({
  direction = "right",
  className,
  tipSize = 15,
}: SvgArrowLineProps) {
  const isVertical = direction === "up" || direction === "down" || direction === "both-y";

  if (isVertical) {
    return (
      <div
        aria-hidden="true"
        className={cn("inline-flex flex-col items-center justify-center", className)}
      >
        {(direction === "up" || direction === "both-y") && (
          <OutwardSemiCircleTip direction="up" size={tipSize} />
        )}
        <span className="w-px flex-1 min-h-[24px] bg-current opacity-85" />
        {(direction === "down" || direction === "both-y") && (
          <OutwardSemiCircleTip direction="down" size={tipSize} />
        )}
      </div>
    );
  }

  return (
    <div
      aria-hidden="true"
      className={cn("inline-flex items-center justify-center", className)}
    >
      {(direction === "left" || direction === "both-x") && (
        <OutwardSemiCircleTip direction="left" size={tipSize} />
      )}
      <span className="h-px flex-1 min-w-[24px] bg-current opacity-85" />
      {(direction === "right" || direction === "both-x") && (
        <OutwardSemiCircleTip direction="right" size={tipSize} />
      )}
    </div>
  );
}

interface SvgSemiCircleFrameProps {
  variant?: "arch-top" | "arch-bottom" | "side-arcs" | "corner-lines";
  className?: string;
  children?: React.ReactNode;
}

/**
 * Lightweight 1px SVG semi-circle & hairline architectural frame (zero blur/clip-path overhead).
 */
export function SvgSemiCircleFrame({
  variant = "arch-top",
  className,
  children,
}: SvgSemiCircleFrameProps) {
  if (variant === "arch-top") {
    return (
      <div className={cn("relative", className)}>
        <svg
          aria-hidden="true"
          viewBox="0 0 360 92"
          fill="none"
          className="pointer-events-none mx-auto block w-[220px] sm:w-[320px] md:w-[380px] overflow-visible"
        >
          <path
            d="M 24 88 A 156 80 0 0 1 336 88"
            stroke="currentColor"
            strokeOpacity="0.45"
            strokeWidth="1"
          />
          <line x1="12" y1="88" x2="40" y2="88" stroke="currentColor" strokeOpacity="0.4" strokeWidth="1" />
          <line x1="320" y1="88" x2="348" y2="88" stroke="currentColor" strokeOpacity="0.4" strokeWidth="1" />
          <circle cx="180" cy="8" r="2.2" stroke="currentColor" strokeOpacity="0.6" strokeWidth="1" />
        </svg>
        {children}
      </div>
    );
  }

  if (variant === "arch-bottom") {
    return (
      <div className={cn("relative", className)}>
        {children}
        <svg
          aria-hidden="true"
          viewBox="0 0 360 64"
          fill="none"
          className="pointer-events-none mx-auto mt-2 block w-[210px] sm:w-[300px] overflow-visible"
        >
          <path
            d="M 24 8 A 156 52 0 0 0 336 8"
            stroke="currentColor"
            strokeOpacity="0.4"
            strokeWidth="1"
          />
          <circle cx="180" cy="60" r="2" fill="currentColor" fillOpacity="0.5" />
        </svg>
      </div>
    );
  }

  if (variant === "side-arcs") {
    return (
      <div className={cn("relative px-4 sm:px-7 py-3", className)}>
        <svg
          aria-hidden="true"
          viewBox="0 0 24 120"
          fill="none"
          className="pointer-events-none absolute left-0 top-1/2 h-[88%] w-4 -translate-y-1/2 overflow-visible"
        >
          <path
            d="M 20 8 A 32 52 0 0 0 20 112"
            stroke="currentColor"
            strokeOpacity="0.45"
            strokeWidth="1"
          />
        </svg>
        <svg
          aria-hidden="true"
          viewBox="0 0 24 120"
          fill="none"
          className="pointer-events-none absolute right-0 top-1/2 h-[88%] w-4 -translate-y-1/2 overflow-visible"
        >
          <path
            d="M 4 8 A 32 52 0 0 1 4 112"
            stroke="currentColor"
            strokeOpacity="0.45"
            strokeWidth="1"
          />
        </svg>
        {children}
      </div>
    );
  }

  return (
    <div className={cn("relative p-3 sm:p-4", className)}>
      <span
        aria-hidden="true"
        className="pointer-events-none absolute left-0 top-0 h-4 w-4 border-l border-t border-current opacity-45"
      />
      <span
        aria-hidden="true"
        className="pointer-events-none absolute right-0 top-0 h-4 w-4 border-r border-t border-current opacity-45"
      />
      <span
        aria-hidden="true"
        className="pointer-events-none absolute bottom-0 left-0 h-4 w-4 border-b border-l border-current opacity-45"
      />
      <span
        aria-hidden="true"
        className="pointer-events-none absolute bottom-0 right-0 h-4 w-4 border-b border-r border-current opacity-45"
      />
      {children}
    </div>
  );
}
