"use client";

import React, { useEffect, useId, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { usePathname } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import { ArrowUpRight, Moon, Sun, Volume2, VolumeX } from "lucide-react";
import {
  LnRolloverText,
  LnTopographyPattern,
} from "@/components/home/LnBrandPrimitives";
import { useTheme } from "@/context/ThemeProvider";
import { useSound } from "@/hooks/useSound";
import { cn } from "@/lib/utils";

const LN_EASE: [number, number, number, number] = [0.65, 0.05, 0, 1];

interface OverlayNavItem {
  index: string;
  label: string;
  href: string;
  image: string;
  caption: string;
  width: number;
  height: number;
}

interface StickerCollageSlot {
  /** Index into OVERLAY_ITEMS (1..3 for stickers) */
  itemIdx: number;
  className: string;
  restRotate: number;
  hoverRotate: number;
  baseZ: number;
  needsTornClip?: boolean;
}

const OVERLAY_ITEMS: OverlayNavItem[] = [
  {
    index: "01",
    label: "Home",
    href: "/",
    image: "/b1.webp",
    caption: "Introduction",
    width: 400,
    height: 340,
  },
  {
    index: "02",
    label: "Projects",
    href: "/projects",
    image: "/stickers/project-sticker.webp",
    caption: "Selected Works",
    width: 1920,
    height: 553,
  },
  {
    index: "03",
    label: "Certificates",
    href: "/certificates",
    image: "/stickers/certificate-sticker.webp",
    caption: "Credentials",
    width: 1920,
    height: 606,
  },
  {
    index: "04",
    label: "Blog",
    href: "https://blog.kirbycope.com",
    image: "/stickers/blog-sticker.webp",
    caption: "Journal & Notes",
    width: 1920,
    height: 606,
  },
];

const STICKER_COLLAGE_SLOTS: StickerCollageSlot[] = [
  {
    itemIdx: 1,
    className: "left-[-4%] top-[56%] w-[56%]",
    restRotate: -6,
    hoverRotate: -2.5,
    baseZ: 22,
    needsTornClip: true,
  },
  {
    itemIdx: 2,
    className: "left-[47%] top-[55%] w-[57%]",
    restRotate: 5.5,
    hoverRotate: 2,
    baseZ: 20,
  },
  {
    itemIdx: 3,
    className: "left-[15.5%] top-[72%] w-[64%]",
    restRotate: -2.2,
    hoverRotate: 0,
    baseZ: 24,
  },
];

const SOCIAL_LINKS = [
  { label: "GitHub", href: "https://github.com/kryptic08", external: true },
  {
    label: "Facebook",
    href: "https://www.facebook.com/kirby.cope.37",
    external: true,
  },
  { label: "Blog", href: "https://blog.kirbycope.com", external: true },
  { label: "Resume", href: "/Kirby_O._Cope-Resume.pdf", external: true },
] as const;

export interface EraNavbarProps {
  activeSectionId?: string;
}

const scrollToTarget = (hash: string) => {
  const id = decodeURIComponent(hash.slice(1));
  const el =
    document.getElementById(id) ??
    (id === "tech" ? document.getElementById("tech-stack") : null);
  if (!el) return;
  el.scrollIntoView({ behavior: "smooth", block: "start" });
};

/** Clean architectural wavy strikethrough drawn horizontally across active route */
function ActiveWavyStrike() {
  return (
    <motion.svg
      aria-hidden="true"
      viewBox="0 0 412 26"
      fill="none"
      className="pointer-events-none absolute left-[-4%] top-1/2 h-[22px] w-[108%] -translate-y-1/2 text-[#001427] dark:text-white"
    >
      <motion.path
        d="M4 13 C 62 3, 108 23, 168 13 C 228 3, 274 23, 334 13 C 368 7, 392 14, 408 13"
        stroke="currentColor"
        strokeWidth="4.5"
        strokeLinecap="round"
        initial={{ pathLength: 0, opacity: 0.45 }}
        animate={{ pathLength: 1, opacity: 0.85 }}
        transition={{ duration: 0.7, delay: 0.18, ease: LN_EASE }}
      />
    </motion.svg>
  );
}

/**
 * Architectural Segmented Theme Toggle Key designed to match the exact 42px height,
 * 8px radius, and 1.5px border geometry of the navbar controls.
 */
function ArchitecturalThemeToggle({ isLightInk }: { isLightInk: boolean }) {
  const { theme, toggleTheme } = useTheme();
  const { play } = useSound();
  const isDark = theme === "dark";

  return (
    <button
      type="button"
      onClick={() => {
        play("button-click");
        toggleTheme();
      }}
      aria-label={`Switch to ${isDark ? "light" : "dark"} theme`}
      title={`Switch to ${isDark ? "light" : "dark"} mode`}
      className={cn(
        "relative flex h-[42px] w-[76px] items-center justify-between rounded-[8px] border p-[3px] cursor-pointer outline-none",
        "transition-colors duration-[400ms] ease-[cubic-bezier(0.65,0.05,0,1)]",
        "focus-visible:ring-2 focus-visible:ring-[#001427] dark:focus-visible:ring-white",
        isLightInk
          ? "bg-[#061D33]/92 border-white/15 text-[#F5F7FA] hover:border-white/35"
          : "bg-white/95 border-[#001427]/15 text-[#001427] hover:border-[#001427]/35",
      )}
    >
      {/* Sliding Architectural Active Block (Clean Midnight / White) */}
      <motion.span
        layout
        transition={{ type: "spring", stiffness: 420, damping: 32 }}
        className={cn(
          "pointer-events-none absolute top-[3px] bottom-[3px] w-[33px] rounded-[5px]",
          isDark
            ? "left-[37px] bg-white"
            : "left-[3px] bg-[#001427]",
        )}
      />

      <span
        className={cn(
          "relative z-10 flex h-full w-[33px] items-center justify-center transition-colors duration-300",
          !isDark ? "text-white" : "text-white/55",
        )}
      >
        <Sun className="h-3.5 w-3.5 stroke-[2.2]" />
      </span>

      <span
        className={cn(
          "relative z-10 flex h-full w-[33px] items-center justify-center transition-colors duration-300",
          isDark ? "text-[#001427]" : "text-[#001427]/55",
        )}
      >
        <Moon className="h-3.5 w-3.5 stroke-[2.2]" />
      </span>
    </button>
  );
}

/**
 * Compact 42x42px single-key theme toggle for narrow mobile viewports (<640px) so center emblem remains unobstructed.
 */
function CompactThemeToggle({ isLightInk }: { isLightInk: boolean }) {
  const { theme, toggleTheme } = useTheme();
  const { play } = useSound();
  const isDark = theme === "dark";

  return (
    <button
      type="button"
      onClick={() => {
        play("button-click");
        toggleTheme();
      }}
      aria-label={`Switch to ${isDark ? "light" : "dark"} theme`}
      title={`Switch to ${isDark ? "light" : "dark"} mode`}
      className={cn(
        "group relative flex h-[42px] w-[42px] items-center justify-center rounded-[8px] border cursor-pointer outline-none",
        "transition-colors duration-[400ms] ease-[cubic-bezier(0.65,0.05,0,1)]",
        "focus-visible:ring-2 focus-visible:ring-[#001427] dark:focus-visible:ring-white",
        isLightInk
          ? "bg-[#061D33]/92 border-white/15 text-[#F5F7FA] hover:bg-white hover:border-white hover:text-[#001427]"
          : "bg-white/95 border-[#001427]/15 text-[#001427] hover:bg-[#001427] hover:border-[#001427] hover:text-white",
      )}
    >
      {isDark ? (
        <Sun className="h-4 w-4 stroke-[2.1] transition-colors" />
      ) : (
        <Moon className="h-4 w-4 stroke-[2.1] transition-colors" />
      )}
    </button>
  );
}

/**
 * Architectural Audio Toggle Key matching the 42x42px 8px-radius bordered square geometry.
 */
function ArchitecturalSoundToggle({ isLightInk }: { isLightInk: boolean }) {
  const { isEnabled, toggleSound, play } = useSound();

  return (
    <button
      type="button"
      onClick={() => {
        play("button-click");
        toggleSound();
      }}
      aria-label={isEnabled ? "Mute all audio" : "Enable all audio"}
      title={isEnabled ? "Mute audio" : "Enable audio"}
      className={cn(
        "group relative flex h-[42px] w-[42px] items-center justify-center rounded-[8px] border cursor-pointer outline-none",
        "transition-colors duration-[400ms] ease-[cubic-bezier(0.65,0.05,0,1)]",
        "focus-visible:ring-2 focus-visible:ring-[#001427] dark:focus-visible:ring-white",
        isLightInk
          ? "bg-[#061D33]/92 border-white/15 text-[#F5F7FA] hover:bg-white hover:border-white hover:text-[#001427]"
          : "bg-white/95 border-[#001427]/15 text-[#001427] hover:bg-[#001427] hover:border-[#001427] hover:text-white",
      )}
    >
      {isEnabled ? (
        <Volume2 className="h-4 w-4 stroke-[2.1] transition-colors" />
      ) : (
        <VolumeX className="h-4 w-4 stroke-[2] opacity-55 group-hover:opacity-100" />
      )}
    </button>
  );
}

export function EraNavbar({ activeSectionId: _activeSectionId = "hero" }: EraNavbarProps) {
  const pathname = usePathname();
  const rawClipId = useId();
  const projectStickerClipId = `project-sticker-torn-${rawClipId.replace(/[^a-zA-Z0-9_-]/g, "")}`;
  const { theme } = useTheme();
  const { play } = useSound();
  const isDarkTheme = theme === "dark";

  const [mounted, setMounted] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [isScrolled, setIsScrolled] = useState(false);
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    let raf = 0;
    const syncScroll = () => {
      raf = 0;
      setIsScrolled(window.scrollY > 40);
    };
    const onScroll = () => {
      if (!raf) raf = requestAnimationFrame(syncScroll);
    };
    syncScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      window.removeEventListener("scroll", onScroll);
      cancelAnimationFrame(raf);
    };
  }, []);

  useEffect(() => {
    if (!menuOpen) return;
    const preventScroll = (e: Event) => {
      e.preventDefault();
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.stopPropagation();
        setMenuOpen(false);
      }
    };
    window.addEventListener("wheel", preventScroll, { passive: false });
    window.addEventListener("touchmove", preventScroll, { passive: false });
    window.addEventListener("keydown", onKeyDown);
    return () => {
      window.removeEventListener("wheel", preventScroll);
      window.removeEventListener("touchmove", preventScroll);
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [menuOpen]);

  // Respect active color theme consistently across header bar, controls, and fullscreen menu overlay
  const isLightInk = isDarkTheme;

  const activeNavIndex =
    pathname?.startsWith("/projects")
      ? 1
      : pathname?.startsWith("/certificates")
        ? 2
        : pathname === "/"
          ? 0
          : -1;

  const highlightedCardIdx =
    hoveredIdx !== null ? hoveredIdx : activeNavIndex >= 0 ? activeNavIndex : 0;

  const handleLinkClick = (
    e: React.MouseEvent<HTMLAnchorElement>,
    href: string,
  ) => {
    play("button-click");
    setMenuOpen(false);
    if (href === "/" && pathname === "/") {
      e.preventDefault();
      requestAnimationFrame(() => {
        if (document.getElementById("hero")) {
          scrollToTarget("#hero");
        } else {
          window.scrollTo({ top: 0, behavior: "smooth" });
        }
      });
      return;
    }
    if (href.startsWith("#")) {
      e.preventDefault();
      requestAnimationFrame(() => scrollToTarget(href));
    }
  };

  if (!mounted) return null;

  return (
    <>
      {/* Pinned Top Header Bar */}
      <header
        data-nav-wrap=""
        data-nav-theme={isLightInk ? "light" : "dark"}
        className="fixed inset-x-0 top-0 z-[9990] pointer-events-none select-none isolate"
        style={{
          transform: "translate3d(0,0,0)",
          WebkitTransform: "translate3d(0,0,0)",
          backfaceVisibility: "hidden",
          WebkitBackfaceVisibility: "hidden",
        }}
      >
        {/* Feathered-bottom theme-aware frosted sky-mist apron */}
        <div
          aria-hidden="true"
          className={cn(
            "pointer-events-none absolute inset-x-0 top-0 h-[112px] sm:h-[126px] [@media(max-height:520px)]:h-[86px] transition-opacity duration-300",
            menuOpen ? "opacity-0" : "opacity-100",
          )}
          style={{
            backdropFilter: "blur(14px)",
            WebkitBackdropFilter: "blur(14px)",
            background: isDarkTheme
              ? isScrolled
                ? "linear-gradient(to bottom, rgba(0,20,39,0.94) 0%, rgba(0,20,39,0.70) 52%, rgba(0,20,39,0.24) 78%, rgba(0,20,39,0) 100%)"
                : "linear-gradient(to bottom, rgba(0,20,39,0.78) 0%, rgba(0,20,39,0.46) 52%, rgba(0,20,39,0.14) 78%, rgba(0,20,39,0) 100%)"
              : isScrolled
                ? "linear-gradient(to bottom, rgba(244,247,250,0.94) 0%, rgba(244,247,250,0.70) 52%, rgba(244,247,250,0.24) 78%, rgba(244,247,250,0) 100%)"
                : "linear-gradient(to bottom, rgba(244,247,250,0.78) 0%, rgba(244,247,250,0.48) 52%, rgba(244,247,250,0.16) 78%, rgba(244,247,250,0) 100%)",
            maskImage:
              "linear-gradient(to bottom, rgba(0,0,0,1) 0%, rgba(0,0,0,1) 46%, rgba(0,0,0,0.68) 68%, rgba(0,0,0,0.24) 86%, rgba(0,0,0,0) 100%)",
            WebkitMaskImage:
              "linear-gradient(to bottom, rgba(0,0,0,1) 0%, rgba(0,0,0,1) 46%, rgba(0,0,0,0.68) 68%, rgba(0,0,0,0.24) 86%, rgba(0,0,0,0) 100%)",
          }}
        />

        <div className="relative z-10 mx-auto flex h-[76px] sm:h-[86px] [@media(max-height:520px)]:h-[58px] w-full items-center justify-between px-4 sm:px-7">
          {/* Desktop Left Zone: Kirby Cope SVG Wordmark Logo */}
          <div
            data-nav-group="brand"
            className="pointer-events-auto hidden md:flex items-center origin-top-left transition-transform duration-[750ms] ease-[cubic-bezier(0.65,0.05,0,1)]"
            style={{
              transform: isScrolled || menuOpen ? "scale(0.95)" : "scale(1.06)",
            }}
          >
            <Link
              href="/"
              aria-label="Kirby Cope — Home"
              onClick={(e) => handleLinkClick(e, "/")}
              className="group inline-flex items-center outline-none focus-visible:ring-2 focus-visible:ring-[#001427] dark:focus-visible:ring-white rounded-md py-1"
            >
              <Image
                src="/kirby-cope-logo.svg"
                alt="Kirby Cope"
                width={140}
                height={44}
                priority
                className={cn(
                  "h-[30px] lg:h-[34px] w-auto object-contain transition-all duration-500 group-hover:opacity-80",
                  isLightInk ? "brightness-0 invert" : "brightness-0",
                )}
              />
            </Link>
          </div>

          {/* Mobile Left Zone: Contrasting #C1121F Crimson Contact Action Key */}
          <div
            data-nav-group="mobile-cta"
            className="pointer-events-auto flex md:hidden items-center"
          >
            <a
              href="mailto:coding@kirbycope.com"
              onClick={() => play("button-click")}
              className={cn(
                "ln-trigger inline-flex h-[42px] items-center gap-1.5 rounded-[8px] px-3.5 font-inter-tight text-[11px] font-black uppercase tracking-[0.12em] transition-all duration-200 active:scale-95 outline-none focus-visible:ring-2 focus-visible:ring-[#001427] dark:focus-visible:ring-white shadow-sm",
                isLightInk
                  ? "bg-[#C1121F] text-white hover:bg-[#D61A28]"
                  : "bg-[#C1121F] text-white hover:bg-[#9E0E19]",
              )}
            >
              <LnRolloverText text="CONTACT" />
              <ArrowUpRight className="h-3.5 w-3.5" />
            </a>
          </div>

          {/* Center Emblem (`/kirby-icon-logo.svg`) — cleanly proportioned */}
          <div
            data-nav-group="center-logo"
            className="pointer-events-auto absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 flex items-center justify-center"
          >
            <Link
              href="/"
              aria-label="Kirby Cope Emblem"
              onClick={(e) => handleLinkClick(e, "/")}
              className="group p-1.5 outline-none focus-visible:ring-2 focus-visible:ring-[#001427] dark:focus-visible:ring-white rounded-md transition-colors duration-300"
            >
              <Image
                src="/kirby-icon-logo.svg"
                alt="Kirby Cope"
                width={26}
                height={26}
                priority
                className={cn(
                  "h-[22px] w-[22px] sm:h-[26px] sm:w-[26px] object-contain transition-all duration-500 group-hover:scale-110",
                  isLightInk ? "brightness-0 invert" : "brightness-0",
                )}
              />
            </Link>
          </div>

          {/* Right Zone: Cohesive Architectural Keys (Sound, Theme, Contact, Menu) */}
          <div
            data-nav-group="btns"
            className="pointer-events-auto flex items-center gap-2 origin-top-right transition-transform duration-[750ms] ease-[cubic-bezier(0.65,0.05,0,1)]"
            style={{
              transform: isScrolled || menuOpen ? "scale(0.96)" : "scale(1.04)",
            }}
          >
            <div className="hidden md:flex items-center">
              <ArchitecturalSoundToggle isLightInk={isLightInk} />
            </div>

            <div className="flex sm:hidden items-center">
              <CompactThemeToggle isLightInk={isLightInk} />
            </div>

            <div className="hidden sm:flex items-center">
              <ArchitecturalThemeToggle isLightInk={isLightInk} />
            </div>

            {/* Desktop Primary CTA Key (`CONTACT`) — Restrained Crimson Red */}
            <a
              href="mailto:coding@kirbycope.com"
              onClick={() => play("button-click")}
              className={cn(
                "ln-trigger hidden md:inline-flex h-[42px] items-center gap-1.5 rounded-[8px] px-4 font-inter-tight text-xs font-black uppercase tracking-[0.12em] transition-all duration-300 active:scale-95 outline-none focus-visible:ring-2 focus-visible:ring-[#001427] dark:focus-visible:ring-white shadow-sm",
                isLightInk
                  ? "bg-[#C1121F] text-white hover:bg-[#D61A28]"
                  : "bg-[#C1121F] text-white hover:bg-[#9E0E19]",
              )}
            >
              <LnRolloverText text="CONTACT" />
              <ArrowUpRight className="h-3.5 w-3.5" />
            </a>

            {/* Architectural Menu Key with Asymmetric Staggered Bars -> X */}
            <button
              type="button"
              onClick={() => {
                play("button-click");
                setMenuOpen((prev) => !prev);
              }}
              aria-expanded={menuOpen}
              aria-label={menuOpen ? "Close navigation menu" : "Open navigation menu"}
              title={menuOpen ? "Close menu" : "Open menu"}
              className={cn(
                "group relative flex h-[42px] w-[42px] items-center justify-center rounded-[8px] border cursor-pointer outline-none",
                "transition-colors duration-[400ms] ease-[cubic-bezier(0.65,0.05,0,1)]",
                "focus-visible:ring-2 focus-visible:ring-[#001427] dark:focus-visible:ring-white",
                menuOpen
                  ? isLightInk
                    ? "bg-white border-white text-[#001427]"
                    : "bg-[#001427] border-[#001427] text-white"
                  : isLightInk
                    ? "bg-[#061D33]/92 border-white/15 text-[#F5F7FA] hover:bg-white hover:border-white hover:text-[#001427]"
                    : "bg-white/95 border-[#001427]/15 text-[#001427] hover:bg-[#001427] hover:border-[#001427] hover:text-white",
              )}
            >
              <span
                aria-hidden="true"
                className="relative flex h-4 w-5 flex-col items-center justify-center"
              >
                <span
                  className={cn(
                    "block h-[2px] rounded-full bg-current transition-all duration-300 ease-[cubic-bezier(0.65,0.05,0,1)]",
                    menuOpen
                      ? "w-4 translate-y-[1px] rotate-45"
                      : "w-3.5 translate-x-[3px] -translate-y-[3px] group-hover:w-4 group-hover:translate-x-0",
                  )}
                />
                <span
                  className={cn(
                    "block h-[2px] rounded-full bg-current transition-all duration-300 ease-[cubic-bezier(0.65,0.05,0,1)]",
                    menuOpen
                      ? "w-4 -translate-y-[1px] -rotate-45"
                      : "w-4 -translate-x-[2px] translate-y-[3px] group-hover:translate-x-0",
                  )}
                />
              </span>
            </button>
          </div>
        </div>
      </header>

      {/* Fullscreen Cosmic Topographic Overlay Menu */}
      <AnimatePresence>
        {menuOpen && (
          <motion.div
            key="ln-menu-overlay"
            role="dialog"
            aria-modal="true"
            aria-label="Site navigation"
            initial={{ clipPath: "inset(0% 0% 100% 0%)" }}
            animate={{ clipPath: "inset(0% 0% 0% 0%)" }}
            exit={{ clipPath: "inset(0% 0% 100% 0%)" }}
            transition={{ duration: 0.72, ease: LN_EASE }}
            onMouseLeave={() => setHoveredIdx(null)}
            className={cn(
              "fixed inset-0 z-[9985] flex flex-col justify-between overflow-hidden transition-colors duration-500",
              isDarkTheme
                ? "bg-[#001427] text-[#F5F7FA]"
                : "bg-[#F4F7FA] text-[#001427]",
            )}
          >
            <LnTopographyPattern
              stroke={isDarkTheme ? "#132D46" : "#CBD6E2"}
              className={cn(
                "absolute inset-0 h-full w-full",
                isDarkTheme ? "opacity-40" : "opacity-45",
              )}
            />

            <div className="relative z-10 mx-auto grid h-full w-full max-w-[1440px] grid-cols-1 md:grid-cols-12 items-center px-6 sm:px-10 pt-20 pb-8">
              {/* Left Half: Portrait BG Pic + Overlapping Die-Cut Sticker Collage */}
              <div className="hidden md:flex md:col-span-6 items-center justify-center pr-4 lg:pr-8">
                {/* Subtle torn-paper SVG clip path so the opaque rectangular project sticker matches the torn-edge stickers */}
                <svg
                  width="0"
                  height="0"
                  aria-hidden="true"
                  className="pointer-events-none absolute"
                >
                  <defs>
                    <clipPath
                      id={projectStickerClipId}
                      clipPathUnits="objectBoundingBox"
                    >
                      <path d="M 0.008 0.025 L 0.045 0.012 L 0.088 0.022 L 0.145 0.009 L 0.21 0.018 L 0.275 0.007 L 0.34 0.021 L 0.415 0.009 L 0.485 0.019 L 0.56 0.008 L 0.64 0.017 L 0.72 0.007 L 0.805 0.018 L 0.885 0.008 L 0.955 0.019 L 0.992 0.011 L 0.995 0.14 L 0.988 0.28 L 0.996 0.46 L 0.989 0.64 L 0.995 0.82 L 0.99 0.975 L 0.935 0.988 L 0.865 0.976 L 0.79 0.991 L 0.71 0.979 L 0.63 0.992 L 0.545 0.981 L 0.465 0.993 L 0.385 0.98 L 0.305 0.991 L 0.225 0.977 L 0.145 0.99 L 0.075 0.978 L 0.012 0.989 L 0.005 0.84 L 0.011 0.66 L 0.004 0.48 L 0.012 0.31 L 0.005 0.14 Z" />
                    </clipPath>
                  </defs>
                </svg>

                <div className="relative w-[min(100%,560px,64vh)] aspect-square overflow-visible select-none">
                  {/* Base Layer: Framed BG Pic (Home) */}
                  {(() => {
                    const homeItem = OVERLAY_ITEMS[0];
                    const isHomeHighlighted = highlightedCardIdx === 0;
                    const isStickerHighlighted = highlightedCardIdx > 0;
                    return (
                      <motion.div
                        initial={{ opacity: 0, y: 22, scale: 0.96 }}
                        animate={{ opacity: 1, y: 0, scale: 1 }}
                        exit={{ opacity: 0, y: -12 }}
                        transition={{
                          duration: 0.65,
                          delay: 0.1,
                          ease: LN_EASE,
                        }}
                        style={{ zIndex: 10 }}
                        className="absolute left-[12%] top-[0%] w-[76%] aspect-[400/340]"
                      >
                        <motion.div
                          animate={{
                            scale: isHomeHighlighted ? 1.02 : 1,
                            rotate: isHomeHighlighted ? -0.4 : -1.1,
                          }}
                          transition={{
                            type: "spring",
                            stiffness: 340,
                            damping: 28,
                          }}
                          onMouseEnter={() => setHoveredIdx(0)}
                          onMouseLeave={() => setHoveredIdx(null)}
                          className="relative h-full w-full"
                        >
                          <Link
                            href={homeItem.href}
                            tabIndex={-1}
                            aria-label={homeItem.label}
                            onClick={(e) => handleLinkClick(e, homeItem.href)}
                            className={cn(
                              "group relative block h-full w-full overflow-hidden rounded-[8px] border transition-all duration-500 ease-[cubic-bezier(0.65,0.05,0,1)]",
                              isDarkTheme
                                ? isHomeHighlighted
                                  ? "bg-[#061D33] border-white/40 shadow-[0_24px_56px_rgba(0,0,0,0.75)]"
                                  : "bg-[#061D33] border-white/15 shadow-[0_18px_42px_rgba(0,0,0,0.6)]"
                                : isHomeHighlighted
                                  ? "bg-white border-[#001427]/35 shadow-[0_24px_52px_rgba(0,20,39,0.24)]"
                                  : "bg-white border-[#001427]/15 shadow-[0_16px_38px_rgba(0,20,39,0.16)]",
                            )}
                          >
                            <Image
                              src={homeItem.image}
                              alt={homeItem.label}
                              fill
                              sizes="(min-width: 1024px) 460px, 380px"
                              className={cn(
                                "object-cover object-top transition-all duration-500 ease-[cubic-bezier(0.65,0.05,0,1)]",
                                isStickerHighlighted
                                  ? isDarkTheme
                                    ? "brightness-[0.76] saturate-[0.82]"
                                    : "brightness-[0.88] saturate-[0.85]"
                                  : "brightness-100 saturate-105 scale-[1.02]",
                              )}
                            />
                          </Link>
                        </motion.div>
                      </motion.div>
                    );
                  })()}

                  {/* Overlapping Die-Cut Stickers (Projects, Certificates, Blog) */}
                  {STICKER_COLLAGE_SLOTS.map((slot, slotOrder) => {
                    const item = OVERLAY_ITEMS[slot.itemIdx];
                    const isHighlighted = highlightedCardIdx === slot.itemIdx;
                    const isOtherHighlighted =
                      highlightedCardIdx !== slot.itemIdx;
                    const isExternal = item.href.startsWith("http");

                    const stickerDropShadow = isDarkTheme
                      ? isHighlighted
                        ? "drop-shadow(0 0 1px rgba(255,255,255,0.44)) drop-shadow(0 10px 18px rgba(0,0,0,0.92)) drop-shadow(0 26px 44px rgba(0,0,0,0.78))"
                        : "drop-shadow(0 0 1px rgba(255,255,255,0.22)) drop-shadow(0 4px 8px rgba(0,0,0,0.85)) drop-shadow(0 14px 26px rgba(0,0,0,0.62))"
                      : isHighlighted
                        ? "drop-shadow(0 0 1px rgba(0,20,39,0.22)) drop-shadow(0 10px 18px rgba(0,20,39,0.34)) drop-shadow(0 24px 40px rgba(0,20,39,0.22))"
                        : "drop-shadow(0 0 1px rgba(0,20,39,0.12)) drop-shadow(0 4px 7px rgba(0,20,39,0.24)) drop-shadow(0 12px 22px rgba(0,20,39,0.16))";

                    const stickerVisual = (
                      <div
                        style={{ filter: stickerDropShadow }}
                        className="relative w-full transition-[filter] duration-300"
                      >
                        <Image
                          src={item.image}
                          alt={item.label}
                          width={item.width}
                          height={item.height}
                          draggable={false}
                          style={
                            slot.needsTornClip
                              ? { clipPath: `url(#${projectStickerClipId})` }
                              : undefined
                          }
                          className={cn(
                            "block h-auto w-full select-none pointer-events-none transition-all duration-300 ease-[cubic-bezier(0.65,0.05,0,1)]",
                            isHighlighted
                              ? "brightness-105 contrast-105 saturate-110"
                              : isOtherHighlighted
                                ? "brightness-[0.86] contrast-100 saturate-[0.85]"
                                : "brightness-100 saturate-100",
                          )}
                        />
                      </div>
                    );

                    return (
                      <motion.div
                        key={item.href}
                        initial={{
                          opacity: 0,
                          scale: 1.14,
                          y: -14,
                          rotate: slot.restRotate - 4,
                        }}
                        animate={{ opacity: 1, scale: 1, y: 0, rotate: 0 }}
                        exit={{ opacity: 0, scale: 0.94, y: -8 }}
                        transition={{
                          duration: 0.56,
                          delay: 0.16 + slotOrder * 0.065,
                          ease: LN_EASE,
                        }}
                        style={{ zIndex: isHighlighted ? 40 : slot.baseZ }}
                        className={cn("absolute", slot.className)}
                      >
                        <motion.div
                          animate={{
                            scale: isHighlighted
                              ? 1.075
                              : highlightedCardIdx > 0
                                ? 0.975
                                : 1,
                            y: isHighlighted ? -5 : 0,
                            rotate: isHighlighted
                              ? slot.hoverRotate
                              : slot.restRotate,
                          }}
                          transition={{
                            type: "spring",
                            stiffness: 380,
                            damping: 26,
                          }}
                          onMouseEnter={() => setHoveredIdx(slot.itemIdx)}
                          onMouseLeave={() => setHoveredIdx(null)}
                          className="relative w-full origin-center"
                        >
                          {isExternal ? (
                            <a
                              href={item.href}
                              target="_blank"
                              rel="noopener noreferrer"
                              tabIndex={-1}
                              aria-label={item.label}
                              onClick={() => {
                                play("button-click");
                                setMenuOpen(false);
                              }}
                              className="block w-full cursor-pointer outline-none"
                            >
                              {stickerVisual}
                            </a>
                          ) : (
                            <Link
                              href={item.href}
                              tabIndex={-1}
                              aria-label={item.label}
                              onClick={(e) => handleLinkClick(e, item.href)}
                              className="block w-full cursor-pointer outline-none"
                            >
                              {stickerVisual}
                            </Link>
                          )}
                        </motion.div>
                      </motion.div>
                    );
                  })}
                </div>
              </div>

              {/* Right Column: Monumental Tight Navigation Stack */}
              <div className="md:col-span-6 flex h-full flex-col items-center justify-between py-2">
                <div className="h-2" />

                <nav
                  aria-label="Primary pages"
                  className="my-auto flex flex-col items-center justify-center gap-0 text-center"
                >
                  {OVERLAY_ITEMS.map((item, idx) => {
                    const isCurrent = idx === activeNavIndex;
                    const isHovered = hoveredIdx === idx;
                    const isHash = item.href.startsWith("#");

                    const linkContent = (
                      <span className="relative inline-flex items-baseline overflow-hidden py-0.5">
                        <motion.span
                          aria-hidden="true"
                          initial={{ scaleX: 1 }}
                          animate={{ scaleX: 0 }}
                          transition={{
                            duration: 0.62,
                            delay: 0.18 + idx * 0.06,
                            ease: LN_EASE,
                          }}
                          className="pointer-events-none absolute inset-0 z-10 origin-right bg-[#001427] dark:bg-white"
                        />

                        <span
                          className={cn(
                            "relative inline-block font-inter-tight font-black uppercase tracking-[-0.045em] text-[clamp(2.65rem,5.2vw,4.9rem)] leading-[0.90] transition-colors duration-300",
                            isDarkTheme
                              ? isCurrent
                                ? "text-[#F5F7FA]/40"
                                : isHovered
                                  ? "text-white"
                                  : "text-[#F5F7FA]/85"
                              : isCurrent
                                ? "text-[#001427]/35"
                                : isHovered
                                  ? "text-[#C1121F]"
                                  : "text-[#001427]",
                          )}
                        >
                          <LnRolloverText text={item.label} />
                          {isCurrent && <ActiveWavyStrike />}
                        </span>
                      </span>
                    );

                    return (
                      <motion.div
                        key={item.href}
                        initial={{ opacity: 0, y: 20 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{
                          duration: 0.6,
                          delay: 0.12 + idx * 0.055,
                          ease: LN_EASE,
                        }}
                        onMouseEnter={() => setHoveredIdx(idx)}
                        onMouseLeave={() => setHoveredIdx(null)}
                        onFocus={() => setHoveredIdx(idx)}
                        onBlur={() => setHoveredIdx(null)}
                      >
                        {isHash ? (
                          <a
                            href={item.href}
                            aria-current={isCurrent ? "page" : undefined}
                            onClick={(e) => handleLinkClick(e, item.href)}
                            className="ln-trigger block outline-none focus-visible:rounded-md focus-visible:ring-2 focus-visible:ring-[#001427] dark:focus-visible:ring-white"
                          >
                            {linkContent}
                          </a>
                        ) : item.href.startsWith("http") ||
                          item.href.endsWith(".pdf") ? (
                          <a
                            href={item.href}
                            target="_blank"
                            rel="noopener noreferrer"
                            onClick={() => {
                              play("button-click");
                              setMenuOpen(false);
                            }}
                            className="ln-trigger block outline-none focus-visible:rounded-md focus-visible:ring-2 focus-visible:ring-[#001427] dark:focus-visible:ring-white"
                          >
                            {linkContent}
                          </a>
                        ) : (
                          <Link
                            href={item.href}
                            aria-current={isCurrent ? "page" : undefined}
                            onClick={(e) => handleLinkClick(e, item.href)}
                            className="ln-trigger block outline-none focus-visible:rounded-md focus-visible:ring-2 focus-visible:ring-[#001427] dark:focus-visible:ring-white"
                          >
                            {linkContent}
                          </Link>
                        )}
                      </motion.div>
                    );
                  })}

                  {/* Existing Kirby Icon + Clean Accent Bar */}
                  <motion.div
                    initial={{ opacity: 0, y: 12 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.65, delay: 0.36, ease: LN_EASE }}
                    className="mt-7 flex flex-col items-center gap-3"
                  >
                    <Image
                      src="/kirby-icon-logo.svg"
                      alt=""
                      width={22}
                      height={22}
                      className={cn(
                        "h-[22px] w-[22px] object-contain opacity-80 transition-all duration-300",
                        isDarkTheme ? "brightness-0 invert" : "brightness-0",
                      )}
                    />
                    <span className="h-[2px] w-12 rounded-full bg-[#001427]/60 dark:bg-white/50" />
                  </motion.div>
                </nav>

                {/* Bottom Enquiries, Socials & Mobile Controls */}
                <motion.div
                  initial={{ opacity: 0, y: 14 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.65, delay: 0.4, ease: LN_EASE }}
                  className="flex flex-col items-center gap-3.5 text-center"
                >
                  <a
                    href="mailto:coding@kirbycope.com"
                    onClick={() => play("button-click")}
                    className={cn(
                      "ln-trigger font-inter-tight text-[11px] font-bold uppercase tracking-[0.18em] transition-colors outline-none",
                      isDarkTheme
                        ? "text-[#8FA3B8] hover:text-white focus-visible:text-white"
                        : "text-[#4A5E75] hover:text-[#001427] focus-visible:text-[#001427]",
                    )}
                  >
                    <LnRolloverText text="Business Enquiries" />
                  </a>

                  <div
                    className={cn(
                      "flex flex-wrap items-center justify-center gap-x-5 gap-y-2 text-[11px] font-inter-tight font-bold uppercase tracking-[0.14em]",
                      isDarkTheme ? "text-[#F5F7FA]/85" : "text-[#001427]/85",
                    )}
                  >
                    {SOCIAL_LINKS.map((s) =>
                      s.external ? (
                        <a
                          key={s.label}
                          href={s.href}
                          target="_blank"
                          rel="noopener noreferrer"
                          className={cn(
                            "ln-trigger transition-colors outline-none",
                            isDarkTheme ? "hover:text-white" : "hover:text-[#C1121F]",
                          )}
                        >
                          <LnRolloverText text={s.label} />
                        </a>
                      ) : (
                        <Link
                          key={s.label}
                          href={s.href}
                          onClick={(e) => handleLinkClick(e, s.href)}
                          className={cn(
                            "ln-trigger transition-colors outline-none",
                            isDarkTheme ? "hover:text-white" : "hover:text-[#C1121F]",
                          )}
                        >
                          <LnRolloverText text={s.label} />
                        </Link>
                      ),
                    )}
                  </div>

                  {/* Mobile Architectural Sound & Theme Toggles */}
                  <div className="flex sm:hidden items-center gap-2.5 pt-1">
                    <ArchitecturalSoundToggle isLightInk={isDarkTheme} />
                    <ArchitecturalThemeToggle isLightInk={isDarkTheme} />
                  </div>
                </motion.div>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}

export default EraNavbar;
