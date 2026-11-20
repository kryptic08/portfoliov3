"use client";

import React, { useEffect, useRef, useState } from "react";
import {
  motion,
  MotionValue,
  useInView,
  useMotionValue,
  useMotionValueEvent,
  useSpring,
  useTransform,
} from "framer-motion";
import { SvgArrowLine } from "@/components/ui/EraMicro";
import { useTheme } from "@/context/ThemeProvider";
import BusExteriorOverlay from "./BusExteriorOverlay";

interface MayonBusRideSectionProps {
  sectionRef: React.RefObject<HTMLDivElement>;
  enterProgress: MotionValue<number>;
  progress: MotionValue<number>;
  exitProgress: MotionValue<number>;
}

export default function MayonBusRideSection({
  sectionRef,
  enterProgress,
  progress,
  exitProgress,
}: MayonBusRideSectionProps) {
  const { theme } = useTheme();
  const isDark = theme === "dark";
  const busShakeRef = useRef<HTMLDivElement>(null);

  const progressRef = useRef(0);
  const speedBoostRef = useRef(0);
  const lastProgressRef = useRef(0);

  const [viewport, setViewport] = useState({ w: 1440, h: 900 });
  const [isSceneActive, setIsSceneActive] = useState(false);
  const [isExteriorActive, setIsExteriorActive] = useState(false);
  const [reducedMotion, setReducedMotion] = useState(false);

  const isInView = useInView(sectionRef, {
    margin: "320px 0px 320px 0px",
  });

  // Match 3D HeroMayonAtmosphere damping response cleanly for lockstep parallax
  const p = useSpring(progress, {
    stiffness: 250,
    damping: 34,
    mass: 0.28,
  });

  useEffect(() => {
    const initialW = window.innerWidth || 1440;
    const initialH = window.innerHeight || 900;
    setViewport({ w: initialW, h: initialH });

    const syncViewport = () => {
      const nextW = window.innerWidth || 1440;
      const nextH = window.innerHeight || 900;
      setViewport((prev) => {
        // Ignore mobile URL bar retract/expand height jitters (<160px) when width is unchanged
        if (Math.abs(nextW - prev.w) <= 2 && Math.abs(nextH - prev.h) < 160) {
          return prev;
        }
        return { w: nextW, h: nextH };
      });
    };
    window.addEventListener("resize", syncViewport, { passive: true });

    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    const syncRm = () => setReducedMotion(mq.matches);
    syncRm();
    mq.addEventListener("change", syncRm);

    return () => {
      window.removeEventListener("resize", syncViewport);
      mq.removeEventListener("change", syncRm);
    };
  }, []);

  useMotionValueEvent(enterProgress, "change", (val) => {
    const active = isInView && val >= 0.45 && exitProgress.get() < 0.99;
    setIsSceneActive((prev) => (prev === active ? prev : active));
  });

  useMotionValueEvent(exitProgress, "change", (exitVal) => {
    const active = isInView && enterProgress.get() >= 0.45 && exitVal < 0.99;
    setIsSceneActive((prev) => (prev === active ? prev : active));
  });

  useEffect(() => {
    if (!isInView || exitProgress.get() >= 0.99) {
      setIsSceneActive(false);
    } else if (enterProgress.get() >= 0.45) {
      setIsSceneActive(true);
    }
  }, [isInView, enterProgress, exitProgress]);

  useMotionValueEvent(p, "change", (val) => {
    const delta = Math.abs(val - lastProgressRef.current);
    lastProgressRef.current = val;
    progressRef.current = val;
    speedBoostRef.current = Math.min(1, speedBoostRef.current + delta * 36);
    const extActive = val >= 0.69;
    setIsExteriorActive((prev) => (prev === extActive ? prev : extActive));
  });

  // Realistic multi-harmonic highway bus suspension shake + road vibration loop (zero React re-renders)
  useEffect(() => {
    const el = busShakeRef.current;
    if (!el) return;

    if (!isSceneActive || reducedMotion) {
      el.style.transform = "scale(1.06)";
      return;
    }

    let rafId: number | null = null;
    const t0 = performance.now();

    const tick = (now: number) => {
      const t = (now - t0) / 1000;
      speedBoostRef.current *= 0.92;

      const pr = progressRef.current;
      const settleIn = Math.max(0, Math.min(1, (pr - 0.12) / 0.18));
      const settleOut = 1 - Math.max(0, Math.min(1, (pr - 0.70) / 0.14));
      const shakeWeight = settleIn * settleOut;
      const driveAmp = (1.0 + speedBoostRef.current * 0.95) * shakeWeight;

      const bounceY =
        (Math.sin(t * 2.25) * 2.2 +
          Math.sin(t * 5.8 + 0.8) * 1.2 +
          Math.sin(t * 17.4) * 0.45 +
          Math.cos(t * 26.9) * 0.3) *
        driveAmp;
      const swayX =
        (Math.cos(t * 1.45) * 1.25 + Math.sin(t * 11.2) * 0.35) * driveAmp;
      const rollDeg =
        (Math.sin(t * 1.75) * 0.17 + Math.cos(t * 7.4) * 0.06) * driveAmp;

      el.style.transform = `translate3d(${swayX.toFixed(2)}px, ${bounceY.toFixed(2)}px, 0) rotate(${rollDeg.toFixed(3)}deg) scale(1.06)`;
      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => {
      if (rafId !== null) cancelAnimationFrame(rafId);
    };
  }, [isSceneActive, reducedMotion]);

  // Pre-fade container while zoomed inside transparent left glass (0 cabin pixels visible -> zero cut)
  const sceneOpacity = useTransform(enterProgress, [0.66, 0.88], [0, 1], {
    clamp: true,
  });

  // Compute full-width 16:9 coach stage for all desktop/landscape viewports (zero left/right feather bars);
  // keep ultrawide (>2.05) bounded vertically so upper/lower stickers and windows never crop off-screen.
  const vpAspect = viewport.w / Math.max(1, viewport.h);
  const isLandscape = vpAspect >= 1.45;
  const stageW = isLandscape ? Math.max(viewport.w, viewport.h * (16 / 9)) : viewport.w;
  const rawStageH = stageW * (9 / 16);
  const stageH =
    isLandscape && vpAspect > 2.05
      ? Math.min(rawStageH, viewport.h * 1.12)
      : rawStageH;
  const needsCabinSurround = stageH < viewport.h - 2 || stageW < viewport.w - 2;

  const entryScaleMv = useMotionValue(4.55);
  const shiftXMv = useMotionValue(0.1745 * 1600);
  const shiftYMv = useMotionValue(0.1528 * 900);
  const stageWMv = useMotionValue(1600);

  useEffect(() => {
    const winHalfW = (810 / 1920) * stageW * 0.5;
    const winHalfH = (480 / 1080) * stageH * 0.5;
    const minCoverScale =
      Math.max((viewport.w * 0.5) / Math.max(1, winHalfW), (viewport.h * 0.5) / Math.max(1, winHalfH)) *
      1.18;
    entryScaleMv.set(Math.max(4.55, minCoverScale));
    shiftXMv.set(0.1745 * stageW);
    shiftYMv.set(0.1528 * stageH);
    stageWMv.set(stageW);
  }, [viewport.w, viewport.h, stageW, stageH, entryScaleMv, shiftXMv, shiftYMv, stageWMv]);

  const lerpKeyframes = (t: number, stops: number[], values: number[]) => {
    if (t <= stops[0]) return values[0];
    for (let i = 0; i < stops.length - 1; i++) {
      if (t <= stops[i + 1]) {
        const u = (t - stops[i]) / Math.max(1e-6, stops[i + 1] - stops[i]);
        return values[i] + (values[i + 1] - values[i]) * u;
      }
    }
    return values[values.length - 1];
  };

  // ENTRY (p 0.00..0.35): Smooth pull-back from transparent left window (32.55%, 34.72%) into full 16:9 coach
  // HOLD (p 0.35..0.72): Full interior ride; tuck neatly inside exterior windows (0.94) as coach hull closes in
  const interiorScale = useTransform([p, entryScaleMv], ([v, es]: number[]) =>
    lerpKeyframes(
      v,
      [0.0, 0.11, 0.23, 0.35, 0.72, 0.92],
      [es, 1 + 0.38 * (es - 1), 1 + 0.107 * (es - 1), 1.0, 1.0, 0.94],
    ),
  );
  const interiorX = useTransform([p, shiftXMv], ([v, sx]: number[]) =>
    lerpKeyframes(v, [0.0, 0.11, 0.23, 0.35], [sx, sx * 0.858, sx * 0.367, 0]),
  );
  const interiorY = useTransform([p, shiftYMv], ([v, sy]: number[]) =>
    lerpKeyframes(v, [0.0, 0.11, 0.23, 0.35], [sy, sy * 0.796, sy * 0.306, 0]),
  );

  // OUT TRANSITION (p 0.72..0.92): Camera zooms OUT through the forward left window so the
  // theme-colored exterior closing side of the bus + WebP stickers fill the sticky stage, then
  // unsticks naturally on scroll so the bus rides upward right above #about without leaving a gap.
  const exteriorOpacity = useTransform(p, [0.71, 0.76], [0, 1], {
    clamp: true,
  });
  const exteriorZoomScale = useTransform([p, entryScaleMv], ([v, es]: number[]) =>
    lerpKeyframes(v, [0.72, 0.82, 0.92], [es, 1 + 0.38 * (es - 1), 1.0]),
  );
  const exteriorZoomX = useTransform([p, shiftXMv], ([v, sx]: number[]) =>
    lerpKeyframes(v, [0.72, 0.82, 0.92], [sx, sx * 0.5, 0]),
  );
  const exteriorZoomY = useTransform([p, shiftYMv], ([v, sy]: number[]) =>
    lerpKeyframes(v, [0.72, 0.82, 0.92], [sy, sy * 0.5, 0]),
  );

  // Subtle dark cabin surround around centered 16:9 coach on portrait / ultrawide while zoomed out inside interior
  const cabinSurroundOpacity = useTransform(p, [0.12, 0.28, 0.74, 0.80], [0, 1, 1, 0], {
    clamp: true,
  });

  // Trim cabin edges strictly inside glass bounds once exterior settles (keep "none" before 0.76 so mobile entry zoom isn't clipped to 16:9 strip)
  const interiorClipPath = useTransform(p, (v) => {
    if (v < 0.76) return "none";
    const t = Math.max(0, Math.min(1, (v - 0.80) / 0.09));
    return `inset(${(12 * t).toFixed(1)}% ${(3 * t).toFixed(1)}% ${(43 * t).toFixed(1)}% ${(3 * t).toFixed(1)}%)`;
  });

  // Warm golden sunlight spill fades out before GLB sunset dissolves into solid theme background
  const windowBloomOpacity = useTransform(p, [0.14, 0.30, 0.56, 0.70], [0, 1, 1, 0], {
    clamp: true,
  });

  // Multi-depth Parallax Typography OUTSIDE the bus/car fades with the Sunset vista right before GLB fades
  const outsideOpacity = useTransform(p, [0.16, 0.28, 0.58, 0.70], [0, 1, 1, 0], {
    clamp: true,
  });
  const outsideSkyX = useTransform([p, stageWMv], ([v, sw]: number[]) =>
    lerpKeyframes(v, [0.16, 0.82], [-0.01 * sw, 0.23 * sw]),
  );
  const outsideHorizonX = useTransform([p, stageWMv], ([v, sw]: number[]) =>
    lerpKeyframes(v, [0.18, 0.82], [-0.025 * sw, 0.275 * sw]),
  );

  // Inside cabin route indicator & highway progress bar (z-[35])
  const hudOpacity = useTransform(p, [0.18, 0.30, 0.66, 0.76], [0, 1, 1, 0], {
    clamp: true,
  });

  return (
    <div
      ref={sectionRef}
      id="bus-ride"
      aria-label="Sunset bus ride past Mt. Mayon"
      className="relative z-[35] -mt-[100vh] h-[330vh] w-full select-none pointer-events-none"
    >
      <motion.div
        className="sticky top-0 h-screen w-full overflow-hidden"
        style={{
          opacity: sceneOpacity,
          visibility: isSceneActive ? "visible" : "hidden",
          contain: "layout paint",
        }}
      >
        {/* Warm golden sunset sunlight spilling across full viewport */}
        <motion.div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 z-[22] mix-blend-screen"
          style={{
            opacity: windowBloomOpacity,
            background: isDark
              ? "radial-gradient(ellipse 42% 34% at 56% 50%, rgba(251,146,60,0.16) 0%, transparent 72%)"
              : "radial-gradient(ellipse 46% 36% at 56% 50%, rgba(254,215,170,0.28) 0%, transparent 72%)",
          }}
        />

        {/* Seamless dark cabin ceiling/floor/side surround for aspect ratios outside 1.45..1.85 during interior phase */}
        {needsCabinSurround && (
          <motion.div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 z-[29] will-change-transform"
            style={{ opacity: cabinSurroundOpacity }}
          >
            {stageH < viewport.h - 2 && (
              <>
                <div
                  className="absolute inset-x-0 top-0"
                  style={{
                    height: `${Math.max(0, (viewport.h - stageH) / 2) + 28}px`,
                    background:
                      "linear-gradient(to bottom, #04060b 0%, #04060b 78%, rgba(4,6,11,0.68) 90%, transparent 100%)",
                  }}
                />
                <div
                  className="absolute inset-x-0 bottom-0"
                  style={{
                    height: `${Math.max(0, (viewport.h - stageH) / 2) + 28}px`,
                    background:
                      "linear-gradient(to top, #04060b 0%, #04060b 78%, rgba(4,6,11,0.68) 90%, transparent 100%)",
                  }}
                />
              </>
            )}
            {stageW < viewport.w - 2 && (
              <>
                <div
                  className="absolute inset-y-0 left-0"
                  style={{
                    width: `${Math.max(0, (viewport.w - stageW) / 2) + 28}px`,
                    background:
                      "linear-gradient(to right, #04060b 0%, #04060b 78%, rgba(4,6,11,0.68) 90%, transparent 100%)",
                  }}
                />
                <div
                  className="absolute inset-y-0 right-0"
                  style={{
                    width: `${Math.max(0, (viewport.w - stageW) / 2) + 28}px`,
                    background:
                      "linear-gradient(to left, #04060b 0%, #04060b 78%, rgba(4,6,11,0.68) 90%, transparent 100%)",
                  }}
                />
              </>
            )}
          </motion.div>
        )}

        {/* CENTERED 16:9 CORE COACH STAGE — preserves authentic buss.webp & exterior SVG geometry across ALL aspect ratios */}
        <div
          className="pointer-events-none absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2"
          style={{ width: `${stageW}px`, height: `${stageH}px` }}
        >
          {/* OUTSIDE THE CAR (z-[20], behind buss.webp z-[30]): Editorial typography gliding past inside panoramic window */}
          <motion.div
            aria-hidden="true"
            className="pointer-events-none absolute left-[18.5%] top-[20%] z-[20] will-change-transform"
            style={{
              opacity: outsideOpacity,
              x: outsideSkyX,
              maxWidth: `${Math.max(150, stageW * 0.24)}px`,
            }}
          >
            <div className="text-[#fff6e6] drop-shadow-[0_2px_18px_rgba(88,18,4,0.68)]">
              <p
                className="font-inter-tight uppercase tracking-[0.22em] font-semibold opacity-90"
                style={{ fontSize: `${Math.max(7.5, Math.min(11, stageW * 0.0068))}px` }}
              >
                Can I keep up? &middot; What does the future hold
              </p>
              <h2
                className="mt-0.5 sm:mt-1 font-instrument-serif italic leading-[0.94] tracking-[-0.025em]"
                style={{ fontSize: `${Math.max(13, Math.min(42, stageW * 0.025))}px` }}
              >
                Mind occuppied, pondering.
                <br />
                But it is okay
              </h2>
            </div>
          </motion.div>

          {/* OUTSIDE THE CAR FASTER HORIZON STAMP (z-[20], valley coordinate stamp) */}
          <motion.div
            aria-hidden="true"
            className="pointer-events-none absolute left-[18.5%] top-[46%] z-[20] will-change-transform"
            style={{
              opacity: outsideOpacity,
              x: outsideHorizonX,
            }}
          >
            <p
              className="whitespace-nowrap font-inter-tight uppercase tracking-[0.22em] text-[#ffe8c2]/95 drop-shadow-[0_1px_12px_rgba(32,10,4,0.72)]"
              style={{ fontSize: `${Math.max(7, Math.min(10, stageW * 0.0062))}px` }}
            >
              13.2567&deg; N &middot; 123.6850&deg; E
            </p>
          </motion.div>

          {/* UNIFIED BUS VEHICLE LAYER: Interior (buss.webp) + Foreground Exterior (BusExteriorOverlay) */}
          <div className="pointer-events-none absolute inset-0 z-[30]">
            {/* Interior: Bus Cabin (public/buss.webp) pulling in cleanly via left window, then framed inside coach windows */}
            <motion.div
              className="pointer-events-none absolute inset-0 z-[30] will-change-transform"
              style={{ clipPath: interiorClipPath }}
            >
              <motion.div
                className="h-full w-full will-change-transform"
                style={{
                  transformOrigin: "32.55% 34.72%",
                  x: interiorX,
                  y: interiorY,
                  scale: interiorScale,
                }}
              >
                <div
                  ref={busShakeRef}
                  className="h-full w-full will-change-transform"
                  style={{ transform: "scale(1.06)" }}
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src="/buss.webp"
                    alt="Inside a bus looking out at Mt. Mayon at sunset"
                    decoding="async"
                    draggable={false}
                    className="h-full w-full object-fill"
                  />
                </div>
              </motion.div>
            </motion.div>

            {/* FOREGROUND EXIT OVERLAY (z-[38]): Solid-color sharp rectangular coach showing alpha stickers */}
            <BusExteriorOverlay
              isDark={isDark}
              active={isSceneActive && isExteriorActive}
              opacity={exteriorOpacity}
              zoomScale={exteriorZoomScale}
              zoomX={exteriorZoomX}
              zoomY={exteriorZoomY}
            />
          </div>
        </div>

        {/* Minimal Cabin Telemetry Header inside upper trim */}
        <motion.div
          className="pointer-events-none absolute inset-x-0 top-[max(90px,10vh)] lg:top-24 [@media(max-height:520px)]:top-[56px] z-[39] px-5 sm:px-10 xl:pl-28 text-[#f4ede2] will-change-transform"
          style={{ opacity: hudOpacity }}
        >
          <div className="flex items-center gap-3">
            <p className="font-mono text-[10px] sm:text-xs uppercase tracking-[0.26em] font-semibold opacity-85">
              Para po!
            </p>
            <SvgArrowLine direction="right" tipSize={12} className="w-12 sm:w-16 opacity-75" />
          </div>
        </motion.div>
      </motion.div>
    </div>
  );
}
