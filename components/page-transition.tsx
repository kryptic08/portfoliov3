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
  const COVER_DURATION = 380;   // Fast cloud billow inward to cover screen
  const HOLD_DURATION = 80;     // Brief hold while route DOM hydrates
  const UNCOVER_DURATION = 1400; // Radial parting reveal from center outward

  const triggerUncover = useCallback(() => {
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
      setPhase("covering");

      const t1 = setTimeout(() => {
        setPhase("covered");
        router.push(href);
        window.scrollTo(0, 0);

        const t2 = setTimeout(() => {
          triggerUncover();
        }, HOLD_DURATION);
        timers.current.push(t2);
      }, COVER_DURATION);
      timers.current.push(t1);
    },
    [router, triggerUncover, COVER_DURATION, HOLD_DURATION],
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
          e.stopPropagation();
          startTransitionTo(destUrl.pathname + destUrl.search + destUrl.hash);
        }
      } catch {}
    };

    document.addEventListener("click", handleClick, { capture: true });
    return () => document.removeEventListener("click", handleClick, { capture: true });
  }, [startTransitionTo]);

  // Route change listener (for browser Back/Forward or unintercepted router.push)
  useEffect(() => {
    if (!mounted) return;
    const prev = prevPathnameRef.current;
    if (prev === pathname) return;
    prevPathnameRef.current = pathname;

    if (isInitialLoadRef.current) {
      isInitialLoadRef.current = false;
      return;
    }

    // If pathname changed while idle (e.g. browser back/forward buttons)
    if (phaseRef.current === "idle") {
      window.scrollTo(0, 0);
      setPhase("covering");

      const t1 = setTimeout(() => {
        setPhase("covered");
        const t2 = setTimeout(() => {
          triggerUncover();
        }, 50);
        timers.current.push(t2);
      }, 180);
      timers.current.push(t1);
    }
  }, [pathname, mounted, triggerUncover]);

  const isDark = theme === "dark";
  const skyColor = isDark ? "#0d1117" : "#9bbbe1";

  const fade = phase === "covering" || phase === "covered" ? 1.0 : 0.0;
  const transitionSpeed = phase === "covering" ? 7.5 : 1.0;
  const isActive = phase !== "idle";

  const contextValue: PageTransitionContextType = {
    isRoot: true,
    phase,
    triggerTransition: startTransitionTo,
  };

  return (
    <PageTransitionContext.Provider value={contextValue}>
      {/* ── Global WebGL Cloud Page Transition Overlay ───────────────────────── */}
      {mounted && (
        <div
          aria-hidden="true"
          className="fixed inset-0 z-[9990] overflow-hidden pointer-events-none transition-opacity duration-300"
          style={{
            opacity: isActive ? 1 : 0,
            pointerEvents: phase === "covering" || phase === "covered" ? "auto" : "none",
          }}
        >
          <CloudShaderOverlay
            fade={fade}
            transitionSpeed={transitionSpeed}
            skyColor={skyColor}
            zIndex={10}
          />
        </div>
      )}

      {/* ── Page Content ────────────────────────────────────────────────────── */}
      <div
        className={`relative min-h-screen transition-colors duration-300 ${
          isDark ? "bg-gray-950" : "bg-gray-50"
        }`}
      >
        {children}
      </div>
    </PageTransitionContext.Provider>
  );
}
