"use client";

import React, { useState, useEffect, useCallback } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { useTheme } from "@/context/ThemeProvider";
import { cn } from "@/lib/utils";
import { CloudShaderOverlay } from "@/components/ui/cloud-shader";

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

// ── Bracket SVG (same as TechStackSection) ───────────────────────────────────
const Bracket = ({ className, flip = false }: { className?: string; flip?: boolean }) => (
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

export default function IntroAnimation({ onComplete, onSeventyFivePercent }: IntroAnimationProps) {
  const { theme } = useTheme();
  const [progress, setProgress] = useState(0);
  const [greetingIndex, setGreetingIndex] = useState(0);
  const [isLoading, setIsLoading] = useState(true);
  const [hasFinished, setHasFinished] = useState(false);
  const [shouldDisplayIntro, setShouldDisplayIntro] = useState(false);

  const isDark = theme === "dark";
  const skyColor = isDark ? "#0d1117" : "#9bbbe1";

  // Memoize onComplete to avoid re-triggers
  const stableOnComplete = useCallback(onComplete, []);
  const stableOnSeventyFive = useCallback(onSeventyFivePercent, []);

  // ── Session gate ─────────────────────────────────────────────────────────
  useEffect(() => {
    // ---- DEBUGGING OVERRIDE ----
    // Shows EVERY reload. To show only once per session:
    //   1. Comment out `setShouldDisplayIntro(true)` below
    //   2. Uncomment the sessionStorage block

    setShouldDisplayIntro(true);

    /*
    const seen = sessionStorage.getItem("introShownThisSession") === "true";
    if (!seen) {
      setShouldDisplayIntro(true);
      sessionStorage.setItem("introShownThisSession", "true");
    } else {
      stableOnComplete();
    }
    */
  }, [stableOnComplete]);

  // ── Progress counter + greeting cycle ────────────────────────────────────
  useEffect(() => {
    if (!shouldDisplayIntro || !isLoading || hasFinished) return;

    const duration = 2800;
    const tick = 28;
    const totalTicks = duration / tick;
    let ticks = 0;

    // Start on a random greeting
    setGreetingIndex(Math.floor(Math.random() * greetings.length));

    const interval = setInterval(() => {
      ticks++;
      const p = Math.min(100, Math.floor((ticks / totalTicks) * 100));
      setProgress(p);

      // Cycle greeting every ~18 ticks (~500ms)
      if (ticks % 18 === 0 && p < 100)
        setGreetingIndex((prev) => (prev + 1) % greetings.length);

      if (p >= 100) {
        clearInterval(interval);
        // Fire the 75% callback (starts hero section pre-rendering)
        stableOnSeventyFive();
        setTimeout(() => {
          setIsLoading(false);
        }, 400);
      }
    }, tick);

    return () => clearInterval(interval);
  }, [shouldDisplayIntro, isLoading, hasFinished, stableOnSeventyFive]);

  // ── Cloud dissolves → unmount after CSS opacity transition finishes ──────
  useEffect(() => {
    if (isLoading) return;
    // The CSS opacity transition on the wrapper is 1200ms.
    // Wait for it to complete, then fully unmount and mark finished.
    const t = setTimeout(() => {
      setHasFinished(true);
      stableOnComplete();
    }, 1400);
    return () => clearTimeout(t);
  }, [isLoading, stableOnComplete]);

  // ── Scroll lock ───────────────────────────────────────────────────────────
  useEffect(() => {
    if (shouldDisplayIntro && !hasFinished) {
      document.body.style.overflow = "hidden";
    } else {
      document.body.style.overflow = "";
      window.scrollTo(0, 0);
    }
    return () => { document.body.style.overflow = ""; };
  }, [shouldDisplayIntro, hasFinished]);

  if (!shouldDisplayIntro || hasFinished) return null;

  const isDone = !isLoading;

  return (
    <div
      className="fixed inset-0 z-[9999] overflow-hidden pointer-events-none transition-opacity duration-[1200ms] ease-out"
      style={{ opacity: isDone ? 0 : 1 }}
    >
      {/* ── CSS SKY BLOCKER ──────────────────────────────────────────────── */}
      <div
        className="absolute inset-0 w-full h-full"
        style={{ background: skyColor, zIndex: 5 }}
      />

      {/* ── CloudShaderOverlay ───────────────────────────────────────────── */}
      <CloudShaderOverlay
        fade={isLoading ? 1.0 : 0.0}
        transitionSpeed={2.0}
        skyColor={skyColor}
        zIndex={10}
      />

      {/* ── UI Content ───────────────────────────────────────────────────── */}
      <div className="absolute inset-0 z-20 flex flex-col items-center justify-center gap-8 sm:gap-12 px-4 pointer-events-none">

        {/* ── Cycling Greeting ─────────────────────────────────────────── */}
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
                  isDark ? "text-white" : "text-gray-900"
                )}
                style={{ textShadow: isDark ? "0 4px 12px rgba(0,0,0,0.4)" : "none" }}
              >
                {greetings[greetingIndex].word}
              </span>
              <span
                className={cn(
                  "text-[10px] sm:text-xs uppercase tracking-[0.35em] font-semibold",
                  isDark ? "text-white/30" : "text-gray-900/35"
                )}
              >
                {greetings[greetingIndex].lang}
              </span>
            </motion.div>
          </AnimatePresence>
        </div>

        {/* ── Bracket-framed counter ───────────────────────────────────── */}
        <motion.div
          className="flex items-center gap-4 sm:gap-7"
          animate={{
            opacity: isDone ? 0 : 1,
            y: isDone ? 24 : 0,
          }}
          transition={{ duration: 0.5, ease: [0.76, 0, 0.24, 1] }}
        >
          <Bracket
            className={cn("h-10 sm:h-14", isDark ? "fill-white/60" : "fill-gray-800/70")}
          />

          <div className="flex flex-col items-center min-w-[7rem] sm:min-w-[9rem] gap-2">
            {/* Percentage */}
            <span className={cn(
              "font-instrument-sans tabular-nums leading-none font-bold tracking-tighter drop-shadow-2xl",
              "text-[clamp(2.2rem,8vw,4.5rem)]",
              isDark ? "text-white" : "text-gray-900"
            )}
            style={{ textShadow: isDark ? "0 4px 12px rgba(0,0,0,0.4)" : "none" }}
            >
              {progress}
              <span className="text-[0.4em] font-semibold opacity-45 ml-0.5">%</span>
            </span>

            {/* Progress bar */}
            <div className={cn("w-full h-[2px] rounded-full overflow-hidden", isDark ? "bg-white/10" : "bg-gray-900/10")}>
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
            className={cn("h-10 sm:h-14", isDark ? "fill-white/60" : "fill-gray-800/70")}
          />
        </motion.div>

      </div>
    </div>
  );
}