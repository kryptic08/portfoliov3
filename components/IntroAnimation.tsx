"use client";

import React, { useState, useEffect, useCallback, useRef } from "react";
import dynamic from "next/dynamic";
import { motion, AnimatePresence } from "framer-motion";
import { useTheme } from "@/context/ThemeProvider";
import { cn } from "@/lib/utils";
import MetallicPaint from "./MetalicGradient";
import logo from "@/public/kirby-icon-logo.svg";

const CloudShaderOverlay = dynamic(
  () =>
    import("@/components/ui/cloud-shader").then(
      (mod) => mod.CloudShaderOverlay,
    ),
  { ssr: false, loading: () => null },
);

// ── Hello in many languages ──────────────────────────────────────────────────
const greetings = [
  { word: "Hello", lang: "English" },
  { word: "Hola", lang: "Español" },
  { word: "Bonjour", lang: "Français" },
  { word: "こんにちは", lang: "日本語" },
  { word: "안녕하세요", lang: "한국어" },
  { word: "Ciao", lang: "Italiano" },
  { word: "Hallo", lang: "Deutsch" },
  { word: "Olá", lang: "Português" },
  { word: "Привет", lang: "Русский" },
  { word: "مرحبا", lang: "العربية" },
  { word: "你好", lang: "中文" },
  { word: "Mabuhay", lang: "Filipino" },
  { word: "Namaste", lang: "हिन्दी" },
  { word: "Xin chào", lang: "Tiếng Việt" },
  { word: "Sawatdee", lang: "ไทย" },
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

  const [progress, setProgress] = useState(0);
  const [greetingIndex, setGreetingIndex] = useState(0);
  const [isLoading, setIsLoading] = useState(true);
  const [hasFinished, setHasFinished] = useState(false);

  // Hardcoded to true for demo (swap with sessionStorage logic if you want 1-per-session)
  const [shouldDisplayIntro] = useState(true);

  const hasTriggeredSeventyFive = useRef(false);
  const hasQueuedCompletion = useRef(false);
  const startTimeRef = useRef<number | null>(null);

  const isDark = theme === "dark";
  const skyColor = isDark ? "#0d1117" : "#9bbbe1";

  const stableOnComplete = useCallback(onComplete, [onComplete]);
  const stableOnSeventyFive = useCallback(onSeventyFivePercent, [
    onSeventyFivePercent,
  ]);

  // ── 1. Fast-cycling Greetings ──────────────────────────────────────────────
  useEffect(() => {
    if (!shouldDisplayIntro || hasFinished) return;

    setGreetingIndex(Math.floor(Math.random() * greetings.length));

    // Fast interval fits nicely inside the strict 3-second window
    const interval = setInterval(() => {
      setGreetingIndex((prev) => (prev + 1) % greetings.length);
    }, 450);

    return () => clearInterval(interval);
  }, [shouldDisplayIntro, hasFinished]);

  // ── 2. Strict 3-Second Timer (Starts Instantly) ────────────────────────────
  useEffect(() => {
    if (!shouldDisplayIntro || !isLoading || hasFinished) return;

    let frameId = 0;
    const DURATION = 3000; // Exactly 3.0 seconds

    const animateProgress = (now: number) => {
      if (!startTimeRef.current) startTimeRef.current = now;

      const elapsed = now - startTimeRef.current;
      const targetProgress = Math.min((elapsed / DURATION) * 100, 100);

      setProgress(targetProgress);

      if (!hasTriggeredSeventyFive.current && targetProgress >= 75) {
        hasTriggeredSeventyFive.current = true;
        stableOnSeventyFive();
      }

      if (targetProgress >= 100) {
        if (!hasQueuedCompletion.current) {
          hasQueuedCompletion.current = true;
          // Add a tiny visual beat at 100% before triggering the fade out
          setTimeout(() => setIsLoading(false), 150);
        }
      } else {
        frameId = requestAnimationFrame(animateProgress);
      }
    };

    frameId = requestAnimationFrame(animateProgress);
    return () => cancelAnimationFrame(frameId);
  }, [shouldDisplayIntro, isLoading, hasFinished, stableOnSeventyFive]);

  // ── 3. Graceful Unmount ────────────────────────────────────────────────────
  useEffect(() => {
    if (isLoading) return;

    // CSS transition duration is 1200ms. Wait for it to clear.
    const t = setTimeout(() => {
      setHasFinished(true);
      stableOnComplete();
    }, 1250);

    return () => clearTimeout(t);
  }, [isLoading, stableOnComplete]);

  // ── 4. Scroll Lock ─────────────────────────────────────────────────────────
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
      className="fixed inset-0 z-[9999] overflow-hidden pointer-events-none transition-opacity duration-[1200ms] ease-in-out"
      style={{ opacity: isDone ? 0 : 1 }}
    >
      {/* Fallback instant CSS background */}
      <div
        className="absolute inset-0 w-full h-full"
        style={{ background: skyColor, zIndex: 5 }}
      />

      <CloudShaderOverlay
        fade={isLoading ? 1.0 : 0.0}
        transitionSpeed={1.8}
        skyColor={skyColor}
        zIndex={10}
      />

      {/* UI Overlay */}
      <div className="absolute inset-0 z-20 flex flex-col items-center justify-center gap-8 sm:gap-12 px-4 pointer-events-none">
        <div className="relative h-[8rem] sm:h-[12rem] flex items-center justify-center">
          <AnimatePresence mode="wait">
            <motion.div
              key={greetingIndex}
              className="flex flex-col items-center gap-1"
              initial={{ opacity: 0, y: 30, filter: "blur(8px)" }}
              animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
              exit={{ opacity: 0, y: -30, filter: "blur(8px)" }}
              transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
            >
              <span
                className={cn(
                  "font-instrument-serif leading-none tracking-tight drop-shadow-2xl",
                  "text-[clamp(2.5rem,10vw,5rem)]",
                  isDark ? "text-white" : "text-gray-900",
                )}
                style={{
                  textShadow: isDark ? "0 4px 12px rgba(0,0,0,0.4)" : "none",
                }}
              >
                {greetings[greetingIndex].word}
              </span>
              <span
                className={cn(
                  "text-[10px] sm:text-xs uppercase tracking-[0.35em] font-semibold",
                  isDark ? "text-white/30" : "text-gray-900/35",
                )}
              >
                {greetings[greetingIndex].lang}
              </span>
            </motion.div>
          </AnimatePresence>
        </div>

        <motion.div
          className="relative w-[min(78vw,420px)] h-[min(24vh,240px)] sm:w-[min(62vw,460px)] sm:h-[min(28vh,280px)] rounded-[24px] overflow-hidden"
          initial={{ opacity: 0, y: 20, scale: 1.05 }}
          animate={{ opacity: isDone ? 0 : 1, y: isDone ? 22 : 0, scale: isDone ? 0.72 : 0.9 }}
          transition={{ duration: 0.65, ease: [0.22, 1, 0.36, 1], delay: 0.08 }}
        >
          <MetallicPaint
            imageSrc={typeof logo === "string" ? logo : logo.src}
            seed={25.18}
            scale={4}
            patternSharpness={1.3}
            noiseScale={0.5}
            speed={0.3}
            liquid={0.75}
            mouseAnimation={false}
            brightness={2}
            contrast={0.6}
            refraction={0.01}
            blur={0.055}
            chromaticSpread={2}
            fresnel={1}
            angle={0}
            waveAmplitude={1}
            distortion={1}
            contour={0.2}
            lightColor="#d104db"
            darkColor="#910c0c"
            tintColor="#263fbf"
          />
        </motion.div>

        <motion.div
          className="flex items-center gap-4 sm:gap-7"
          animate={{ opacity: isDone ? 0 : 1, y: isDone ? 24 : 0 }}
          transition={{ duration: 0.5, ease: [0.76, 0, 0.24, 1] }}
        >
          
          <Bracket
            className={cn(
              "h-10 sm:h-14",
              isDark ? "fill-white/60" : "fill-gray-800/70",
            )}
          />

          <div className="flex flex-col items-center min-w-[7rem] sm:min-w-[9rem] gap-2">
            
            <span
              className={cn(
                "font-instrument-sans tabular-nums leading-none font-bold tracking-tighter drop-shadow-2xl",
                "text-[clamp(2.2rem,8vw,4.5rem)]",
                isDark ? "text-white" : "text-gray-900",
              )}
              style={{
                textShadow: isDark ? "0 4px 12px rgba(0,0,0,0.4)" : "none",
              }}
            >
              {Math.floor(progress)}
              <span className="text-[0.4em] font-semibold opacity-45 ml-0.5">
                %
              </span>
            </span>

            <div
              className={cn(
                "w-full h-[2px] rounded-full overflow-hidden",
                isDark ? "bg-white/10" : "bg-gray-900/10",
              )}
            >
              <motion.div
                className="h-full bg-emerald-400 rounded-full"
                animate={{ scaleX: progress / 100 }}
                style={{ transformOrigin: "0 50%" }}
                transition={{ duration: 0.03, ease: "linear" }}
              />
            </div>
          </div>

          <Bracket
            flip
            className={cn(
              "h-10 sm:h-14",
              isDark ? "fill-white/60" : "fill-gray-800/70",
            )}
          />
        </motion.div>
      </div>
    </div>
  );
}
