"use client";

import React, { useEffect, useRef, useState } from "react";
import {
  motion,
  MotionValue,
  useInView,
  useMotionValueEvent,
  useSpring,
  useTransform,
} from "framer-motion";
import { useTheme } from "@/context/ThemeProvider";

interface WhalePlayerProps {
  slotId: string;
  srcUrl: string | null;
  active: boolean;
  initialDelayMs: number;
  cooldownMs: number;
  playbackRate?: number;
  flipX?: boolean;
  tiltDeg?: number;
  featherSides?: boolean;
  className: string;
  atmosphericFilter?: string;
}

/**
 * Single staggered `Whale.webm` instance synced to an alternating play -> cooldown schedule.
 * Automatically pauses cleanly when offscreen or outside the Ocean phase.
 */
function AlternatingWhalePlayer({
  slotId,
  srcUrl,
  active,
  initialDelayMs,
  cooldownMs,
  playbackRate = 1,
  flipX = false,
  tiltDeg = 0,
  featherSides = false,
  className,
  atmosphericFilter,
}: WhalePlayerProps) {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const timerRef = useRef<number | null>(null);
  const [isPlaying, setIsPlaying] = useState(false);

  const clearScheduledTimer = () => {
    if (timerRef.current !== null) {
      window.clearTimeout(timerRef.current);
      timerRef.current = null;
    }
  };

  useEffect(() => {
    const v = videoRef.current;
    if (!v) return;
    v.playbackRate = playbackRate;
  }, [playbackRate]);

  useEffect(() => {
    const v = videoRef.current;
    clearScheduledTimer();

    if (!active || !v || !srcUrl) {
      setIsPlaying(false);
      if (v) {
        v.pause();
        try {
          v.currentTime = 0;
        } catch {
          // Ignore seek errors before metadata is loaded
        }
      }
      return;
    }

    const triggerJump = () => {
      const node = videoRef.current;
      if (!node) return;
      try {
        // Start slightly into the breach curve (0.35s) so whales emerge promptly on cue
        node.currentTime = 0.35;
      } catch {
        // Ignore seek errors if not yet seekable
      }
      node.playbackRate = playbackRate;
      setIsPlaying(true);
      node.play().catch(() => {
        setIsPlaying(false);
      });
    };

    timerRef.current = window.setTimeout(triggerJump, initialDelayMs);

    return () => {
      clearScheduledTimer();
      v.pause();
    };
  }, [active, initialDelayMs, playbackRate, srcUrl]);

  const handleEnded = () => {
    setIsPlaying(false);
    clearScheduledTimer();
    if (!active) return;

    timerRef.current = window.setTimeout(() => {
      const node = videoRef.current;
      if (!node || !active) return;
      try {
        node.currentTime = 0.35;
      } catch {
        // Ignore seek errors
      }
      node.playbackRate = playbackRate;
      setIsPlaying(true);
      node.play().catch(() => {
        setIsPlaying(false);
      });
    }, cooldownMs);
  };

  const verticalMask =
    "linear-gradient(to bottom, black 0%, black 78%, rgba(0,0,0,0.48) 90%, transparent 100%)";

  return (
    <div
      data-whale-slot={slotId}
      className={`pointer-events-none absolute aspect-video transition-opacity duration-500 ${className}`}
      style={{
        opacity: active && isPlaying ? undefined : 0,
        transform: `${flipX ? "scaleX(-1)" : ""} ${tiltDeg ? `rotate(${tiltDeg}deg)` : ""}`.trim() || undefined,
        WebkitMaskImage: featherSides ? verticalMask : undefined,
        maskImage: featherSides ? verticalMask : undefined,
        filter: atmosphericFilter,
      }}
    >
      <video
        ref={videoRef}
        src={srcUrl ?? undefined}
        className="h-full w-full object-contain drop-shadow-[0_14px_26px_rgba(3,16,32,0.45)]"
        muted
        playsInline
        preload={srcUrl ? "auto" : "none"}
        onEnded={handleEnded}
      />
    </div>
  );
}

interface MayonOrbitOceanSectionProps {
  sectionRef: React.RefObject<HTMLDivElement>;
  orbitProgress: MotionValue<number>;
  enterProgress: MotionValue<number>;
}

export default function MayonOrbitOceanSection({
  sectionRef,
  orbitProgress,
  enterProgress,
}: MayonOrbitOceanSectionProps) {
  const { theme } = useTheme();
  const isDark = theme === "dark";
  const isInView = useInView(sectionRef, { margin: "450px 0px 450px 0px" });
  const [whalesActive, setWhalesActive] = useState(false);
  const [whaleSrcUrl, setWhaleSrcUrl] = useState<string | null>(null);
  const whaleBlobRequestedRef = useRef(false);

  // Fetch /Whale.webm once into a shared Blob URL so all 4 players share 1 network request
  useEffect(() => {
    if ((!isInView && !whalesActive) || whaleBlobRequestedRef.current) return;
    whaleBlobRequestedRef.current = true;
    let objectUrl: string | null = null;
    let cancelled = false;

    fetch("/Whale.webm")
      .then((res) => {
        if (!res.ok) throw new Error("Failed to fetch Whale.webm");
        return res.blob();
      })
      .then((blob) => {
        if (cancelled) return;
        objectUrl = URL.createObjectURL(blob);
        setWhaleSrcUrl(objectUrl);
      })
      .catch(() => {
        if (!cancelled) setWhaleSrcUrl("/Whale.webm");
      });

    return () => {
      cancelled = true;
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [isInView, whalesActive]);

  // Silky damped orbital progress matching the 3D HeroMayonAtmosphere camera glide
  const smoothOrbit = useSpring(orbitProgress, { stiffness: 170, damping: 26, mass: 0.32 });

  // Enable alternating whale jumps once the orbit brings the ocean into view
  useMotionValueEvent(orbitProgress, "change", (v) => {
    const shouldPlay = (isInView || enterProgress.get() >= 0.7) && v >= 0.24 && v <= 0.90;
    setWhalesActive((prev) => (prev === shouldPlay ? prev : shouldPlay));
  });

  useEffect(() => {
    if (!isInView && enterProgress.get() < 0.7) {
      setWhalesActive(false);
    } else {
      const v = orbitProgress.get();
      setWhalesActive(v >= 0.24 && v <= 0.90);
    }
  }, [isInView, orbitProgress, enterProgress]);

  // Orbital DOM perspective chapter card rotating into place as circulation finishes
  const hudX = useTransform(
    smoothOrbit,
    [0, 0.26, 0.46, 0.72, 0.88],
    ["14vw", "3vw", "0vw", "0vw", "-8vw"],
    { clamp: true },
  );
  const hudRotateY = useTransform(
    smoothOrbit,
    [0.04, 0.26, 0.46, 0.72, 0.88],
    [26, 8, 0, 0, -20],
    { clamp: true },
  );
  const hudScale = useTransform(
    smoothOrbit,
    [0.10, 0.28, 0.70, 0.86],
    [0.94, 1, 1, 1.06],
    { clamp: true },
  );
  const hudOpacity = useTransform(
    smoothOrbit,
    [0.10, 0.24, 0.68, 0.82],
    [0, 1, 1, 0],
    { clamp: true },
  );

  // Era-style curved destination horizon timeline scrubbing across the 170° orbit
  const arcProgress = useTransform(smoothOrbit, [0.14, 0.74], [0.04, 1], {
    clamp: true,
  });
  const arcOpacity = useTransform(
    smoothOrbit,
    [0.12, 0.24, 0.68, 0.79],
    [0, 1, 1, 0],
    { clamp: true },
  );
  const arcY = useTransform(
    smoothOrbit,
    [0.12, 0.26, 0.70, 0.82],
    ["24px", "0px", "0px", "-14px"],
    { clamp: true },
  );
  const reticleLeft = useTransform(smoothOrbit, [0.14, 0.74], ["6%", "94%"], {
    clamp: true,
  });

  // Sea visibility window for staggered whales (full bright presence across Ocean Hold)
  const whalesGroupOpacity = useTransform(
    smoothOrbit,
    [0.24, 0.40, 0.76, 0.90],
    [0, 1, 1, 0],
    { clamp: true },
  );

  return (
    <div
      ref={sectionRef}
      id="ocean-orbit"
      aria-label="3D Mt. Mayon orbit and ocean vista"
      className="relative z-[32] -mt-[34vh] h-[400vh] w-full select-none bg-transparent"
    >
      <div
        className="sticky top-0 z-[10] h-screen w-full overflow-hidden"
        style={{ contain: "layout paint" }}
      >
        {/* Staggered & Infrequent Whales leaping serenely across each side of the ocean */}
        <motion.div
          className="pointer-events-none absolute inset-0 z-[15]"
          style={{ opacity: whalesGroupOpacity }}
        >
          {/* Distant left-coast flipped whale entering flush from left edge at horizon waterline */}
          <AlternatingWhalePlayer
            slotId="whale-1"
            srcUrl={whaleSrcUrl}
            active={whalesActive}
            initialDelayMs={350}
            cooldownMs={4400}
            playbackRate={0.92}
            flipX={true}
            tiltDeg={0}
            featherSides={true}
            className="bottom-[29vh] sm:bottom-[32vh] left-0 w-[clamp(112px,min(34vw,26vh),350px)] sm:w-[clamp(130px,min(28vw,28vh),350px)] lg:w-[min(22vw,28vh)] opacity-85"
            atmosphericFilter={
              isDark
                ? "brightness(1.02) saturate(0.85) contrast(1.02) drop-shadow(0 0 12px rgba(125,211,252,0.22))"
                : "brightness(1.04) saturate(0.82) contrast(0.92)"
            }
          />

          {/* Distant right-coast whale silhouette entering flush from right edge at horizon waterline */}
          <AlternatingWhalePlayer
            slotId="whale-2"
            srcUrl={whaleSrcUrl}
            active={whalesActive}
            initialDelayMs={2300}
            cooldownMs={4800}
            playbackRate={0.88}
            flipX={false}
            tiltDeg={0}
            featherSides={true}
            className="bottom-[30vh] sm:bottom-[33vh] right-0 w-[clamp(104px,min(31vw,24vh),310px)] sm:w-[clamp(120px,min(25vw,26vh),310px)] lg:w-[min(20vw,26vh)] opacity-78"
            atmosphericFilter={
              isDark
                ? "brightness(0.96) saturate(0.78) contrast(0.98) drop-shadow(0 0 10px rgba(125,211,252,0.18))"
                : "brightness(1.06) saturate(0.74) contrast(0.88)"
            }
          />

          {/* Foreground Right Whale (flush bottom-0 right-0, calm ~5.5s cadence) */}
          <AlternatingWhalePlayer
            slotId="whale-3"
            srcUrl={whaleSrcUrl}
            active={whalesActive}
            initialDelayMs={250}
            cooldownMs={3900}
            playbackRate={1.0}
            flipX={false}
            tiltDeg={0}
            className="bottom-0 right-0 w-[clamp(190px,min(62vw,54vh),760px)] sm:w-[clamp(220px,min(52vw,56vh),760px)] lg:w-[min(46vw,64vh)] max-w-[760px]"
            atmosphericFilter={
              isDark
                ? "brightness(1.12) contrast(1.05) drop-shadow(0 0 18px rgba(147,197,253,0.28))"
                : "brightness(1.02) contrast(1.04)"
            }
          />

          {/* Foreground Left Counter Whale (flipped & flush bottom-0 left-0, calm ~5.8s cadence) */}
          <AlternatingWhalePlayer
            slotId="whale-4"
            srcUrl={whaleSrcUrl}
            active={whalesActive}
            initialDelayMs={1800}
            cooldownMs={4200}
            playbackRate={0.95}
            flipX={true}
            tiltDeg={0}
            className="bottom-0 left-0 w-[clamp(180px,min(58vw,50vh),680px)] sm:w-[clamp(205px,min(48vw,52vh),680px)] lg:w-[min(42vw,60vh)] max-w-[680px]"
            atmosphericFilter={
              isDark
                ? "brightness(1.10) contrast(1.05) drop-shadow(0 0 16px rgba(147,197,253,0.24))"
                : "brightness(1.02) contrast(1.04)"
            }
          />

          {/* Subtle translucent foreground sea-spray haze softening lower dive waterline */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 bottom-0 h-[12vh]"
            style={{
              background: isDark
                ? "linear-gradient(to top, rgba(6,18,38,0.68) 0%, rgba(10,32,64,0.22) 55%, transparent 100%)"
                : "linear-gradient(to top, rgba(168,202,230,0.58) 0%, rgba(208,230,245,0.20) 55%, transparent 100%)",
            }}
          />
        </motion.div>

        {/* Orbital 3D Site Chapter Beat */}
        <motion.div
          className="pointer-events-none absolute inset-x-0 top-[max(72px,9vh)] sm:top-24 z-[30] px-5 sm:px-10 xl:pl-28 will-change-transform"
          style={{
            perspective: "1200px",
            x: hudX,
            rotateY: hudRotateY,
            scale: hudScale,
            opacity: hudOpacity,
            transformOrigin: "left center",
          }}
        >
          <div className="max-w-lg">
            <p className="font-inter-tight text-[10px] sm:text-xs uppercase tracking-[0.26em] font-semibold text-sky-900/85 dark:text-sky-200/85 drop-shadow-sm transition-colors duration-300">
              Everything&apos;s happening so fast!
            </p>
            <h2 className="mt-2 font-instrument-serif italic text-[clamp(1.65rem,min(5.5vw,9.5vh),4.1rem)] leading-[0.9] tracking-[-0.025em] text-slate-900 dark:text-white drop-shadow-[0_2px_18px_rgba(255,255,255,0.75)] dark:drop-shadow-[0_6px_22px_rgba(2,10,28,0.85)] transition-colors duration-300">
              Sometimes I don&apos;t know where it might lead me.
            </h2>
          </div>
        </motion.div>

        {/* Minimal horizon trajectory arc */}
        <motion.div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 bottom-6 sm:bottom-8 z-[27] px-5 sm:px-10 text-slate-800/80 dark:text-sky-100/80 will-change-transform transition-colors duration-300"
          style={{ opacity: arcOpacity, y: arcY }}
        >
          <div className="mx-auto max-w-4xl">
            <div className="relative w-full">
              <svg
                viewBox="0 0 720 68"
                className="w-full h-10 sm:h-12 overflow-visible"
                fill="none"
              >
                <path
                  d="M 24 58 Q 360 4 696 58"
                  stroke="currentColor"
                  strokeOpacity="0.22"
                  strokeWidth="1"
                  strokeDasharray="3 5"
                />
                <motion.path
                  d="M 24 58 Q 360 4 696 58"
                  stroke="currentColor"
                  strokeOpacity="0.65"
                  strokeWidth="1"
                  style={{ pathLength: arcProgress }}
                />
              </svg>

              {/* Orbiting diamond position indicator */}
              <motion.div
                className="absolute top-[18%] -translate-x-1/2 -translate-y-1/2"
                style={{ left: reticleLeft }}
              >
                <span className="block h-2 w-2 rotate-45 border border-current bg-current" />
              </motion.div>
            </div>
          </div>
        </motion.div>

      </div>
    </div>
  );
}
