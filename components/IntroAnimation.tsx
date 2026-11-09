"use client";

import React, { useState, useEffect, useRef } from "react";
import { useTheme } from "@/context/ThemeProvider";
import { cn } from "@/lib/utils";
import { CloudShaderOverlay } from "@/components/ui/cloud-shader";
import { shouldPlayHomeIntro, markHomeIntroConsumed } from "@/lib/intro";
import { SplitFlapText } from "@/components/ui/SplitFlapText";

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

  // Plays ONLY on first site load or when the homepage is reloaded. Skipped during in-app page transitions.
  const [shouldDisplayIntro] = useState(() => shouldPlayHomeIntro());

  useEffect(() => {
    if (!shouldDisplayIntro) {
      setHasFinished(true);
      setIsLoading(false);
      onSeventyFiveRef.current?.();
      onCompleteRef.current?.();
    } else {
      markHomeIntroConsumed();
    }
  }, [shouldDisplayIntro]);

  const hasTriggeredSeventyFive = useRef(false);
  const hasQueuedCompletion = useRef(false);
  const startTimeRef = useRef<number | null>(null);
  const progressBarRef = useRef<HTMLDivElement | null>(null);

  const isDark = theme === "dark";
  const skyColor = isDark ? "#0d1117" : "#9bbbe1";

  const onCompleteRef = useRef(onComplete);
  const onSeventyFiveRef = useRef(onSeventyFivePercent);
  useEffect(() => {
    onCompleteRef.current = onComplete;
    onSeventyFiveRef.current = onSeventyFivePercent;
  }, [onComplete, onSeventyFivePercent]);

  // ── Strict 3-Second Timer (Starts Instantly) ────────────────────────────
  useEffect(() => {
    if (!shouldDisplayIntro || !isLoading || hasFinished) return;

    let frameId = 0;
    const DURATION = 3000; // Exactly 3.0 seconds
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
        setTimeout(() => setIsLoading(false), 120);
      }
    };

    const elapsedAlready = Math.max(0, performance.now() - startTimeRef.current);
    const t75 = setTimeout(
      triggerSeventyFive,
      Math.max(0, Math.round(DURATION * 0.75 - elapsedAlready)),
    );
    const t100 = setTimeout(
      triggerComplete,
      Math.max(0, Math.round(DURATION - elapsedAlready)),
    );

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
      clearTimeout(t75);
      clearTimeout(t100);
    };
  }, [shouldDisplayIntro, isLoading, hasFinished]);

  // ── Graceful Unmount after Cloud Dispersal ──────────────────────────────
  const [fadeOutVeil, setFadeOutVeil] = useState(false);

  useEffect(() => {
    if (isLoading) return;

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
      <CloudShaderOverlay
        fade={isLoading ? 1.0 : 0.0}
        transitionSpeed={1.0}
        skyColor={skyColor}
        zIndex={10}
      />

      {/* UI Overlay - Flap Message and Flap Counter */}
      <div
        className="absolute inset-0 z-20 flex flex-col items-center justify-center gap-8 sm:gap-12 px-4 pointer-events-none transition-opacity duration-500 ease-out"
        style={{ opacity: isDone ? 0 : 1 }}
      >
        {/* Aerospace Message Flap (as-is, no container, no telemetry pill, no logo) */}
        <SplitFlapText
          words={FLIGHT_TELEMETRY}
          padTo={14}
          align="center"
          intro={false}
          flipDuration={0.06}
          stagger={0.02}
          cycleDelay={600}
          flipsPerChar={3}
          fontSize="clamp(20px, 4vw, 36px)"
          tileColor="#0a0f1d"
          textColor="#f8fafc"
          tileRadius={6}
          gap={5}
          glare={0.4}
          depth={0.6}
          tileStyle="board"
        />

        {/* Counter Section Using Split-Flaps */}
        <div className="flex items-center gap-3 sm:gap-6">
          <Bracket
            className={cn(
              "h-9 sm:h-12",
              isDark ? "fill-white/60" : "fill-gray-800/70",
            )}
          />

          <div className="flex flex-col items-center gap-2">
            <SplitFlapText
              words={COUNTER_STEPS}
              padTo={4}
              align="right"
              intro={false}
              loop={false}
              flipDuration={0.05}
              stagger={0.01}
              cycleDelay={180}
              flipsPerChar={0}
              fontSize="clamp(26px, 5.5vw, 48px)"
              tileColor="#0a0f1d"
              textColor="#f8fafc"
              tileRadius={6}
              gap={4}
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
                className="h-full bg-emerald-400 rounded-full"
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
              "h-9 sm:h-12",
              isDark ? "fill-white/60" : "fill-gray-800/70",
            )}
          />
        </div>
      </div>
    </div>
  );
}
