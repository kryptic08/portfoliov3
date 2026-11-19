"use client";

import React, { useEffect, useRef, useState } from "react";
import { motion, useMotionValueEvent, useScroll, useTransform } from "framer-motion";

interface LowerFreefallOverlayProps {
  containerRef: React.RefObject<HTMLDivElement | null>;
}

const WIND_STREAKS = [
  { left: "14%", top: "18%", h: 110, dur: "1.35s", delay: "0s" },
  { left: "26%", top: "55%", h: 150, dur: "1.6s", delay: "0.35s" },
  { left: "42%", top: "12%", h: 95, dur: "1.25s", delay: "0.18s" },
  { left: "63%", top: "48%", h: 140, dur: "1.45s", delay: "0.52s" },
  { left: "77%", top: "24%", h: 120, dur: "1.3s", delay: "0.12s" },
  { left: "88%", top: "62%", h: 135, dur: "1.55s", delay: "0.4s" },
];

export default function LowerFreefallOverlay({
  containerRef,
}: LowerFreefallOverlayProps) {
  const { scrollYProgress } = useScroll({
    target: containerRef,
    offset: ["start center", "end end"],
  });

  const videoRef = useRef<HTMLVideoElement>(null);
  const [active, setActive] = useState(false);
  const [glitchPulse, setGlitchPulse] = useState(false);

  // Midground drift weaving subtly behind TechStack typography & icons, centering before Quote -> GrassFooter water plunge
  const x = useTransform(
    scrollYProgress,
    [0, 0.18, 0.48, 0.76, 0.90, 1],
    ["10vw", "16vw", "-14vw", "10vw", "0vw", "0vw"],
    { clamp: true },
  );
  const y = useTransform(
    scrollYProgress,
    [0, 0.14, 0.65, 0.88, 1],
    ["-26vh", "-2vh", "8vh", "18vh", "30vh"],
    { clamp: true },
  );
  const rotate = useTransform(
    scrollYProgress,
    [0, 0.35, 0.72, 0.95, 1],
    [-22, 14, -12, -6, -8],
    { clamp: true },
  );
  const scale = useTransform(
    scrollYProgress,
    [0, 0.25, 0.82, 1],
    [0.78, 0.94, 0.96, 0.84],
    { clamp: true },
  );
  const opacity = useTransform(
    scrollYProgress,
    [0, 0.07, 0.18, 0.82, 0.93, 0.995],
    [0, 0.78, 0.86, 0.88, 0.34, 0],
    { clamp: true },
  );
  const windOpacity = useTransform(
    scrollYProgress,
    [0, 0.12, 0.86, 0.98],
    [0, 0.5, 0.65, 0],
    { clamp: true },
  );

  useMotionValueEvent(scrollYProgress, "change", (v) => {
    const isNowActive = v > 0.01 && v < 0.995;
    if (isNowActive !== active) {
      setActive(isNowActive);
    }
    const isGlitching = v > 0.84 && v < 0.98;
    if (isGlitching !== glitchPulse) {
      setGlitchPulse(isGlitching);
    }
  });

  useEffect(() => {
    const vid = videoRef.current;
    if (!vid) return;
    if (active) {
      vid.play().catch(() => {});
    } else {
      vid.pause();
    }
  }, [active]);

  return (
    <motion.div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-[18] overflow-hidden"
      style={{ opacity }}
    >
      {/* Subtle upward-rushing wind velocity streaks */}
      <motion.div className="absolute inset-0" style={{ opacity: windOpacity }}>
        {WIND_STREAKS.map((s, idx) => (
          <div
            key={idx}
            className="absolute w-[1.5px] rounded-full bg-gradient-to-t from-transparent via-sky-300/35 to-transparent"
            style={{
              left: s.left,
              top: s.top,
              height: `${s.h}px`,
              animation: `freefall-wind ${s.dur} linear ${s.delay} infinite`,
            }}
          />
        ))}
        {/* Soft depth cloud veil gliding behind figure */}
        <div
          className="absolute inset-x-0 top-[25%] h-64 opacity-25 blur-3xl"
          style={{
            background:
              "radial-gradient(ellipse 65% 45% at 50% 50%, rgba(148,185,235,0.22), transparent 72%)",
          }}
        />
      </motion.div>

      {/* Midground tumbling Suit Guy */}
      <motion.div
        className="fixed left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 will-change-transform"
        style={{ x, y, rotate, scale }}
      >
        <div
          className="relative h-[clamp(140px,36vw,340px)] w-[clamp(180px,min(48vw,52vh),500px)] aspect-[16/10]"
          style={
            glitchPulse
              ? {
                  filter:
                    "drop-shadow(-8px 0 0 rgba(56,189,248,0.8)) drop-shadow(8px 0 0 rgba(249,115,22,0.8)) contrast(1.25)",
                  animation: "suit-glitch-jitter 0.14s steps(2) infinite",
                }
              : undefined
          }
        >
          <video
            ref={videoRef}
            className="h-full w-full object-contain drop-shadow-[0_18px_36px_rgba(2,6,23,0.45)]"
            loop
            muted
            playsInline
            preload={active ? "auto" : "none"}
          >
            {active && <source src="/mefall.webm?slot=lower" type="video/webm" />}
          </video>
        </div>
      </motion.div>

      <style jsx>{`
        @keyframes freefall-wind {
          0% {
            transform: translateY(35vh);
            opacity: 0;
          }
          25% {
            opacity: 0.7;
          }
          80% {
            opacity: 0.45;
          }
          100% {
            transform: translateY(-45vh);
            opacity: 0;
          }
        }
        @keyframes suit-glitch-jitter {
          0% {
            transform: translate(0px, 0px) skewX(0deg);
          }
          50% {
            transform: translate(-5px, 2px) skewX(4deg);
          }
          100% {
            transform: translate(4px, -2px) skewX(-3deg);
          }
        }
      `}</style>
    </motion.div>
  );
}
