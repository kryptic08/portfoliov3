"use client";

import React, { useRef, useEffect, useState, useId } from "react";
import Image from "next/image";
import nextDynamic from "next/dynamic";
import {
  motion,
  MotionValue,
  useMotionValue,
  useScroll,
  useSpring,
  useTransform,
} from "framer-motion";
import { usePathname } from "next/navigation";
import WeatherCompact from "@/components/ui/WeatherCompact";
import ScrollReveal from "@/components/ScrollReveal";
import { SplitTextReveal } from "@/components/ui/SplitTextReveal";
import { FillRiseButton, SvgArrowLine } from "@/components/ui/EraMicro";
import { HeroLogoAnimation } from "@/components/home/HeroLogoAnimation";
import { ArrowDownIcon } from "lucide-react";
import { useTheme } from "@/context/ThemeProvider";

const DraggableStar = nextDynamic(
  () => import("@/components/ui/DraggableStar"),
  {
    ssr: false,
    loading: () => <div className="h-[40px] w-[40px]" />,
  },
);

const CircularText = nextDynamic(
  () => import("@/components/CircularText/CircularText"),
  {
    ssr: false,
    loading: () => (
      <div className="h-[70px] w-[70px] animate-spin rounded-full border-2 border-white/20 sm:h-[150px] sm:w-[150px]" />
    ),
  },
);

const SkyForeground = nextDynamic(
  () =>
    import("@/components/SkyDistortion/SkyDistortion").then((mod) => ({
      default: mod.SkyForeground,
    })),
  {
    ssr: false,
    loading: () => <div className="pointer-events-none absolute inset-0" />,
  },
);

function ParallaxFallingVideo({
  heroMediaPhase,
  heroDropProgress,
  preCreationProgress,
  orbitEnterProgress,
  orbitProgress,
  preCreationRef,
}: {
  heroMediaPhase: "video" | "still";
  heroDropProgress?: MotionValue<number>;
  preCreationProgress?: MotionValue<number>;
  orbitEnterProgress?: MotionValue<number>;
  orbitProgress?: MotionValue<number>;
  preCreationRef?: React.RefObject<HTMLDivElement | null>;
}) {
  const { theme } = useTheme();
  const isDark = theme === "dark";
  const { scrollYProgress } = useScroll();
  const mainVideoRef = useRef<HTMLVideoElement>(null);
  const figureBoxRef = useRef<HTMLDivElement>(null);
  const astroCursorRef = useRef<SVGUseElement>(null);
  const astroScrollRef = useRef<SVGUseElement>(null);
  const suitCursorRef = useRef<SVGUseElement>(null);
  const suitScrollRef = useRef<SVGUseElement>(null);
  const cursorHaloRef = useRef<HTMLDivElement>(null);

  const rawId = useId().replace(/[^a-zA-Z0-9_-]/g, "");
  const astroPuffsId = `hero-astro-puffs-${rawId}`;
  const suitPuffsId = `hero-suit-puffs-${rawId}`;
  const blackPuffGradId = `hero-puff-black-${rawId}`;
  const whitePuffGradId = `hero-puff-white-${rawId}`;
  const astroMaskId = `hero-astro-mask-${rawId}`;
  const suitMaskId = `hero-suit-mask-${rawId}`;

  const [cursorPeeking, setCursorPeeking] = useState(false);
  const [maskStage, setMaskStage] = useState<"astro" | "masking" | "suit">("astro");

  const dropP = heroDropProgress ?? scrollYProgress;
  const preP = preCreationProgress ?? scrollYProgress;

  // Dual interactive cursor + scroll SVG cumulus cloud mask:
  // - In Hero (desktop fine pointer): moving the cursor across the astronaut opens a soft billowing cloud
  //   aperture at the cursor to peek at the falling suit guy underneath while keeping
  //   the underlying SkyBackground fluid distortion receiving pointer events.
  // - On scroll (dropP = 0.21..0.36): the central cloud mask expands outward strictly
  //   while the figure is concealed behind the Transi.webp cloud bank, handing off to Suit guy in Drop.
  // - Outside dropP = 0.21..0.36 (when not cursor-peeking), SVG mask compositing is bypassed and the
  //   hidden layer is unmounted from paint (display: none) for 60fps mobile scrolling.
  useEffect(() => {
    let curX = 0.5;
    let curY = 0.5;
    let targetX = 0.5;
    let targetY = 0.5;
    let curOpen = 0;
    let targetOpen = 0;
    let lastHoverTs = 0;
    let rafId: number | null = null;
    let peekingState = false;
    let currentStage: "astro" | "masking" | "suit" = "astro";
    const aspect = 16 / 9;

    const syncStage = (dv: number, isPeeking: boolean) => {
      const nextStage: "astro" | "masking" | "suit" =
        dv > 0.36 ? "suit" : dv >= 0.21 || isPeeking ? "masking" : "astro";
      if (nextStage !== currentStage) {
        currentStage = nextStage;
        setMaskStage(nextStage);
      }
    };

    const applyMaskTransforms = () => {
      const dv = dropP.get();
      syncStage(dv, peekingState);

      if (currentStage !== "masking") {
        return;
      }

      // Scroll-driven cloud reveal (normalized 0 -> 1 across dropP = 0.22..0.35 behind Transi.webp)
      const rawScrollT = Math.max(0, Math.min(1, (dv - 0.22) / 0.13));
      const scrollEase = rawScrollT * rawScrollT * (3 - 2 * rawScrollT);
      const scrollRadius = scrollEase * 5.8;
      const scrollTransform =
        scrollRadius > 0.002
          ? `translate(0.5 0.52) scale(${(scrollRadius / aspect).toFixed(4)} ${scrollRadius.toFixed(4)})`
          : "translate(0.5 0.52) scale(0 0)";

      astroScrollRef.current?.setAttribute("transform", scrollTransform);
      suitScrollRef.current?.setAttribute("transform", scrollTransform);

      // Cursor-driven cloud peek aperture (~0.95 normalized radius => ~140-170px cumulus aperture)
      const cursorRadius = curOpen * 1.15;
      const cursorTransform =
        cursorRadius > 0.004
          ? `translate(${curX.toFixed(4)} ${curY.toFixed(4)}) scale(${(cursorRadius / aspect).toFixed(4)} ${cursorRadius.toFixed(4)})`
          : `translate(${curX.toFixed(4)} ${curY.toFixed(4)}) scale(0 0)`;

      astroCursorRef.current?.setAttribute("transform", cursorTransform);
      suitCursorRef.current?.setAttribute("transform", cursorTransform);

      const halo = cursorHaloRef.current;
      if (halo) {
        halo.style.left = `${(curX * 100).toFixed(2)}%`;
        halo.style.top = `${(curY * 100).toFixed(2)}%`;
        halo.style.opacity = `${(curOpen * (1 - scrollEase * 0.85) * 0.65).toFixed(3)}`;
        halo.style.transform = `translate(-50%, -50%) scale(${(0.75 + curOpen * 0.25).toFixed(3)})`;
      }
    };

    const tick = () => {
      rafId = null;
      if (targetOpen > 0 && performance.now() - lastHoverTs > 2200) {
        targetOpen = 0;
      }
      curX += (targetX - curX) * 0.22;
      curY += (targetY - curY) * 0.22;
      curOpen += (targetOpen - curOpen) * 0.18;
      if (Math.abs(targetOpen - curOpen) < 0.003) curOpen = targetOpen;

      const isNowPeeking = curOpen > 0.02;
      if (isNowPeeking !== peekingState) {
        peekingState = isNowPeeking;
        setCursorPeeking(isNowPeeking);
      }

      applyMaskTransforms();

      if (
        Math.abs(targetOpen - curOpen) > 0.003 ||
        Math.abs(targetX - curX) > 0.002 ||
        Math.abs(targetY - curY) > 0.002 ||
        curOpen > 0.01
      ) {
        rafId = requestAnimationFrame(tick);
      }
    };

    const startTick = () => {
      if (rafId === null) rafId = requestAnimationFrame(tick);
    };

    const onPointerMove = (e: PointerEvent) => {
      if (e.pointerType === "touch") return;
      const box = figureBoxRef.current;
      if (!box) return;
      const sy = window.scrollY;
      // Only activate cursor peek while in Hero / early swap
      if (sy > window.innerHeight * 0.75 || dropP.get() > 0.36) {
        if (targetOpen !== 0) {
          targetOpen = 0;
          startTick();
        }
        return;
      }
      const rect = box.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return;

      const nx = (e.clientX - rect.left) / rect.width;
      const ny = (e.clientY - rect.top) / rect.height;
      // Generous hover hit-zone over the astronaut silhouette so peeking feels effortless
      const nearFigure =
        e.clientY <= window.innerHeight * 0.94 &&
        nx >= 0.14 &&
        nx <= 0.86 &&
        ny >= -0.08 &&
        ny <= 1.08;

      if (nearFigure) {
        targetX = Math.max(0.08, Math.min(0.92, nx));
        targetY = Math.max(0.08, Math.min(0.92, ny));
        targetOpen = 1;
        lastHoverTs = performance.now();
        startTick();
      } else if (targetOpen !== 0) {
        targetOpen = 0;
        startTick();
      }
    };

    applyMaskTransforms();
    const unsubDrop = dropP.on("change", () => {
      applyMaskTransforms();
    });
    const hasFinePointer =
      typeof window !== "undefined" &&
      window.matchMedia("(pointer: fine)").matches;
    if (hasFinePointer) {
      window.addEventListener("pointermove", onPointerMove, { passive: true });
    }
    return () => {
      unsubDrop();
      if (hasFinePointer) {
        window.removeEventListener("pointermove", onPointerMove);
      }
      if (rafId !== null) cancelAnimationFrame(rafId);
    };
  }, [dropP]);

  // Foreground Suit guy trajectory across Hero -> Drop -> Universe -> #ocean-orbit handoff:
  // settles at (-18vw, 1vh, scale 0.72, rotate 10deg) and hands off cleanly against orbitEnterProgress [0.82, 0.94]
  // so no dead zone occurs regardless of Universe section height
  // Drop path (preP) — settles at (-18vw, 1vh, scale 0.72, rotate 10deg)
  const dropX = useTransform(preP, [0, 0.16, 0.36, 0.56, 0.72, 0.80], [-8, -4, 2, -7, -15, -18], { clamp: true });
  const dropY = useTransform(preP, [0, 0.16, 0.36, 0.56, 0.72, 0.80], [-8, 2, 14, 15, 7, 1], { clamp: true });
  const dropS = useTransform(preP, [0, 0.16, 0.36, 0.56, 0.72, 0.80], [0.84, 0.98, 1.16, 1.10, 0.88, 0.72], { clamp: true });
  const dropR = useTransform(preP, [0, 0.16, 0.36, 0.56, 0.72, 0.80], [0, 4, 24, 34, 20, 10], { clamp: true });

  // Orbit path continues from the exact same pose — one single figure, no crossfade
  const fallbackOrbit = useMotionValue(0);
  const rawOrbit = orbitProgress ?? fallbackOrbit;
  const orbitP = useSpring(rawOrbit, { stiffness: 170, damping: 26, mass: 0.32 });
  const OK = [0, 0.24, 0.48, 0.74, 0.94];
  const orbX = useTransform(orbitP, OK, [-18, 4, -20, -18, -4], { clamp: true });
  const orbY = useTransform(orbitP, OK, [1, -7, -5, 2, 18], { clamp: true });
  const orbS = useTransform(orbitP, OK, [0.72, 0.59, 0.44, 0.45, 0.36], { clamp: true });
  const orbR = useTransform(orbitP, OK, [10, -4, 12, 18, 2], { clamp: true });

  const pick = (d: number, o: number, p: number) => (p > 0.0005 ? o : d);
  const x = useTransform([dropX, orbX, orbitP], ([d, o, p]: number[]) => `${pick(d, o, p)}vw`);
  const y = useTransform([dropY, orbY, orbitP], ([d, o, p]: number[]) => `${pick(d, o, p)}vh`);
  const scale = useTransform([dropS, orbS, orbitP], ([d, o, p]: number[]) => pick(d, o, p));
  const rotate = useTransform([dropR, orbR, orbitP], ([d, o, p]: number[]) => pick(d, o, p));
  // Fade Suit Guy cleanly out before Sunset & Bus Ride transition begins (0.52..0.68) so he never floats across the transition
  const opacity = useTransform(orbitP, [0, 0.52, 0.68], [1, 1, 0], { clamp: true });

  const [pastOrbitHandoff, setPastOrbitHandoff] = useState(false);

  useEffect(() => {
    const sync = () => {
      const past = rawOrbit.get() >= 0.72;
      setPastOrbitHandoff((prev) => (prev === past ? prev : past));
    };
    sync();
    return rawOrbit.on("change", sync);
  }, [rawOrbit]);

  useEffect(() => {
    if (!pastOrbitHandoff && (heroMediaPhase === "video" || cursorPeeking)) {
      mainVideoRef.current?.play().catch(() => {});
    } else {
      mainVideoRef.current?.pause();
    }
  }, [heroMediaPhase, cursorPeeking, pastOrbitHandoff]);

  const [hasSeenIntro] = useState(false);

  return (
    <motion.div className="pointer-events-none fixed inset-0 overflow-visible">
      {/* Falling Guy Container */}
      <div className="pointer-events-none absolute top-[clamp(74px,22vh,210px)] md:top-[18vh] lg:top-[20vh] left-0 right-0 flex w-full justify-center overflow-visible">
        <motion.div
          ref={figureBoxRef}
          className="relative w-[min(126vw,108vh,960px)] aspect-[16/9] overflow-visible"
          initial={hasSeenIntro ? false : { y: "-100vh", opacity: 0 }}
          animate={{ y: "0vh", opacity: 1 }}
          transition={{
            y: {
              duration: 1.8,
              ease: [0.16, 1, 0.3, 1],
            },
            opacity: { duration: 1.2 },
          }}
          style={{
            x,
            y,
            scale,
            opacity,
            zIndex: 45,
            rotate,
            visibility: pastOrbitHandoff ? "hidden" : "visible",
            willChange: "transform, opacity",
          }}
        >
          {/* Precision dual SVG radial-gradient cloud masks (GPU-fast zero Gaussian blur filter pass) */}
          <svg
            width={1}
            height={1}
            aria-hidden="true"
            className="pointer-events-none absolute left-0 top-0 h-px w-px overflow-hidden"
          >
            <defs>
              <radialGradient id={blackPuffGradId}>
                <stop offset="0%" stopColor="black" stopOpacity="1" />
                <stop offset="52%" stopColor="black" stopOpacity="0.94" />
                <stop offset="80%" stopColor="black" stopOpacity="0.46" />
                <stop offset="100%" stopColor="black" stopOpacity="0" />
              </radialGradient>
              <radialGradient id={whitePuffGradId}>
                <stop offset="0%" stopColor="white" stopOpacity="1" />
                <stop offset="52%" stopColor="white" stopOpacity="0.94" />
                <stop offset="80%" stopColor="white" stopOpacity="0.46" />
                <stop offset="100%" stopColor="white" stopOpacity="0" />
              </radialGradient>
              <g id={astroPuffsId} fill={`url(#${blackPuffGradId})`}>
                <circle cx="0" cy="0" r="0.165" />
                <circle cx="-0.105" cy="0.022" r="0.118" />
                <circle cx="0.105" cy="0.018" r="0.122" />
                <circle cx="-0.052" cy="-0.082" r="0.116" />
                <circle cx="0.058" cy="-0.072" r="0.112" />
                <circle cx="0.008" cy="0.085" r="0.118" />
                <circle cx="-0.078" cy="0.068" r="0.098" />
              </g>
              <g id={suitPuffsId} fill={`url(#${whitePuffGradId})`}>
                <circle cx="0" cy="0" r="0.165" />
                <circle cx="-0.105" cy="0.022" r="0.118" />
                <circle cx="0.105" cy="0.018" r="0.122" />
                <circle cx="-0.052" cy="-0.082" r="0.116" />
                <circle cx="0.058" cy="-0.072" r="0.112" />
                <circle cx="0.008" cy="0.085" r="0.118" />
                <circle cx="-0.078" cy="0.068" r="0.098" />
              </g>
              <mask
                id={astroMaskId}
                maskUnits="objectBoundingBox"
                maskContentUnits="objectBoundingBox"
              >
                <rect x="-0.2" y="-0.2" width="1.4" height="1.4" fill="white" />
                <use
                  ref={astroCursorRef}
                  href={`#${astroPuffsId}`}
                  transform="translate(0.5 0.5) scale(0 0)"
                />
                <use
                  ref={astroScrollRef}
                  href={`#${astroPuffsId}`}
                  transform="translate(0.5 0.52) scale(0 0)"
                />
              </mask>
              <mask
                id={suitMaskId}
                maskUnits="objectBoundingBox"
                maskContentUnits="objectBoundingBox"
              >
                <rect x="-0.2" y="-0.2" width="1.4" height="1.4" fill="black" />
                <use
                  ref={suitCursorRef}
                  href={`#${suitPuffsId}`}
                  transform="translate(0.5 0.5) scale(0 0)"
                />
                <use
                  ref={suitScrollRef}
                  href={`#${suitPuffsId}`}
                  transform="translate(0.5 0.52) scale(0 0)"
                />
              </mask>
            </defs>
          </svg>

          {/* Suit guy behind astronaut: hidden in Hero unless peeking/masking, unmasked in Drop/Orbit */}
          <div
            className="absolute inset-0 overflow-visible"
            style={{
              display: maskStage === "astro" ? "none" : "block",
              maskImage: maskStage === "masking" ? `url(#${suitMaskId})` : "none",
              WebkitMaskImage: maskStage === "masking" ? `url(#${suitMaskId})` : "none",
              maskSize: "100% 100%",
              WebkitMaskSize: "100% 100%",
            }}
          >
            <video
              ref={mainVideoRef}
              className="h-full w-full object-contain drop-shadow-[0_20px_40px_rgba(15,23,42,0.35)]"
              autoPlay
              loop
              muted
              playsInline
              preload={heroMediaPhase === "video" || cursorPeeking ? "auto" : "none"}
            >
              <source src="/mefall.webm?slot=hero" type="video/webm" />
              <source
                src="https://video.kirbycope.com/Public/Mefall.webm"
                type="video/webm"
              />
            </video>
          </div>

          {/* Astronaut suit in Hero: floats gently, unmasked at rest, hidden once handoff completes */}
          <div
            className="absolute inset-0"
            style={{
              display: maskStage === "suit" ? "none" : "block",
              maskImage: maskStage === "masking" ? `url(#${astroMaskId})` : "none",
              WebkitMaskImage: maskStage === "masking" ? `url(#${astroMaskId})` : "none",
              maskSize: "100% 100%",
              WebkitMaskSize: "100% 100%",
            }}
          >
            <motion.div
              className="relative h-full w-full will-change-transform"
              animate={
                maskStage === "suit"
                  ? { y: 0, rotate: 0, scale: 1 }
                  : {
                      y: [0, -8, 0],
                      rotate: [0, -1.5, 0.5, 0],
                      scale: [1, 1.015, 1],
                    }
              }
              transition={{
                duration: 5.5,
                repeat: Infinity,
                ease: "easeInOut",
              }}
            >
              <Image
                src="/mefall.webp"
                alt="Me fall"
                fill
                priority
                sizes="(max-width: 768px) 180vw, (max-width: 1024px) 120vw, 100vw"
                className="object-contain drop-shadow-[0_20px_40px_rgba(15,23,42,0.35)]"
              />
            </motion.div>
          </div>

          {/* Soft diffuse vapor bloom around the cursor cloud cutout (no hard circular edge) */}
          <div
            ref={cursorHaloRef}
            aria-hidden="true"
            className="pointer-events-none absolute h-[280px] w-[320px] rounded-full opacity-0"
            style={{
              background:
                "radial-gradient(ellipse 65% 55% at 50% 50%, rgba(226,238,255,0.20) 0%, rgba(186,214,247,0.10) 45%, rgba(255,255,255,0) 76%)",
              mixBlendMode: "screen",
              filter: "blur(18px)",
            }}
          />
        </motion.div>
      </div>
    </motion.div>
  );
}

function getAcademicStatus() {
  const now = new Date();
  const year = now.getFullYear();
  const month = now.getMonth();
  const academicYear = month >= 7 ? year : year - 1;
  const thirdYearStart = 2025;

  if (academicYear <= thirdYearStart) {
    return "3rd Year";
  }

  if (academicYear === thirdYearStart + 1) {
    return "4th Year";
  }

  return "Graduate";
}

function HeroArchitecturalFrame({
  scrollProgress,
  opacity,
}: {
  scrollProgress: MotionValue<number>;
  opacity: MotionValue<number>;
}) {
  // Subtle GPU depth parallax matching HeroMayonAtmosphere pointer sway + background scroll speeds
  const rawPtrX = useMotionValue(0);
  const rawPtrY = useMotionValue(0);
  const ptrX = useSpring(rawPtrX, { stiffness: 85, damping: 24, mass: 0.55 });
  const ptrY = useSpring(rawPtrY, { stiffness: 85, damping: 24, mass: 0.55 });

  useEffect(() => {
    if (typeof window === "undefined") return;
    const fine = window.matchMedia("(pointer: fine)");
    if (!fine.matches) return;

    const onMove = (e: PointerEvent) => {
      if (window.innerWidth <= 0 || window.innerHeight <= 0) return;
      rawPtrX.set(e.clientX / window.innerWidth - 0.5);
      rawPtrY.set(e.clientY / window.innerHeight - 0.5);
    };
    const onLeave = () => {
      rawPtrX.set(0);
      rawPtrY.set(0);
    };
    window.addEventListener("pointermove", onMove, { passive: true });
    window.addEventListener("pointerleave", onLeave, { passive: true });
    return () => {
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerleave", onLeave);
    };
  }, [rawPtrX, rawPtrY]);

  // Distant sky circle parallax (moves slower/deeper with Mt. Mayon & clouds)
  const circleMouseX = useTransform(ptrX, (v) => v * -16);
  const circleMouseY = useTransform(ptrY, (v) => v * -12);
  const circleScrollY = useTransform(scrollProgress, [0, 0.48], ["0vh", "-14vh"], {
    clamp: true,
  });
  const circleScrollScale = useTransform(scrollProgress, [0, 0.48], [1, 1.07], {
    clamp: true,
  });

  // Outer perimeter arrow frame parallax (closer foreground plane)
  const frameMouseX = useTransform(ptrX, (v) => v * -26);
  const frameMouseY = useTransform(ptrY, (v) => v * -18);
  const frameScrollY = useTransform(scrollProgress, [0, 0.42], ["0vh", "-8vh"], {
    clamp: true,
  });
  const frameScrollScale = useTransform(scrollProgress, [0, 0.42], [1, 1.03], {
    clamp: true,
  });

  return (
    <>
      <style>{`
        @keyframes heroSnakeCw {
          from { stroke-dashoffset: 0; }
          to { stroke-dashoffset: -100; }
        }
        @keyframes heroSnakeCcw {
          from { stroke-dashoffset: 0; }
          to { stroke-dashoffset: 100; }
        }
        @keyframes heroFrameSnake {
          from { stroke-dashoffset: 18; }
          to { stroke-dashoffset: -82; }
        }
        .hero-snake-cw {
          animation: heroSnakeCw 11s linear infinite;
        }
        .hero-snake-ccw {
          animation: heroSnakeCcw 16s linear infinite;
        }
        .hero-frame-snake {
          animation: heroFrameSnake 7.2s linear infinite;
        }
        @media (prefers-reduced-motion: reduce) {
          .hero-snake-cw,
          .hero-snake-ccw,
          .hero-frame-snake {
            animation: none;
          }
        }
      `}</style>

      {/* Distant celestial orbital circle moving in deep background parallax behind Astronaut & Mt. Mayon */}
      <motion.div
        aria-hidden="true"
        style={{
          opacity,
          x: circleMouseX,
          y: circleScrollY,
          scale: circleScrollScale,
        }}
        className="pointer-events-none absolute inset-0 z-[25] flex items-center justify-center overflow-hidden text-[#001427] dark:text-[#F5F7FA] will-change-transform"
      >
        <motion.div
          style={{ y: circleMouseY }}
          className="flex h-full w-full items-center justify-center -translate-y-[1.5vh]"
        >
          <svg
            viewBox="0 0 700 700"
            fill="none"
            className="h-[min(92vw,84vh)] w-[min(92vw,84vh)] overflow-visible"
          >
            {/* Base delicate orbital ring */}
            <circle
              cx="350"
              cy="350"
              r="228"
              vectorEffect="non-scaling-stroke"
              stroke="currentColor"
              strokeOpacity="0.16"
              strokeWidth="1"
              strokeDasharray="2 7"
            />
            {/* Inner continuous clockwise slithering snake along the circle */}
            <circle
              cx="350"
              cy="350"
              r="228"
              pathLength={100}
              vectorEffect="non-scaling-stroke"
              stroke="currentColor"
              strokeOpacity="0.62"
              strokeWidth="1.35"
              strokeLinecap="round"
              strokeDasharray="28 72"
              className="hero-snake-cw"
            />
            {/* Outer delicate counter-rotating circle snake */}
            <circle
              cx="350"
              cy="350"
              r="304"
              vectorEffect="non-scaling-stroke"
              stroke="currentColor"
              strokeOpacity="0.11"
              strokeWidth="1"
            />
            <circle
              cx="350"
              cy="350"
              r="304"
              pathLength={100}
              vectorEffect="non-scaling-stroke"
              stroke="currentColor"
              strokeOpacity="0.46"
              strokeWidth="1.2"
              strokeLinecap="round"
              strokeDasharray="16 84"
              className="hero-snake-ccw"
            />
          </svg>
        </motion.div>
      </motion.div>

      {/* Outer Perimeter Arrow Frame with foreground parallax + continuous synchronized snake paths */}
      <motion.div
        aria-hidden="true"
        style={{
          opacity,
          x: frameMouseX,
          y: frameScrollY,
          scale: frameScrollScale,
        }}
        className="pointer-events-none absolute inset-x-3 sm:inset-x-6 lg:inset-x-8 top-[clamp(66px,10vh,84px)] [@media(max-height:520px)]:top-[58px] bottom-[clamp(44px,10.5vh,96px)] z-[32] text-[#001427] dark:text-[#F5F7FA] will-change-transform"
      >
        <motion.div style={{ y: frameMouseY }} className="relative h-full w-full">
          {/* Continuous vector frame paths (base hairline + animated snake tracers along outer perimeter) */}
          <svg
            viewBox="0 0 1000 600"
            preserveAspectRatio="none"
            fill="none"
            className="absolute inset-0 h-full w-full overflow-visible"
          >
            {/* Right Perimeter Wing (top bar -> corner -> right side -> bottom bar into drop arrow) */}
            <path
              d="M 605 0 L 1000 0 L 1000 600 L 580 600"
              vectorEffect="non-scaling-stroke"
              stroke="currentColor"
              strokeOpacity="0.24"
              strokeWidth="1"
            />
            <path
              d="M 605 0 L 1000 0 L 1000 600 L 580 600"
              pathLength={100}
              vectorEffect="non-scaling-stroke"
              stroke="currentColor"
              strokeOpacity="0.78"
              strokeWidth="1.5"
              strokeLinecap="round"
              strokeDasharray="30 70"
              className="hero-frame-snake"
            />

            {/* Left Perimeter Wing (< xl full side, xl clears LineSidebar on middle-left) */}
            <g className="xl:hidden">
              <path
                d="M 395 0 L 0 0 L 0 600 L 420 600"
                vectorEffect="non-scaling-stroke"
                stroke="currentColor"
                strokeOpacity="0.24"
                strokeWidth="1"
              />
              <path
                d="M 395 0 L 0 0 L 0 600 L 420 600"
                pathLength={100}
                vectorEffect="non-scaling-stroke"
                stroke="currentColor"
                strokeOpacity="0.78"
                strokeWidth="1.5"
                strokeLinecap="round"
                strokeDasharray="30 70"
                className="hero-frame-snake"
              />
            </g>

            {/* xl Left Split Wings: upper-left bar+drop above LineSidebar & lower-left rail clearing 01..07 */}
            <g className="hidden xl:block">
              <path
                d="M 395 0 L 0 0 L 0 215"
                vectorEffect="non-scaling-stroke"
                stroke="currentColor"
                strokeOpacity="0.24"
                strokeWidth="1"
              />
              <path
                d="M 395 0 L 0 0 L 0 215"
                pathLength={100}
                vectorEffect="non-scaling-stroke"
                stroke="currentColor"
                strokeOpacity="0.78"
                strokeWidth="1.5"
                strokeLinecap="round"
                strokeDasharray="34 66"
                className="hero-frame-snake"
              />
              <path
                d="M 145 600 L 420 600"
                vectorEffect="non-scaling-stroke"
                stroke="currentColor"
                strokeOpacity="0.24"
                strokeWidth="1"
              />
              <path
                d="M 145 600 L 420 600"
                pathLength={100}
                vectorEffect="non-scaling-stroke"
                stroke="currentColor"
                strokeOpacity="0.78"
                strokeWidth="1.5"
                strokeLinecap="round"
                strokeDasharray="34 66"
                className="hero-frame-snake"
              />
            </g>
          </svg>

          {/* Crisp non-distorted corner diamonds */}
          <span className="block absolute left-2 top-2 h-1.5 w-1.5 rotate-45 border border-current opacity-65" />
          <span className="block absolute right-2 top-2 h-1.5 w-1.5 rotate-45 border border-current opacity-65" />
          <span className="block xl:hidden absolute bottom-2 left-2 h-1.5 w-1.5 rotate-45 border border-current opacity-65" />
          <span className="block absolute bottom-2 right-2 h-1.5 w-1.5 rotate-45 border border-current opacity-65" />

          {/* Upper-left down arrow tip on xl */}
          <div className="hidden xl:flex absolute left-0 top-[35.8%] -translate-x-1/2 -translate-y-1/2">
            <SvgArrowLine direction="down" tipSize={11} className="h-6 opacity-70" />
          </div>

          {/* Top Flanking Arrow Terminals — match exact 21% SVG top cutout span (x: 395..605 / 1000) */}
          <div className="absolute inset-x-0 top-0 flex -translate-y-1/2 items-center justify-center pointer-events-none">
            <div className="flex w-[21%] items-center justify-between px-0.5">
              <SvgArrowLine direction="left" tipSize={11} className="w-4 sm:w-6 opacity-70" />
              <SvgArrowLine direction="right" tipSize={11} className="w-4 sm:w-6 opacity-70" />
            </div>
          </div>

          {/* Bottom Inward Arrows + Centered Semi-Circle Cradle & Downward Drop Arrow */}
          <div className="absolute inset-x-0 bottom-0 flex translate-y-1/2 items-center justify-center gap-1.5 sm:gap-4">
            <SvgArrowLine direction="right" tipSize={12} className="w-7 sm:w-16 lg:w-20 opacity-70" />

            <div className="relative flex flex-col items-center justify-center px-1">
              <svg viewBox="0 0 68 18" fill="none" className="w-10 sm:w-16 h-4 overflow-visible opacity-60">
                <path d="M 4 3 A 30 14 0 0 0 64 3" stroke="currentColor" strokeWidth="1" />
                <rect
                  x="31.5"
                  y="11.5"
                  width="5"
                  height="5"
                  transform="rotate(45 34 14)"
                  stroke="currentColor"
                  strokeWidth="1"
                />
              </svg>
              <SvgArrowLine
                direction="down"
                tipSize={12}
                className="h-6 sm:h-9 -mt-1 opacity-75"
              />
            </div>

            <SvgArrowLine direction="left" tipSize={12} className="w-7 sm:w-16 lg:w-20 opacity-70" />
          </div>
        </motion.div>
      </motion.div>
    </>
  );
}

type HeroMediaPhase = "video" | "still";

export default function HeroSection({
  heroMediaPhase = "still",
  heroDropProgress,
  preCreationProgress,
  orbitEnterProgress,
  orbitProgress,
  preCreationRef,
}: {
  heroMediaPhase?: HeroMediaPhase;
  heroDropProgress?: MotionValue<number>;
  preCreationProgress?: MotionValue<number>;
  orbitEnterProgress?: MotionValue<number>;
  orbitProgress?: MotionValue<number>;
  preCreationRef?: React.RefObject<HTMLDivElement | null>;
}) {
  const pathname = usePathname();
  const { theme, setTheme } = useTheme();
  const isDark = theme === "dark";
  const [mountBackgroundEffects] = useState(true);
  const { scrollYProgress: fallbackProgress } = useScroll();
  const p = heroDropProgress ?? fallbackProgress;

  // Multi-speed foreground cloud parallax from public/Sky
  const fgCloudsY = useTransform(p, [0, 0.48], ["2vh", "-20vh"], { clamp: true });
  const fgCloudsScale = useTransform(p, [0, 0.48], [1.02, 1.18], { clamp: true });
  const fgCloudsOpacity = useTransform(p, [0, 0.25, 0.52], [0.96, 0.90, 0.48], { clamp: true });
  const fgFastY = useTransform(p, [0, 0.48], ["10vh", "-34vh"], { clamp: true });
  const fgFastScale = useTransform(p, [0, 0.48], [1.06, 1.28], { clamp: true });
  const fgUltraFastY = useTransform(p, [0, 0.48], ["16vh", "-46vh"], { clamp: true });
  const fgUltraFastScale = useTransform(p, [0, 0.48], [1.10, 1.36], { clamp: true });
  const fgUltraFastOpacity = useTransform(p, [0, 0.18, 0.46], [0.68, 0.85, 0.30], { clamp: true });

  // Era-inspired separated typography & HUD scroll choreography (decoupled from clouds/background)
  const crownY = useTransform(p, [0, 0.34], ["0vh", "-18vh"], { clamp: true });
  const crownScale = useTransform(p, [0, 0.34], [1, 0.9], { clamp: true });
  const crownOpacity = useTransform(p, [0, 0.22, 0.36], [1, 0.88, 0], { clamp: true });

  const leftFlankX = useTransform(p, [0, 0.30], ["0vw", "-6vw"], { clamp: true });
  const rightFlankX = useTransform(p, [0, 0.30], ["0vw", "6vw"], { clamp: true });

  const bottomHeroY = useTransform(p, [0, 0.34], ["0vh", "-12vh"], { clamp: true });
  const bottomHeroScale = useTransform(p, [0, 0.34], [1, 0.96], { clamp: true });
  const bottomHeroOpacity = useTransform(p, [0, 0.22, 0.34], [1, 0.85, 0], { clamp: true });

  return (
    <section className="relative min-h-screen w-full overflow-visible">
      <div
        aria-hidden="true"
        className={`pointer-events-none absolute inset-0 z-0 [mask-image:linear-gradient(to_bottom,black_0%,black_78%,transparent_100%)] bg-gradient-to-b transition-colors duration-700 ${
          isDark
            ? "from-[#000914] via-[#001427] to-[#061D33]"
            : "from-[#6E94BB] via-[#AFC6DE] to-[#F4F7FA]"
        }`}
      />

      <div className="relative z-20 flex h-full w-full items-center justify-center px-3 sm:px-6">
        <div
          className="pointer-events-auto absolute left-1/2 top-[clamp(148px,36vh,340px)] lg:top-[35vh] z-50 -translate-x-1/2"
          aria-label="Scroll trigger"
        >
          {mountBackgroundEffects && <DraggableStar size={36} maxDragDistance={10} />}
        </div>
      </div>

      {/* Rendered outside the z-20 wrapper so z-[35] cleanly clears Drop and Universe during Orbit handoff */}
      <div className="pointer-events-none fixed inset-0 z-[35] overflow-visible">
        <ParallaxFallingVideo
          heroMediaPhase={heroMediaPhase}
          heroDropProgress={heroDropProgress}
          preCreationProgress={preCreationProgress}
          orbitEnterProgress={orbitEnterProgress}
          orbitProgress={orbitProgress}
          preCreationRef={preCreationRef}
        />
      </div>

      {mountBackgroundEffects ? (
        <>
          {/* Layer 1: Soft lower horizon cumulus band */}
          <motion.div
            className="pointer-events-none absolute top-[20vh] bottom-[-26vh] inset-x-0 z-[27] will-change-transform [mask-image:linear-gradient(to_bottom,transparent_0%,transparent_38%,rgba(0,0,0,0.58)_66%,black_84%,transparent_95%)]"
            style={{ y: fgUltraFastY, scale: fgUltraFastScale, opacity: fgUltraFastOpacity }}
          >
            <Image
              src="/Sky/Transi.webp"
              alt="Cinematic horizon cloud band"
              fill
              priority
              sizes="100vw"
              className={`object-cover object-bottom transition-[filter,opacity] duration-500 ${
                isDark
                  ? "opacity-30 brightness-105 contrast-[0.90]"
                  : "opacity-[0.38] contrast-[0.50] brightness-[2.12] saturate-[0.32]"
              }`}
            />
          </motion.div>

          {/* Layer 2: Mirrored public/Sky/SkyForegound.png perimeter accent with wide punch aperture over Mt. Mayon */}
          <motion.div
            className="pointer-events-none absolute top-[6vh] bottom-[-22vh] inset-x-0 z-[29] will-change-transform"
            style={{
              y: fgFastY,
              scale: fgFastScale,
              opacity: fgCloudsOpacity,
              maskImage:
                "linear-gradient(to bottom, transparent 0%, black 12%, black 58%, rgba(0,0,0,0.42) 78%, transparent 94%)",
              WebkitMaskImage:
                "linear-gradient(to bottom, transparent 0%, black 12%, black 58%, rgba(0,0,0,0.42) 78%, transparent 94%)",
            }}
          >
            <div
              className="pointer-events-none absolute inset-0"
              style={{
                maskImage:
                  "radial-gradient(circle at 58% 44%, transparent 0%, transparent 36%, rgba(0,0,0,0.22) 60%, black 88%)",
                WebkitMaskImage:
                  "radial-gradient(circle at 58% 44%, transparent 0%, transparent 36%, rgba(0,0,0,0.22) 60%, black 88%)",
              }}
            >
              <SkyForeground
                className={`pointer-events-none absolute inset-0 -scale-x-100 transition-[filter,opacity] duration-700 ${
                  isDark
                    ? "opacity-[0.12] brightness-90 contrast-[0.95]"
                    : "opacity-[0.30] contrast-[0.48] brightness-[2.18] saturate-[0.20]"
                }`}
                distortion={false}
              />
            </div>
          </motion.div>

          {/* Layer 3: Primary public/Sky/SkyForegound.png outer framing accent with wide punch aperture over Mt. Mayon */}
          <motion.div
            className="pointer-events-none absolute top-0 bottom-[-18vh] inset-x-0 z-30 will-change-transform"
            style={{
              y: fgCloudsY,
              scale: fgCloudsScale,
              opacity: fgCloudsOpacity,
              maskImage:
                "linear-gradient(to bottom, transparent 0%, black 10%, black 58%, rgba(0,0,0,0.42) 78%, transparent 94%)",
              WebkitMaskImage:
                "linear-gradient(to bottom, transparent 0%, black 10%, black 58%, rgba(0,0,0,0.42) 78%, transparent 94%)",
            }}
          >
            <div
              className="pointer-events-none absolute inset-0"
              style={{
                maskImage:
                  "radial-gradient(circle at 58% 42%, transparent 0%, transparent 35%, rgba(0,0,0,0.26) 58%, black 86%)",
                WebkitMaskImage:
                  "radial-gradient(circle at 58% 42%, transparent 0%, transparent 35%, rgba(0,0,0,0.26) 58%, black 86%)",
              }}
            >
              <SkyForeground
                className={`pointer-events-none absolute inset-0 transition-[filter,opacity] duration-700 ${
                  isDark
                    ? "opacity-[0.16] brightness-95 contrast-[0.95]"
                    : "opacity-[0.38] contrast-[0.50] brightness-[2.15] saturate-[0.22]"
                }`}
                distortion={false}
              />
            </div>
          </motion.div>

          {/* Soft lower horizon feather bridging Hero clouds cleanly into Drop */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 bottom-[-10vh] h-[34vh] z-[26] transition-all duration-700"
            style={{
              background: isDark
                ? "linear-gradient(to bottom, transparent 0%, rgba(0,20,39,0.28) 50%, rgba(0,20,39,0.45) 78%, transparent 100%)"
                : "linear-gradient(to bottom, transparent 0%, rgba(244,247,250,0.34) 48%, rgba(244,247,250,0.52) 76%, transparent 100%)",
            }}
          />
        </>
      ) : (
        <div className="pointer-events-none absolute inset-0 z-30" />
      )}

      {/* Parallax Orbital Circle & Animated Outer Arrow Frame */}
      <HeroArchitecturalFrame scrollProgress={p} opacity={bottomHeroOpacity} />

      {/* Top Editorial Crown (Clean theme-adaptive ink — no muddy difference blend over blue sky) */}
      <motion.div
        style={{ y: crownY, scale: crownScale, opacity: crownOpacity }}
        className="pointer-events-none absolute inset-x-0 top-[98px] sm:top-[clamp(86px,11vh,116px)] lg:top-[120px] [@media(max-height:520px)]:top-[68px] z-[82] px-4 sm:px-10 text-[#001427] dark:text-[#F5F7FA] will-change-transform transition-colors duration-500"
      >
        <div className="mx-auto flex max-w-5xl flex-col items-center text-center">
          {/* Flanked Small Typography Bar flanking a hairline rule */}
          <div className="flex w-full max-w-4xl items-center justify-between gap-2 sm:gap-6">
            <motion.p
              style={{ x: leftFlankX }}
              className="whitespace-nowrap font-inter-tight text-[9px] sm:text-xs font-semibold uppercase tracking-[0.12em] sm:tracking-[0.22em] opacity-90 will-change-transform"
            >
              PORTFOLIO V3 {" "}
              <span className="font-instrument-serif semibold italic text-[10.5px] sm:text-sm tracking-[0.02em] normal-case opacity-85">
               Redesigned.
              </span>
            </motion.p>

            <SvgArrowLine
              direction="both-x"
              tipSize={11}
              className="hidden md:inline-flex flex-1 opacity-40"
            />

            <motion.p
              style={{ x: rightFlankX }}
              className="whitespace-nowrap font-instrument-sans text-[9px] sm:text-xs font-semibold tracking-[0.06em] sm:tracking-[0.12em] uppercase opacity-90 will-change-transform text-right"
            >
              CS {getAcademicStatus()}{" "}
              <span className="font-instrument-serif semibold italic normal-case tracking-normal text-[10.5px] sm:text-sm">
                &minus; Falling into the AI World
              </span>
            </motion.p>
          </div>

          <HeroLogoAnimation />
        </div>
      </motion.div>

      {/* Left Editorial Anchor + FillRise CV CTA — positioned clear of xl LineSidebar and balanced cleanly across dimensions */}
      <motion.div
        style={{ y: bottomHeroY, scale: bottomHeroScale, opacity: bottomHeroOpacity }}
        className="pointer-events-none absolute left-5 bottom-[24vh] max-w-[60vw] sm:left-8 sm:bottom-[25vh] sm:max-w-xs lg:left-[5vw] xl:left-[12.5rem] lg:bottom-[27vh] [@media(max-height:520px)]:left-6 [@media(max-height:520px)]:bottom-[11vh] [@media(max-height:520px)]:max-w-[215px] z-[82] will-change-transform"
      >
        <div className="flex flex-col items-start gap-2.5">
          <div className="text-[#001427] dark:text-[#F5F7FA] transition-colors duration-300">
            <span
              aria-hidden="true"
              className="mb-2 block h-px w-8 bg-current opacity-40"
            />
            <SplitTextReveal
              key={`hero-sub-${pathname}`}
              as="p"
              mode="words"
              trigger="mount"
              delay={0.42}
              duration={0.85}
              stagger={0.025}
              className="font-inter-tight text-xs sm:text-sm font-medium max-w-[185px] sm:max-w-[215px] lg:max-w-[11vw] leading-relaxed"
              text="Trying to not get replaced by AI, just moving faster than it."
            />
          </div>

          <div className="pointer-events-auto mt-1">
            <FillRiseButton
              href="/Kirby_O._Cope-Resume.pdf"
              download="Kirby_O._Cope-Resume.pdf"
              target="_blank"
              rel="noopener noreferrer"
              variant="crimson"
              size="md"
              trailingIcon={<ArrowDownIcon className="h-3.5 w-3.5" />}
            >
              Download CV here!
            </FillRiseButton>
          </div>
        </div>
      </motion.div>

      {/* Right Weather Chassis + Orbital Scroll Ring — visible across all viewports without overlapping CTA or ChatBot */}
      <motion.div
        style={{ y: bottomHeroY, opacity: bottomHeroOpacity }}
        className="pointer-events-none absolute right-5 bottom-[13vh] sm:bottom-[25vh] sm:right-[4vw] lg:right-[5vw] lg:bottom-[27vh] [@media(max-height:520px)]:right-[max(4vw,84px)] [@media(max-height:520px)]:bottom-[11vh] z-[82] flex flex-col items-end gap-2 sm:gap-3 will-change-transform"
      >
        <div className="pointer-events-auto opacity-85 [@media(max-height:520px)]:scale-[0.54] [@media(max-height:520px)]:origin-bottom-right [@media(max-height:520px)]:-mb-5">
          {mountBackgroundEffects && (
            <ScrollReveal variant="scale" delay={0.2}>
              <CircularText
                className="font-inter-tight"
                text="Scroll Down For More -"
                spinDuration={6}
              />
            </ScrollReveal>
          )}
        </div>
        <div className="pointer-events-auto [@media(max-height:520px)]:scale-[0.82] [@media(max-height:520px)]:origin-bottom-right">
          <WeatherCompact city="Bicol" />
        </div>
      </motion.div>
    </section>
  );
}
