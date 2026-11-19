"use client";

import React, { useState, useEffect, useRef, useCallback } from "react";
import dynamic from "next/dynamic";
import type { DotLottie } from "@lottiefiles/dotlottie-react";
import { useTheme } from "@/context/ThemeProvider";
import { cn } from "@/lib/utils";
import { CloudShaderOverlay } from "@/components/ui/cloud-shader";
import { shouldPlayHomeIntro, markHomeIntroConsumed } from "@/lib/intro";
import { SplitFlapText } from "@/components/ui/SplitFlapText";

const DotLottieReact = dynamic(
  () =>
    import("@lottiefiles/dotlottie-react").then((mod) => ({
      default: mod.DotLottieReact,
    })),
  {
    ssr: false,
    loading: () => null,
  },
);

// Exact ratio of the upright Kirby icon height at t=10 (93.27px / 500px = 0.18654)
// inside the 0.92 * minDim container (0.18654 * 0.92 = 0.1716168)
const LOTTIE_ICON_BASE_FRAC = 0.1716168;
const SHADER_INITIAL_LOGO_SCALE = 0.25;
const LOCKED_ICON_CSS_SCALE = SHADER_INITIAL_LOGO_SCALE / LOTTIE_ICON_BASE_FRAC; // ~1.4567
const CLOUD_TRANSITION_SPEED = 1.1;

function clamp01(x: number): number {
  return Math.max(0, Math.min(1, x));
}

function smoothstep(e0: number, e1: number, x: number): number {
  const t = clamp01((x - e0) / (e1 - e0));
  return t * t * (3 - 2 * t);
}

// ── Aerospace Flight Telemetry Phrases ──────────────────────────────────────
const FLIGHT_TELEMETRY = [
  "ALT: 45,000 FT",
  "CABIN DEPRESS",
  "CLEAR FOR DROP",
  "KIRBY COPE //",
];

// ── Counter Flap Sequence (0% -> 100%) ──────────────────────────────────────
const COUNTER_STEPS = [
  "  0%",
  "  8%",
  " 19%",
  " 32%",
  " 45%",
  " 58%",
  " 71%",
  " 83%",
  " 92%",
  " 98%",
  "100%",
];

// ── Bracket SVG ──────────────────────────────────────────────────────────────
const Bracket = ({
  className,
  flip = false,
}: {
  className?: string;
  flip?: boolean;
}) => (
  <svg
    xmlns="http://www.w3.org/2000/svg"
    viewBox="0 0 27 78"
    className={className}
    style={flip ? { transform: "scaleX(-1)" } : undefined}
  >
    <path d="M26.52 77.21h-5.75c-6.83 0-12.38-5.56-12.38-12.38V48.38C8.39 43.76 4.63 40 .01 40v-4c4.62 0 8.38-3.76 8.38-8.38V12.4C8.38 5.56 13.94 0 20.77 0h5.75v4h-5.75c-4.62 0-8.38 3.76-8.38 8.38V27.6c0 4.34-2.25 8.17-5.64 10.38 3.39 2.21 5.64 6.04 5.64 10.38v16.45c0 4.62 3.76 8.38 8.38 8.38h5.75v4.02Z" />
  </svg>
);

interface IntroAnimationProps {
  onComplete: () => void;
  onSeventyFivePercent: () => void;
}

export default function IntroAnimation({
  onComplete,
  onSeventyFivePercent,
}: IntroAnimationProps) {
  const { theme } = useTheme();

  const [isLoading, setIsLoading] = useState(true);
  const [hasFinished, setHasFinished] = useState(false);

  // Match SSR initial render cleanly, then skip immediately after mount on in-app navigations back to "/"
  const [shouldDisplayIntro, setShouldDisplayIntro] = useState(true);

  useEffect(() => {
    if (!shouldPlayHomeIntro()) {
      setShouldDisplayIntro(false);
      setHasFinished(true);
      setIsLoading(false);
      onSeventyFiveRef.current?.();
      onCompleteRef.current?.();
    }
  }, []);

  const hasTriggeredSeventyFive = useRef(false);
  const hasQueuedCompletion = useRef(false);
  const startTimeRef = useRef<number | null>(null);
  const progressBarRef = useRef<HTMLDivElement | null>(null);

  // Reversed Lottie Logo -> Kirby Icon -> Cloud Hole handoff refs
  const dotLottieRef = useRef<DotLottie | null>(null);
  const lottieLoadedRef = useRef(false);
  const [lottieReady, setLottieReady] = useState(false);
  const currentFrameTargetRef = useRef<number>(54);
  const lastRenderedFrameRef = useRef<number>(-1);
  const lottieWrapperRef = useRef<HTMLDivElement | null>(null);

  const handleDotLottieRef = useCallback((instance: DotLottie | null) => {
    dotLottieRef.current = instance;
    if (!instance) return;

    const syncInitialFrame = () => {
      lottieLoadedRef.current = true;
      instance.pause();
      // Reset timer start once Lottie WASM is ready so 0ms of the wordmark showcase is lost to loading
      if (startTimeRef.current !== null && performance.now() - startTimeRef.current < 900) {
        startTimeRef.current = performance.now();
      }
      instance.setFrame(54);
      currentFrameTargetRef.current = 54;
      lastRenderedFrameRef.current = 54;
      setLottieReady(true);
    };

    if (instance.isLoaded) {
      syncInitialFrame();
    } else {
      instance.addEventListener("load", syncInitialFrame);
    }
  }, []);

  const isDark = theme === "dark";
  const skyColor = isDark ? "#001427" : "#6F94BA";

  const onCompleteRef = useRef(onComplete);
  const onSeventyFiveRef = useRef(onSeventyFivePercent);
  useEffect(() => {
    onCompleteRef.current = onComplete;
    onSeventyFiveRef.current = onSeventyFivePercent;
  }, [onComplete, onSeventyFivePercent]);

  // ── 4.2-Second Cinematic Timer (Extended for Reversed Lottie Showcase) ──
  useEffect(() => {
    if (!shouldDisplayIntro || !isLoading || hasFinished) return;

    let frameId = 0;
    const DURATION = 4200; // 4.2s total so the wordmark hold, reverse fold/rotation, and icon lock-in play unhurried
    if (startTimeRef.current === null) {
      startTimeRef.current = performance.now();
    }

    const triggerSeventyFive = () => {
      if (!hasTriggeredSeventyFive.current) {
        hasTriggeredSeventyFive.current = true;
        onSeventyFiveRef.current();
      }
    };

    const triggerComplete = () => {
      if (progressBarRef.current) progressBarRef.current.style.transform = "scaleX(1)";
      if (!hasQueuedCompletion.current) {
        hasQueuedCompletion.current = true;
        setTimeout(() => setIsLoading(false), 240);
      }
    };

    let lastDomUpdate = 0;

    const animateProgress = (now: number) => {
      const start = startTimeRef.current ?? now;
      const elapsed = Math.max(0, now - start);
      const targetProgress = Math.min((elapsed / DURATION) * 100, 100);

      if (now - lastDomUpdate >= 32 || targetProgress >= 100) {
        lastDomUpdate = now;
        if (progressBarRef.current) {
          progressBarRef.current.style.transform = `scaleX(${targetProgress / 100})`;
        }
      }

      // ── Reversed Lottie Scrubbing (Wordmark t=54 -> Upright Kirby Icon t=10) ──
      // 1. p in [0.00, 0.30] (~1.26s): Hold opened "KIRBY COPE" wordmark
      // 2. p in [0.30, 0.86] (~2.35s): Steady linear reverse scrub (t=50 -> t=10) so the Lottie's
      //    native Bezier curves play out ~2.7x slower and more gracefully through the fold & rotation
      // 3. p in [0.86, 1.00] (~0.59s + 0.24s hold): Hold upright Kirby icon (t=10) & swell to cloud hole size
      const p = clamp01(targetProgress / 100);
      let targetFrame: number;
      if (p <= 0.30) {
        targetFrame = 54;
      } else if (p < 0.86) {
        const foldT = clamp01((p - 0.30) / 0.56);
        targetFrame = 50 - foldT * 40;
      } else {
        targetFrame = 10;
      }
      currentFrameTargetRef.current = targetFrame;

      if (
        lottieLoadedRef.current &&
        dotLottieRef.current &&
        Math.abs(targetFrame - lastRenderedFrameRef.current) > 0.015
      ) {
        dotLottieRef.current.setFrame(targetFrame);
        lastRenderedFrameRef.current = targetFrame;
      }

      // Smoothly swell the landed upright Kirby icon (p: 0.84 -> 1.00) to match
      // the exact starting scale (0.25 * minDim) of the WebGL cloud dispersion hole
      if (lottieWrapperRef.current) {
        const lockT = smoothstep(0.84, 0.99, p);
        const cssScale = 1.0 + (LOCKED_ICON_CSS_SCALE - 1.0) * lockT;
        lottieWrapperRef.current.style.transform = `translate(-50%, -50%) scale(${cssScale.toFixed(4)})`;
      }

      if (targetProgress >= 75) {
        triggerSeventyFive();
      }

      if (targetProgress >= 100) {
        triggerComplete();
      } else {
        frameId = requestAnimationFrame(animateProgress);
      }
    };

    frameId = requestAnimationFrame(animateProgress);
    return () => {
      cancelAnimationFrame(frameId);
    };
  }, [shouldDisplayIntro, isLoading, hasFinished]);

  // ── Graceful Unmount after Cloud Dispersal ──────────────────────────────
  const [fadeOutVeil, setFadeOutVeil] = useState(false);

  useEffect(() => {
    if (isLoading) return;

    // Lock Lottie strictly on the upright Kirby icon frame (t=10) and expand + dissolve it
    // in 1:1 mathematical lockstep with the WebGL cloud hole opening right behind it!
    if (lottieLoadedRef.current && dotLottieRef.current) {
      dotLottieRef.current.setFrame(10);
    }

    let handoffRaf = 0;
    const handoffStart = performance.now();

    const animateHandoff = (now: number) => {
      const elapsedSec = Math.max(0, (now - handoffStart) / 1000);
      const tLinear = Math.min(1, elapsedSec * 0.68 * CLOUD_TRANSITION_SPEED);
      const partProgress = smoothstep(0, 1, tLinear);

      const zoomT = smoothstep(0, 0.58, partProgress);
      const expandBase = smoothstep(0.46, 0.98, partProgress);
      const expandT = expandBase * Math.sqrt(Math.max(0, expandBase));
      const shaderLogoScale =
        SHADER_INITIAL_LOGO_SCALE +
        (0.86 - SHADER_INITIAL_LOGO_SCALE) * zoomT +
        expandT * 0.92;

      const cssScale = shaderLogoScale / LOTTIE_ICON_BASE_FRAC;
      const iconOpacity = 1 - smoothstep(0.11, 0.27, partProgress);
      const iconBlur = smoothstep(0.09, 0.27, partProgress) * 5.0;

      if (lottieWrapperRef.current) {
        lottieWrapperRef.current.style.transform = `translate(-50%, -50%) scale(${cssScale.toFixed(4)})`;
        lottieWrapperRef.current.style.opacity = iconOpacity.toFixed(3);
        lottieWrapperRef.current.style.filter =
          iconBlur > 0.05 ? `blur(${iconBlur.toFixed(2)}px)` : "none";
      }

      if (partProgress < 0.29) {
        handoffRaf = requestAnimationFrame(animateHandoff);
      }
    };

    handoffRaf = requestAnimationFrame(animateHandoff);

    // Let the WebGL cloud rift tear open at full opacity for 1400ms, then softly clear any remaining edge wisps
    const tFade = setTimeout(() => {
      setFadeOutVeil(true);
    }, 1400);

    const tDone = setTimeout(() => {
      setHasFinished(true);
      markHomeIntroConsumed();
      onCompleteRef.current();
    }, 1750);

    return () => {
      cancelAnimationFrame(handoffRaf);
      clearTimeout(tFade);
      clearTimeout(tDone);
    };
  }, [isLoading]);

  // ── Scroll Lock ─────────────────────────────────────────────────────────
  useEffect(() => {
    if (shouldDisplayIntro && !hasFinished) {
      document.body.style.overflow = "hidden";
    } else {
      document.body.style.overflow = "";
      window.scrollTo(0, 0);
    }
    return () => {
      document.body.style.overflow = "";
    };
  }, [shouldDisplayIntro, hasFinished]);

  if (!shouldDisplayIntro || hasFinished) return null;

  const isDone = !isLoading;

  return (
    <div
      aria-hidden="true"
      className="fixed inset-0 z-[10000] overflow-hidden pointer-events-none transition-opacity duration-[400ms] ease-out"
      style={{ opacity: fadeOutVeil ? 0 : 1 }}
    >
      {/* Solid sky backing prevents Hero/Mayon elements from bleeding through while loading to 100% */}
      <div
        className="absolute inset-0 transition-opacity duration-150 pointer-events-none"
        style={{
          backgroundColor: skyColor,
          opacity: isDone ? 0 : 1,
          zIndex: 5,
        }}
      />
      <CloudShaderOverlay
        fade={isLoading ? 1.0 : 0.0}
        transitionSpeed={CLOUD_TRANSITION_SPEED}
        skyColor={skyColor}
        holeShape="kirby-logo"
        zIndex={10}
      />

      {/* Center Stage: Reversed Kirby Wordmark -> Upright Kirby Icon -> Seamless Cloud Hole Handoff */}
      <div
        ref={lottieWrapperRef}
        className="absolute left-1/2 top-1/2 z-20 pointer-events-none select-none will-change-transform"
        style={{
          width: "min(92vh, 95.68vw)",
          height: "min(92vh, 95.68vw)",
          transform: "translate(-50%, -50%) scale(1)",
          opacity: lottieReady ? 1 : 0,
          transition: isLoading ? "opacity 220ms ease-out" : undefined,
        }}
      >
        {/* Inner sub-pixel offset shifts the t=10 icon center (253.09, 261.05) to exact (250, 250) = (50vw, 50vh) */}
        <div
          className="w-full h-full"
          style={{
            transform: "translate(-0.618%, -2.210%)",
            filter:
              "brightness(0.06) drop-shadow(0 4px 22px rgba(255, 255, 255, 0.45))",
          }}
        >
          <DotLottieReact
            src="/kirby-logo.lottie"
            autoplay={false}
            loop={false}
            useFrameInterpolation
            dotLottieRefCallback={handleDotLottieRef}
            style={{ width: "100%", height: "100%" }}
          />
        </div>
      </div>

      {/* Bottom HUD Overlay - Aerospace Flap Message and Split-Flap Counter positioned cleanly below center logo */}
      <div
        className="absolute inset-x-0 bottom-7 sm:bottom-11 z-20 flex flex-col items-center justify-end gap-3.5 sm:gap-5 px-4 pointer-events-none transition-all duration-200 ease-out"
        style={{
          opacity: isDone ? 0 : 1,
          transform: isDone ? "translateY(12px) scale(0.96)" : "translateY(0) scale(1)",
        }}
      >
        {/* Aerospace Message Flap */}
        <SplitFlapText
          words={FLIGHT_TELEMETRY}
          padTo={14}
          align="center"
          intro={false}
          flipDuration={0.06}
          stagger={0.02}
          cycleDelay={1050}
          flipsPerChar={3}
          fontSize="clamp(12px, 2.4vw, 24px)"
          tileColor="#0a0f1d"
          textColor="#f8fafc"
          tileRadius={6}
          gap={3}
          glare={0.4}
          depth={0.6}
          tileStyle="board"
        />

        {/* Counter Section Using Split-Flaps */}
        <div className="flex items-center gap-3 sm:gap-5">
          <Bracket
            className={cn(
              "h-8 sm:h-10",
              isDark ? "fill-white/60" : "fill-gray-800/70",
            )}
          />

          <div className="flex flex-col items-center gap-1.5">
            <SplitFlapText
              words={COUNTER_STEPS}
              padTo={4}
              align="right"
              intro={false}
              loop={false}
              flipDuration={0.05}
              stagger={0.01}
              cycleDelay={365}
              flipsPerChar={0}
              fontSize="clamp(18px, 3.8vw, 36px)"
              tileColor="#0a0f1d"
              textColor="#f8fafc"
              tileRadius={6}
              gap={3}
              glare={0.4}
              depth={0.6}
              tileStyle="board"
            />

            <div
              className={cn(
                "w-full h-[2px] rounded-full overflow-hidden mt-1",
                isDark ? "bg-white/10" : "bg-gray-900/10",
              )}
            >
              <div
                ref={progressBarRef}
                className="h-full bg-[#C1121F] rounded-full"
                style={{
                  transformOrigin: "0 50%",
                  transform: "scaleX(0)",
                }}
              />
            </div>
          </div>

          <Bracket
            flip
            className={cn(
              "h-8 sm:h-10",
              isDark ? "fill-white/60" : "fill-gray-800/70",
            )}
          />
        </div>
      </div>
    </div>
  );
}
