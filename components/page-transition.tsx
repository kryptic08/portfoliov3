"use client";

import { useState, useEffect, useRef } from "react";
import { useTheme } from "@/context/ThemeProvider";
import { usePathname } from "next/navigation";
import { useNavigation } from "@/context/NavigationProvider";
import dynamic from "next/dynamic";
import type { CloudShaderOverlayProps } from "@/components/ui/cloud-shader";

// ⚠️ CRITICAL: Must be ssr:false — @react-three/fiber's Canvas uses ResizeObserver
// which does NOT exist in Node.js (SSR). Rendering it server-side crashes with:
// "This browser does not support ResizeObserver out of the box."
const CloudShaderOverlay = dynamic<CloudShaderOverlayProps>(
  () =>
    import("@/components/ui/cloud-shader").then((mod) => mod.CloudShaderOverlay),
  { ssr: false, loading: () => null }
);


interface PageTransitionProps {
  children: React.ReactNode;
  onComplete?: () => void;
}

/**
 * Cloud Page Transition
 * ─────────────────────
 * CRITICAL DESIGN: The CloudShaderOverlay is ALWAYS MOUNTED.
 * We never unmount/remount the WebGL canvas. Instead we just toggle `fade`
 * between 0 (transparent) and 1 (opaque clouds). This means:
 *   - Canvas & shaders are compiled ONCE on first page load
 *   - When navigation fires, the clouds appear INSTANTLY (no init delay)
 *   - When idle (fade=0), the shader outputs fully transparent pixels = negligible cost
 *
 * Phase timeline:
 *   "idle"       → fade=0, clouds invisible, canvas still running but transparent
 *   "covering"   → fade=1, clouds billow in fast
 *   "covered"    → fade=1, holds briefly while Next.js swaps the route DOM
 *   "uncovering" → fade=0, clouds tear apart from center
 */
export default function PageTransition({ children, onComplete }: PageTransitionProps) {
  const { theme } = useTheme();
  const { navigationSource, shouldTriggerTransition } = useNavigation();
  const [phase, setPhase] = useState<"idle" | "covering" | "covered" | "uncovering">("idle");
  const [shouldMountOverlay, setShouldMountOverlay] = useState(false);
  const pathname = usePathname();
  const prevPathnameRef = useRef<string | null>(null);
  const isInitialLoad = useRef(true);
  const timers = useRef<ReturnType<typeof setTimeout>[]>([]);

  const clearTimers = () => {
    timers.current.forEach(clearTimeout);
    timers.current = [];
  };

  // Timing constants
  const COVER_WAIT_MS = 900;    // Wait for clouds to fully cover
  const STAY_COVERED_MS = 80;   // Brief hold while DOM swaps
  const UNCOVER_WAIT_MS = 2400; // Wait for clouds to fully evaporate

  useEffect(() => {
    if (shouldMountOverlay || typeof window === "undefined") return;

    const warmOverlay = () => {
      setShouldMountOverlay(true);
      window.removeEventListener("pointerdown", warmOverlay);
      window.removeEventListener("keydown", warmOverlay);
      window.removeEventListener("touchstart", warmOverlay);
    };

    window.addEventListener("pointerdown", warmOverlay, { once: true });
    window.addEventListener("keydown", warmOverlay, { once: true });
    window.addEventListener("touchstart", warmOverlay, { once: true });

    return () => {
      window.removeEventListener("pointerdown", warmOverlay);
      window.removeEventListener("keydown", warmOverlay);
      window.removeEventListener("touchstart", warmOverlay);
    };
  }, [shouldMountOverlay]);

  useEffect(() => {
    const isRouteChange =
      prevPathnameRef.current !== null &&
      prevPathnameRef.current !== pathname &&
      !isInitialLoad.current &&
      navigationSource === "route-change" &&
      shouldTriggerTransition;

    if (isRouteChange) {
      clearTimers();
      setShouldMountOverlay(true);
      window.scrollTo(0, 0);
      setPhase("covering");

      const t1 = setTimeout(() => {
        setPhase("covered");
        const t2 = setTimeout(() => {
          setPhase("uncovering");
          const t3 = setTimeout(() => {
            setPhase("idle");
            onComplete?.();
          }, UNCOVER_WAIT_MS);
          timers.current.push(t3);
        }, STAY_COVERED_MS);
        timers.current.push(t2);
      }, COVER_WAIT_MS);
      timers.current.push(t1);

    } else if (isInitialLoad.current) {
      setPhase("idle");
      onComplete?.();
    }

    prevPathnameRef.current = pathname;
    isInitialLoad.current = false;
    return clearTimers;
  }, [pathname, navigationSource, shouldTriggerTransition]);

  const isDark = theme === "dark";
  const skyColor = isDark ? "#0d1117" : "#9bbbe1";

  // Map phases to fade value
  const fade =
    phase === "idle"       ? 0 :
    phase === "covering"   ? 1 :
    phase === "covered"    ? 1 :
    /* uncovering */         0;

  const transitionSpeed =
    phase === "covering"   ? 3.5 :  // Fast billow-in
    phase === "uncovering" ? 1.5 :  // Slow cinematic tear
    3.5;

  // Block pointer events only while actively transitioning
  const isActive = phase !== "idle";

  return (
    <>
      {/* ── WebGL Cloud Overlay — ALWAYS MOUNTED, never unmounted ──────── */}
      {/* pointer-events is ALWAYS none — clouds are purely visual, never   */}
      {/* block interaction. The Canvas stays warm so transitions are instant.*/}
      {shouldMountOverlay && (
        <div
          className="fixed inset-0 z-[9990] pointer-events-none"
          style={{
            opacity: isActive ? 1 : 0,
          }}
        >
          <CloudShaderOverlay
            fade={fade}
            transitionSpeed={transitionSpeed}
            skyColor={skyColor}
            zIndex={1}
          />
        </div>
      )}

      {/* ── Page Content ────────────────────────────────────────── */}
      <div className={`relative min-h-screen transition-colors duration-300 ${isDark ? "bg-gray-950" : "bg-gray-50"}`}>
        {children}
      </div>
    </>
  );
}
