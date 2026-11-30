"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { ArrowUpRight } from "lucide-react";
import { useTheme } from "@/context/ThemeProvider";
import { getProjects, getProjectsByTag } from "@/data/projects";
import { featuredProjects as staticFeaturedProjects } from "@/data/featured-projects";
import type { Project } from "@/types/project";
import {
  getProjectImage,
  getProjectVideo,
} from "@/components/projects/project-utils";
import { FillRiseButton } from "@/components/ui/EraMicro";
import JournalSpreadCarousel, {
  type JournalSpread,
} from "@/components/home/JournalSpreadCarousel";

/**
 * Projects Showcase Section (`#projects` directly above `#tech-stack`):
 * - Strictly non-video Coding projects fetched from Hygraph (`/api/projects?tag=Coding`).
 * - Combines:
 *   1. `Atomicx7/Duo-animation` vertical frosted-glass WebGL blur scroll-in reveal
 *      using the site's themed body background (`#F4F7FA` light / `#001427` dark).
 *   2. 3D folding open-book `JournalSpreadCarousel` stage adapted to the site theme
 *      with minimal chrome (only "Projects" heading + "All Projects" CTA + overlaid
 *      bottom-gradient Title & Description on each folding spread).
 * - Driven smoothly by vertical scroll AND directly interactive via pointer drag/flick,
 *   clicking stacked side spreads, trackpad horizontal swipe, or keyboard arrow keys.
 */

const MAX_SHOWCASE_PROJECTS = 6;
// Site body background colors matching HomePageClient (`#F4F7FA` light / `#001427` dark)
const LIGHT_BODY_RGB: readonly [number, number, number] = [
  244 / 255,
  247 / 255,
  250 / 255,
];
const DARK_BODY_RGB: readonly [number, number, number] = [
  0 / 255,
  20 / 255,
  39 / 255,
];

function clamp01(value: number): number {
  return Math.max(0, Math.min(1, value));
}

function shapeScrollSegment(segmentT: number): number {
  const dwell = 0.14;
  if (segmentT <= dwell) return 0;
  if (segmentT >= 1 - dwell) return 1;
  return clamp01((segmentT - dwell) / (1 - dwell * 2));
}

function sortRecentProjects(list: Project[]): Project[] {
  return [...list].sort((a, b) => {
    const aTime = a.created_at ? Date.parse(a.created_at) : NaN;
    const bTime = b.created_at ? Date.parse(b.created_at) : NaN;
    if (!Number.isNaN(aTime) && !Number.isNaN(bTime) && aTime !== bTime) {
      return bTime - aTime;
    }
    const aId = Number(a.id) || 0;
    const bId = Number(b.id) || 0;
    return bId - aId;
  });
}

function isNonVideoCodingProject(project: Project): boolean {
  if (!project || project.title === "API Connection Error") return false;
  if (getProjectVideo(project)) return false;
  if (!getProjectImage(project)) return false;
  const tags = Array.isArray(project.tags) ? project.tags : [];
  return tags.some((tag) => {
    const lower = String(tag).trim().toLowerCase();
    return lower === "coding" || lower.includes("code") || lower.includes("dev");
  });
}

export default function ProjectsShowcaseSection() {
  const { theme } = useTheme();
  const isDark = theme === "dark";

  const sectionRef = useRef<HTMLElement | null>(null);
  const [projects, setProjects] = useState<Project[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  const [entryProgress, setEntryProgress] = useState(0);
  const [scrollSpreadPos, setScrollSpreadPos] = useState<number | null>(0);

  const controlModeRef = useRef<"scroll" | "manual">("scroll");
  const lastManualScrollYRef = useRef<number>(0);

  // Fetch strictly NON-VIDEO Coding projects from Hygraph API (same source as /projects)
  useEffect(() => {
    let cancelled = false;

    async function loadNonVideoCodingProjects() {
      setIsLoading(true);
      try {
        let list = await getProjectsByTag("Coding");
        list = list.filter(isNonVideoCodingProject);

        if (list.length === 0) {
          const allProjects = await getProjects();
          list = allProjects.filter(isNonVideoCodingProject);
        }

        if (list.length === 0) {
          list = staticFeaturedProjects.filter(isNonVideoCodingProject);
        }

        if (!cancelled) {
          setProjects(sortRecentProjects(list).slice(0, MAX_SHOWCASE_PROJECTS));
        }
      } catch {
        if (!cancelled) {
          setProjects(staticFeaturedProjects.filter(isNonVideoCodingProject));
        }
      } finally {
        if (!cancelled) {
          setIsLoading(false);
        }
      }
    }

    loadNonVideoCodingProjects();
    return () => {
      cancelled = true;
    };
  }, []);

  // Release scroll lock immediately when user drags, clicks, swipes, or uses arrow keys
  const handleUserInteract = useCallback(() => {
    controlModeRef.current = "manual";
    if (typeof window !== "undefined") {
      lastManualScrollYRef.current = window.scrollY;
    }
    setEntryProgress(1);
    setScrollSpreadPos(null);
  }, []);

  // Continuous Scroll-Driven Duo-Fold Entrance + 3D Open-Book Page Turns
  useEffect(() => {
    if (typeof window === "undefined" || projects.length === 0) return;

    let rafId: number | null = null;

    const computeScroll = () => {
      rafId = null;
      const el = sectionRef.current;
      if (!el) return;

      const rect = el.getBoundingClientRect();
      const vh = Math.max(1, window.innerHeight);
      const scrollable = Math.max(1, el.offsetHeight - vh);

      if (controlModeRef.current === "manual") {
        if (Math.abs(window.scrollY - lastManualScrollYRef.current) < 36) {
          return;
        }
        controlModeRef.current = "scroll";
      }

      // Reset cleanly to pre-frosted entrance state when scrolled well above #projects
      if (rect.top > vh + 120) {
        setEntryProgress((prev) => (prev === 0 ? prev : 0));
        setScrollSpreadPos((prev) => (prev === 0 ? prev : 0));
        return;
      }

      if (rect.bottom < -120) return;

      // Initial scroll-in Duo-Fold reveal as #projects rises from bottom of viewport to sticky lock
      const nextEntry =
        rect.top <= vh * 0.01
          ? 1
          : rect.top >= vh * 0.96
            ? 0
            : clamp01((vh * 0.96 - rect.top) / (vh * 0.95));

      setEntryProgress((prev) =>
        Math.abs(prev - nextEntry) < 0.002 ? prev : nextEntry,
      );

      if (projects.length <= 1) {
        setScrollSpreadPos(0);
        return;
      }

      const raw = clamp01(-rect.top / scrollable);
      const maxSeg = projects.length - 1;
      const scaled = raw * maxSeg;
      const baseIdx = Math.min(maxSeg - 1, Math.floor(scaled));
      const localRaw = scaled - baseIdx;
      const shaped =
        raw >= 0.999 ? 1 : raw <= 0.001 ? 0 : shapeScrollSegment(localRaw);
      const nextPos = baseIdx + shaped;

      setScrollSpreadPos((prev) =>
        prev !== null && Math.abs(prev - nextPos) < 0.002 ? prev : nextPos,
      );
    };

    const onScroll = () => {
      if (rafId === null) {
        rafId = requestAnimationFrame(computeScroll);
      }
    };

    computeScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll, { passive: true });
    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
      if (rafId !== null) cancelAnimationFrame(rafId);
    };
  }, [projects.length]);

  const spreads: JournalSpread[] = useMemo(
    () =>
      projects.map((project, idx) => ({
        id: String(project.id ?? `${project.title}-${idx}`),
        label: project.title,
        image: getProjectImage(project),
        alt: project.title,
        paper: isDark ? "#071C31" : "#E4ECF4",
        captionTitle: project.title,
        captionDescription: project.description?.trim(),
      })),
    [projects, isDark],
  );

  const count = spreads.length;
  const runwayHeightStyle =
    count > 1
      ? { minHeight: `${Math.min(380, 115 + (count - 1) * 85)}vh` }
      : { minHeight: "100vh" };

  return (
    <section
      ref={sectionRef}
      id="projects"
      aria-label="Projects"
      style={runwayHeightStyle}
      className="relative z-[33] w-full bg-[#F4F7FA] dark:bg-[#001427] text-[#001427] dark:text-[#F5F7FA] transition-colors duration-300"
    >
      {/* Centered Compact Sticky Stage hosting the 3D JournalSpreadCarousel + Duo-Fold Scroll-In Blur */}
      <div className="sticky top-0 flex h-screen w-full items-center justify-center overflow-hidden px-5 pt-[92px] pb-8 sm:px-10 sm:pt-[104px] sm:pb-10 xl:pl-36 xl:pr-24">
        <div className="flex w-full max-w-[1100px] flex-col gap-5 sm:gap-6">
          {/* Minimal Section Header: Only "Projects" + "All Projects" CTA */}
          <div className="flex items-end justify-between gap-4">
            <h2 className="font-instrument-serif text-[clamp(2rem,4vw,3.35rem)] leading-[0.94] tracking-[-0.03em] text-[#001427] dark:text-[#F5F7FA]">
              Projects
            </h2>

            <FillRiseButton
              href="/projects"
              variant="crimson"
              size="md"
              trailingIcon={<ArrowUpRight className="h-3.5 w-3.5" />}
              ariaLabel="View all projects on the Projects page"
            >
              All Projects
            </FillRiseButton>
          </div>

          {/* 3D Open-Book Spread Carousel Stage (Compact Height, Site-Themed, Duo-Fold Scroll-In Blur) */}
          <div className="relative h-[52vh] min-h-[340px] max-h-[580px] w-full sm:h-[58vh] lg:h-[62vh]">
            {isLoading ? (
              <div className="flex h-full w-full items-center justify-center">
                <div className="h-8 w-8 animate-spin rounded-full border-2 border-[#C1121F] border-t-transparent" />
              </div>
            ) : count > 0 ? (
              <JournalSpreadCarousel
                spreads={spreads}
                title="Projects"
                height="100%"
                chrome="minimal"
                themeMode={isDark ? "dark" : "light"}
                autoPlay={false}
                externalPos={scrollSpreadPos}
                entryProgress={entryProgress}
                blurBgColorRgb={isDark ? DARK_BODY_RGB : LIGHT_BODY_RGB}
                onUserInteract={handleUserInteract}
              />
            ) : null}
          </div>
        </div>
      </div>
    </section>
  );
}
