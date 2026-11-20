"use client";

import React, {
  useState,
  useEffect,
  useRef,
  useCallback,
  createContext,
  useContext,
} from "react";
import { useTheme } from "@/context/ThemeProvider";
import { usePathname, useRouter } from "next/navigation";
import { useNavigation } from "@/context/NavigationProvider";
import { CloudShaderOverlay } from "@/components/ui/cloud-shader";

interface PageTransitionProps {
  children: React.ReactNode;
  onComplete?: () => void;
}

interface PageTransitionContextType {
  isRoot: boolean;
  phase: "idle" | "covering" | "covered" | "uncovering";
  triggerTransition: (href: string) => void;
}

const PageTransitionContext = createContext<PageTransitionContextType | null>(
  null,
);

export const usePageTransition = () => useContext(PageTransitionContext);

/**
 * Cloud Page Transition
 * ─────────────────────────────────────────────────────────────────────────────
 * Provides an Awwwards-style volumetric cloud transition across all page changes:
 * 1. Global Link Interception: Clicking any internal route link initiates a fast
 *    cloud billow-in (~380ms) that blankets the viewport.
 * 2. Route Swap: Next.js swaps the page while covered.
 * 3. Radial Dispersal Reveal: The volumetric clouds part from the center outward
 *    over ~1.4s, revealing the new page with soft, wispy cumulus edges.
 * 4. Browser History Fallback: Back/Forward buttons and programmatic navigations
 *    automatically trigger the central cloud parting reveal.
 * 5. Single Global Instance: Uses context nesting detection so child pages
 *    never duplicate canvas overlays.
 */
export default function PageTransition({
  children,
  onComplete,
}: PageTransitionProps) {
  const parentContext = useContext(PageTransitionContext);

  // If already wrapped by a parent PageTransition (e.g. from app/layout.tsx),
  // act as a transparent passthrough and trigger onComplete when uncovering finishes.
  if (parentContext) {
    return <ChildPageTransition onComplete={onComplete}>{children}</ChildPageTransition>;
  }

  return <RootPageTransition onComplete={onComplete}>{children}</RootPageTransition>;
}

function ChildPageTransition({
  children,
  onComplete,
}: {
  children: React.ReactNode;
  onComplete?: () => void;
}) {
  const context = usePageTransition();
  const onCompleteRef = useRef(onComplete);

  useEffect(() => {
    onCompleteRef.current = onComplete;
  }, [onComplete]);

  // When mounted or when parent is uncovering/idle, immediately trigger onComplete
  // so the underlying page content is rendered and visible behind the parting clouds.
  useEffect(() => {
    if (!context || context.phase === "uncovering" || context.phase === "idle") {
      onCompleteRef.current?.();
    }
  }, [context?.phase]);

  // Also invoke on initial mount as a fail-safe
  useEffect(() => {
    const timer = setTimeout(() => {
      onCompleteRef.current?.();
    }, 150);
    return () => clearTimeout(timer);
  }, []);

  return <>{children}</>;
}

function RootPageTransition({
  children,
  onComplete,
}: {
  children: React.ReactNode;
  onComplete?: () => void;
}) {
  const { theme } = useTheme();
  const router = useRouter();
  const pathname = usePathname();
  const { shouldTriggerTransition } = useNavigation();

  const [phase, setPhase] = useState<"idle" | "covering" | "covered" | "uncovering">("idle");
  const [mounted, setMounted] = useState(false);

  const phaseRef = useRef(phase);
  useEffect(() => {
    phaseRef.current = phase;
  }, [phase]);

  const prevPathnameRef = useRef<string | null>(null);
  const isInitialLoadRef = useRef(true);
  const targetHrefRef = useRef<string | null>(null);
  const timers = useRef<ReturnType<typeof setTimeout>[]>([]);
  const onCompleteRef = useRef(onComplete);

  useEffect(() => {
    onCompleteRef.current = onComplete;
  }, [onComplete]);

  const clearTimers = () => {
    timers.current.forEach(clearTimeout);
    timers.current = [];
  };

  useEffect(() => {
    setMounted(true);
    return () => {
      timers.current.forEach(clearTimeout);
      timers.current = [];
    };
  }, []);

  // Timing constants (ms)
  const COVER_DURATION = 260;     // Fast curtain cover while Next.js navigates in parallel
  const UNCOVER_DURATION = 1150;  // Kirby logo cloud parting reveal once route arrives
  const MAX_WAIT_DURATION = 4500; // Fail-safe so overlay never locks the viewport

  const minCoverMetRef = useRef(false);
  const routeArrivedRef = useRef(false);

  const triggerUncover = useCallback(() => {
    clearTimers();
    setPhase("uncovering");
    const t = setTimeout(() => {
      setPhase("idle");
      onCompleteRef.current?.();
    }, UNCOVER_DURATION);
    timers.current.push(t);
  }, [UNCOVER_DURATION]);

  const startTransitionTo = useCallback(
    (href: string) => {
      if (phaseRef.current === "covering" || phaseRef.current === "covered") return;
      clearTimers();
      minCoverMetRef.current = false;
      routeArrivedRef.current = false;
      setPhase("covering");

      // Navigate immediately so Next.js fetches/compiles the next route in parallel
      router.push(href);
      window.scrollTo(0, 0);

      const tMinCover = setTimeout(() => {
        minCoverMetRef.current = true;
        if (routeArrivedRef.current) {
          triggerUncover();
        } else {
          setPhase("covered");
        }
      }, COVER_DURATION);

      const tFailSafe = setTimeout(() => {
        if (phaseRef.current === "covering" || phaseRef.current === "covered") {
          triggerUncover();
        }
      }, MAX_WAIT_DURATION);

      timers.current.push(tMinCover, tFailSafe);
    },
    [router, triggerUncover, COVER_DURATION, MAX_WAIT_DURATION],
  );

  // Global click interceptor for internal links
  useEffect(() => {
    if (typeof window === "undefined") return;

    const handleClick = (e: MouseEvent) => {
      if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      const anchor = (e.target as HTMLElement).closest("a");
      if (!anchor) return;
      const href = anchor.getAttribute("href");
      if (!href) return;
      if (
        href.startsWith("#") ||
        href.startsWith("mailto:") ||
        href.startsWith("tel:") ||
        anchor.target === "_blank" ||
        anchor.hasAttribute("download")
      ) {
        return;
      }

      try {
        const destUrl = new URL(anchor.href, window.location.href);
        const currentUrl = new URL(window.location.href);
        if (destUrl.origin === currentUrl.origin && destUrl.pathname !== currentUrl.pathname) {
          e.preventDefault();
          startTransitionTo(destUrl.pathname + destUrl.search + destUrl.hash);
        }
      } catch {}
    };

    document.addEventListener("click", handleClick, { capture: true });
    return () => document.removeEventListener("click", handleClick, { capture: true });
  }, [startTransitionTo]);

  // Route change listener (uncovers once route arrives, or handles browser Back/Forward)
  useEffect(() => {
    if (!mounted) return;
    const prev = prevPathnameRef.current;
    if (prev === pathname) return;
    prevPathnameRef.current = pathname;

    if (isInitialLoadRef.current) {
      isInitialLoadRef.current = false;
      return;
    }

    window.scrollTo(0, 0);

    if (phaseRef.current === "covering" || phaseRef.current === "covered") {
      routeArrivedRef.current = true;
      if (minCoverMetRef.current) {
        triggerUncover();
      }
      return;
    }

    // If pathname changed while idle (e.g. browser back/forward buttons)
    if (phaseRef.current === "idle") {
      clearTimers();
      setPhase("covered");
      const t = setTimeout(() => {
        triggerUncover();
      }, 60);
      timers.current.push(t);
    }
  }, [pathname, mounted, triggerUncover]);

  const isDark = theme === "dark";
  const skyColor = isDark ? "#001427" : "#6F94BA";

  const fade = phase === "covering" || phase === "covered" ? 1.0 : 0.0;
  const transitionSpeed = phase === "covering" ? 5.5 : 1.3;
  const isActive = phase !== "idle";
  const isOpaqueBacking = phase === "covering" || phase === "covered";

  const contextValue: PageTransitionContextType = {
    isRoot: true,
    phase,
    triggerTransition: startTransitionTo,
  };

  return (
    <PageTransitionContext.Provider value={contextValue}>
      {/* ── Global WebGL Cloud Page Transition Overlay ───────────────────────── */}
      {mounted && isActive && (
        <div
          aria-hidden="true"
          className="fixed inset-0 z-[9990] overflow-hidden pointer-events-none transition-opacity duration-300"
          style={{
            opacity: isActive ? 1 : 0,
            pointerEvents: isOpaqueBacking ? "auto" : "none",
          }}
        >
          <div
            className="absolute inset-0 transition-opacity duration-150 pointer-events-none"
            style={{
              backgroundColor: skyColor,
              opacity: isOpaqueBacking ? 1 : 0,
              zIndex: 0,
            }}
          />
          <CloudShaderOverlay
            initialFade={phase === "covering" ? 0.0 : 1.0}
            fade={fade}
            transitionSpeed={transitionSpeed}
            skyColor={skyColor}
            holeShape="kirby-logo"
            zIndex={10}
          />
        </div>
      )}

      {/* ── Page Content ────────────────────────────────────────────────────── */}
      <div
        className={`relative min-h-screen transition-colors duration-300 ${
          isDark ? "bg-[#001427] text-[#F5F7FA]" : "bg-[#F4F7FA] text-[#001427]"
        }`}
      >
        {children}
      </div>
    </PageTransitionContext.Provider>
  );
}
