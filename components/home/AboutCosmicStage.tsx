"use client";

import React, { useEffect, useRef } from "react";
import {
  motion,
  useInView,
  useScroll,
  useSpring,
  useTransform,
} from "framer-motion";
import { useTheme } from "@/context/ThemeProvider";
import { SplitTextReveal } from "@/components/ui/SplitTextReveal";

interface Star {
  x: number;
  y: number;
  r: number;
  alpha: number;
  speed: number;
  phase: number;
  warm: boolean;
  sparkle: boolean;
}

interface ShootingStarSeed {
  startX: number;
  startY: number;
  dirX: number;
  dirY: number;
  speed: number;
  tailLen: number;
  period: number;
  phase: number;
}

function createStarfield(count: number): Star[] {
  let seed = 20260417;
  const rand = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 4294967296;
  };

  const stars: Star[] = [];
  for (let i = 0; i < count; i++) {
    const isSparkle = i < 24;
    stars.push({
      x: rand(),
      y: rand() * 0.94,
      r: isSparkle ? 1.45 + rand() * 1.45 : 0.5 + rand() * 1.15,
      alpha: isSparkle ? 0.6 + rand() * 0.38 : 0.24 + rand() * 0.58,
      speed: 0.55 + rand() * 1.35,
      phase: rand() * Math.PI * 2,
      warm: rand() > 0.45,
      sparkle: isSparkle,
    });
  }
  return stars;
}

const STARS = createStarfield(185);

const METEORS: ShootingStarSeed[] = [
  { startX: 0.82, startY: 0.14, dirX: -0.78, dirY: 0.42, speed: 520, tailLen: 145, period: 6.2, phase: 0.8 },
  { startX: 0.18, startY: 0.12, dirX: 0.82, dirY: 0.36, speed: 490, tailLen: 135, period: 8.5, phase: 3.7 },
  { startX: 0.64, startY: 0.08, dirX: -0.84, dirY: 0.38, speed: 560, tailLen: 160, period: 10.8, phase: 6.4 },
];

export function StarfieldCanvas({
  active,
  isDark,
}: {
  active: boolean;
  isDark: boolean;
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const reducedMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches;

    let width = 0;
    let height = 0;

    const resize = () => {
      const parent = canvas.parentElement;
      const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      width = parent?.clientWidth || window.innerWidth;
      height = parent?.clientHeight || window.innerHeight;
      canvas.width = Math.max(1, Math.floor(width * dpr));
      canvas.height = Math.max(1, Math.floor(height * dpr));
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    resize();
    window.addEventListener("resize", resize, { passive: true });

    let rafId: number | null = null;
    const start = performance.now();

    // Pre-bake 64x64 radial sparkle sprite variants to avoid creating 24 CanvasGradients per frame
    const makeGlowSprite = (innerColor: string) => {
      const off = document.createElement("canvas");
      off.width = 64;
      off.height = 64;
      const octx = off.getContext("2d");
      if (octx) {
        const g = octx.createRadialGradient(32, 32, 0, 32, 32, 32);
        g.addColorStop(0, innerColor);
        g.addColorStop(1, "rgba(0, 0, 0, 0)");
        octx.fillStyle = g;
        octx.fillRect(0, 0, 64, 64);
      }
      return off;
    };
    const warmGlowSprite = makeGlowSprite(
      isDark ? "rgba(253, 224, 142, 0.72)" : "rgba(217, 119, 6, 0.40)",
    );
    const coolGlowSprite = makeGlowSprite(
      isDark ? "rgba(186, 230, 253, 0.62)" : "rgba(37, 99, 235, 0.36)",
    );

    const drawFrame = (now: number) => {
      const t = (now - start) / 1000;
      ctx.clearRect(0, 0, width, height);

      for (let i = 0; i < STARS.length; i++) {
        const s = STARS[i];
        const sx = s.x * width;
        const sy = s.y * height;
        const twinkle = reducedMotion
          ? 1
          : 0.62 + 0.38 * Math.sin(t * s.speed + s.phase);
        const a = s.alpha * twinkle * (isDark ? 1 : 0.82);

        const color = isDark
          ? s.warm
            ? `rgba(255, 238, 198, ${a.toFixed(3)})`
            : `rgba(219, 234, 254, ${a.toFixed(3)})`
          : s.warm
            ? `rgba(180, 105, 14, ${a.toFixed(3)})`
            : `rgba(30, 64, 138, ${a.toFixed(3)})`;

        if (s.sparkle) {
          const glowR = s.r * 5.6;
          ctx.save();
          ctx.globalAlpha = a;
          ctx.drawImage(
            s.warm ? warmGlowSprite : coolGlowSprite,
            sx - glowR,
            sy - glowR,
            glowR * 2,
            glowR * 2,
          );
          ctx.restore();

          const spikeLen = s.r * 7.2 * twinkle;
          ctx.strokeStyle = color;
          ctx.lineWidth = 0.85;
          ctx.beginPath();
          ctx.moveTo(sx - spikeLen, sy);
          ctx.lineTo(sx + spikeLen, sy);
          ctx.moveTo(sx, sy - spikeLen);
          ctx.lineTo(sx, sy + spikeLen);
          ctx.stroke();
        }

        ctx.fillStyle = color;
        ctx.beginPath();
        ctx.arc(sx, sy, s.r, 0, Math.PI * 2);
        ctx.fill();
      }

      // Render shooting stars streaking diagonally across the cosmos
      if (!reducedMotion) {
        for (let m = 0; m < METEORS.length; m++) {
          const ms = METEORS[m];
          const cycle = (t + ms.phase) % ms.period;
          const activeDur = 1.25;
          if (cycle <= activeDur) {
            const prog = cycle / activeDur;
            const env =
              Math.min(1, prog / 0.16) * Math.min(1, (1 - prog) / 0.38);
            const len = Math.hypot(ms.dirX, ms.dirY) || 1;
            const nx = ms.dirX / len;
            const ny = ms.dirY / len;

            const hx = ms.startX * width + nx * prog * ms.speed;
            const hy = ms.startY * height + ny * prog * ms.speed;
            const tx = hx - nx * ms.tailLen;
            const ty = hy - ny * ms.tailLen;

            const tailGrad = ctx.createLinearGradient(hx, hy, tx, ty);
            if (isDark) {
              tailGrad.addColorStop(0, `rgba(255, 252, 240, ${(0.95 * env).toFixed(3)})`);
              tailGrad.addColorStop(0.35, `rgba(125, 211, 252, ${(0.55 * env).toFixed(3)})`);
              tailGrad.addColorStop(1, "rgba(125, 211, 252, 0)");
            } else {
              tailGrad.addColorStop(0, `rgba(180, 83, 9, ${(0.85 * env).toFixed(3)})`);
              tailGrad.addColorStop(0.4, `rgba(37, 99, 235, ${(0.45 * env).toFixed(3)})`);
              tailGrad.addColorStop(1, "rgba(37, 99, 235, 0)");
            }

            ctx.strokeStyle = tailGrad;
            ctx.lineWidth = 1.8;
            ctx.beginPath();
            ctx.moveTo(hx, hy);
            ctx.lineTo(tx, ty);
            ctx.stroke();

            ctx.fillStyle = isDark
              ? `rgba(255, 255, 255, ${(0.95 * env).toFixed(3)})`
              : `rgba(217, 119, 6, ${(0.85 * env).toFixed(3)})`;
            ctx.beginPath();
            ctx.arc(hx, hy, 2.1, 0, Math.PI * 2);
            ctx.fill();
          }
        }
      }

      if (active && !reducedMotion) {
        rafId = requestAnimationFrame(drawFrame);
      }
    };

    drawFrame(performance.now());

    return () => {
      if (rafId !== null) cancelAnimationFrame(rafId);
      window.removeEventListener("resize", resize);
    };
  }, [active, isDark]);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 h-full w-full"
    />
  );
}

export function GeometricHairlines({
  isDark,
  centered = false,
}: {
  isDark: boolean;
  centered?: boolean;
}) {
  const cx = centered ? 720 : 888;
  const cy = centered ? 450 : 344;
  const primaryStroke = isDark ? "#F7F7EE" : "#1E3A8A";
  const accentStroke = isDark ? "#FBBF24" : "#B45309";

  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 1440 900"
      preserveAspectRatio="xMidYMid slice"
      className={`pointer-events-none absolute inset-0 h-full w-full transition-opacity duration-500 ${
        isDark ? "opacity-[0.16]" : "opacity-[0.20]"
      }`}
      fill="none"
    >
      <g stroke={primaryStroke} strokeWidth="0.6">
        {/* Delicate heavenly sunbeam hairlines & golden-ratio axes */}
        <line x1={cx} y1="60" x2={cx} y2="840" strokeDasharray="2 7" strokeOpacity="0.48" />
        <line x1="180" y1={cy} x2="1260" y2={cy} strokeDasharray="2 7" strokeOpacity="0.48" />
        <line x1={cx - 320} y1={cy - 320} x2={cx + 320} y2={cy + 320} strokeDasharray="1.5 8" strokeOpacity="0.38" />
        <line x1={cx + 320} y1={cy - 320} x2={cx - 320} y2={cy + 320} strokeDasharray="1.5 8" strokeOpacity="0.38" />

        {/* Smaller, intricate seraphic halo rings & vesica-piscis mandorla */}
        <circle cx={cx} cy={cy} r="52" strokeOpacity="0.72" />
        <circle cx={cx} cy={cy} r="94" strokeOpacity="0.78" />
        <circle cx={cx} cy={cy} r="142" strokeDasharray="2 5" strokeOpacity="0.72" />
        <circle cx={cx} cy={cy} r="204" strokeOpacity="0.46" />
        <ellipse cx={cx} cy={cy} rx="142" ry="68" strokeOpacity="0.42" />
        <ellipse cx={cx} cy={cy} rx="68" ry="142" strokeOpacity="0.42" />

        {/* Smaller flanking celestial sanctum rings */}
        <circle cx={cx - 210} cy={cy} r="64" strokeDasharray="1.5 5" strokeOpacity="0.58" />
        <circle cx={cx + 210} cy={cy} r="64" strokeDasharray="1.5 5" strokeOpacity="0.58" />
        <circle cx={cx} cy={cy - 180} r="44" strokeOpacity="0.45" />
        <circle cx={cx} cy={cy + 180} r="44" strokeOpacity="0.45" />
      </g>

      {/* Gold-accented harmonic seraphic arcs & 4-point star-cross constellation nodes */}
      <g stroke={accentStroke} strokeWidth="0.7">
        <circle cx={cx} cy={cy} r="72" strokeDasharray="1 6" strokeOpacity="0.82" />
        <circle cx={cx} cy={cy} r="118" strokeDasharray="8 6 1.5 6" strokeOpacity="0.68" />
        <circle cx={cx} cy={cy} r="172" strokeDasharray="3 9" strokeOpacity="0.52" />
        {/* 4-point diamond star glints */}
        <path
          d={`M${cx} ${cy - 6} L${cx + 1.8} ${cy - 1.8} L${cx + 6} ${cy} L${cx + 1.8} ${cy + 1.8} L${cx} ${cy + 6} L${cx - 1.8} ${cy + 1.8} L${cx - 6} ${cy} L${cx - 1.8} ${cy - 1.8} Z`}
          fill={accentStroke}
          fillOpacity="0.82"
          stroke="none"
        />
        <path
          d={`M${cx - 142} ${cy - 5} L${cx - 140.5} ${cy - 1.5} L${cx - 137} ${cy} L${cx - 140.5} ${cy + 1.5} L${cx - 142} ${cy + 5} L${cx - 143.5} ${cy + 1.5} L${cx - 147} ${cy} L${cx - 143.5} ${cy - 1.5} Z`}
          fill={accentStroke}
          fillOpacity="0.75"
          stroke="none"
        />
        <path
          d={`M${cx + 142} ${cy - 5} L${cx + 143.5} ${cy - 1.5} L${cx + 147} ${cy} L${cx + 143.5} ${cy + 1.5} L${cx + 142} ${cy + 5} L${cx + 140.5} ${cy + 1.5} L${cx + 137} ${cy} L${cx + 140.5} ${cy - 1.5} Z`}
          fill={accentStroke}
          fillOpacity="0.75"
          stroke="none"
        />
        <path
          d={`M${cx} ${cy - 147} L${cx + 1.5} ${cy - 143.5} L${cx + 5} ${cy - 142} L${cx + 1.5} ${cy - 140.5} L${cx} ${cy - 137} L${cx - 1.5} ${cy - 140.5} L${cx - 5} ${cy - 142} L${cx - 1.5} ${cy - 143.5} Z`}
          fill={accentStroke}
          fillOpacity="0.75"
          stroke="none"
        />
        <path
          d={`M${cx} ${cy + 137} L${cx + 1.5} ${cy + 140.5} L${cx + 5} ${cy + 142} L${cx + 1.5} ${cy + 143.5} L${cx} ${cy + 147} L${cx - 1.5} ${cy + 143.5} L${cx - 5} ${cy + 142} L${cx - 1.5} ${cy + 140.5} Z`}
          fill={accentStroke}
          fillOpacity="0.75"
          stroke="none"
        />
      </g>
    </svg>
  );
}

export function CosmicSacredBackground({
  active,
  centered = false,
}: {
  active: boolean;
  centered?: boolean;
}) {
  const { theme } = useTheme();
  const isDark = theme === "dark";

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 overflow-hidden transition-colors duration-700"
      style={{
        backgroundColor: isDark ? "#040711" : "#eef4fb",
      }}
    >
      {/* Primary celestial dome gradient (theme-adaptive) */}
      <div
        className="absolute inset-0 transition-opacity duration-700"
        style={{
          background: isDark
            ? "radial-gradient(ellipse 78% 68% at 58% 42%, rgba(28, 52, 102, 0.54) 0%, rgba(11, 20, 44, 0.76) 48%, #040711 100%)"
            : "radial-gradient(ellipse 82% 70% at 55% 42%, rgba(255, 251, 235, 0.92) 0%, rgba(219, 234, 254, 0.78) 48%, #dbeafe 100%)",
        }}
      />

      {/* Warm Renaissance gold & azure nebula bloom */}
      <div
        className="absolute inset-0 transition-opacity duration-700"
        style={{
          background: isDark
            ? "radial-gradient(circle 44vw at 54% 50%, rgba(234, 148, 62, 0.16) 0%, rgba(124, 58, 237, 0.08) 44%, transparent 74%), radial-gradient(circle 32vw at 82% 32%, rgba(56, 128, 210, 0.24) 0%, rgba(15, 23, 42, 0.08) 50%, transparent 76%)"
            : "radial-gradient(circle 44vw at 52% 48%, rgba(251, 191, 36, 0.20) 0%, rgba(56, 189, 248, 0.14) 46%, transparent 74%), radial-gradient(circle 34vw at 24% 28%, rgba(96, 165, 250, 0.22) 0%, transparent 70%)",
        }}
      />

      {/* Painterly atmospheric depth clouds */}
      <div
        className="absolute inset-0 opacity-65 transition-opacity duration-700"
        style={{
          background: isDark
            ? "radial-gradient(ellipse 52% 38% at 34% 68%, rgba(20, 48, 68, 0.48) 0%, transparent 70%), radial-gradient(ellipse 42% 32% at 78% 24%, rgba(36, 48, 92, 0.38) 0%, transparent 75%)"
            : "radial-gradient(ellipse 54% 40% at 32% 70%, rgba(186, 230, 253, 0.55) 0%, transparent 70%), radial-gradient(ellipse 44% 34% at 78% 24%, rgba(254, 243, 199, 0.60) 0%, transparent 75%)",
        }}
      />

      <StarfieldCanvas active={active} isDark={isDark} />
      <GeometricHairlines isDark={isDark} centered={centered} />
    </div>
  );
}

function TornHorizonDivider({ isDark }: { isDark: boolean }) {
  const fillHex = isDark ? "#030712" : "#f3f4f6";
  const rimStop = isDark
    ? "rgba(247, 247, 238, 0.10)"
    : "rgba(30, 58, 138, 0.10)";

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute bottom-0 inset-x-0 z-30 w-full overflow-hidden leading-none"
    >
      <svg
        viewBox="0 0 1440 120"
        preserveAspectRatio="none"
        className="block h-14 sm:h-20 w-full"
      >
        <defs>
          <linearGradient id="tornRimGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={rimStop} />
            <stop offset="100%" stopColor="rgba(3, 7, 18, 0)" />
          </linearGradient>
        </defs>
        <path
          d="M0,78 L64,72 L112,79 L154,67 L226,75 L268,61 L312,68 L388,58 L442,70 L496,64 L548,74 L616,56 L682,66 L746,59 L818,71 L874,62 L936,54 L1014,68 L1068,61 L1138,73 L1212,59 L1264,65 L1338,57 L1394,69 L1440,63 L1440,120 L0,120 Z"
          fill="url(#tornRimGrad)"
        />
        <path
          d="M0,88 L46,82 L88,89 L136,76 L194,85 L234,74 L278,82 L338,70 L396,81 L452,75 L514,86 L584,69 L646,79 L712,73 L786,84 L848,74 L912,66 L986,80 L1042,72 L1116,85 L1188,71 L1248,78 L1316,69 L1378,81 L1440,76 L1440,120 L0,120 Z"
          fill={fillHex}
        />
      </svg>
    </div>
  );
}

export default function AboutCosmicStage() {
  const { theme } = useTheme();
  const isDark = theme === "dark";
  const stageRef = useRef<HTMLDivElement>(null);
  const isInView = useInView(stageRef, { margin: "300px 0px 300px 0px" });

  const { scrollYProgress } = useScroll({
    target: stageRef,
    offset: ["start start", "end end"],
  });
  const p = useSpring(scrollYProgress, {
    stiffness: 220,
    damping: 36,
    mass: 0.45,
  });

  const titleY = useTransform(p, [0.0, 0.42, 1], ["12vh", "0vh", "-6vh"], {
    clamp: true,
  });
  const titleOpacity = useTransform(p, [0.0, 0.22, 1], [0.14, 1, 1], {
    clamp: true,
  });
  const leadY = useTransform(p, [0.10, 0.44, 1], ["28px", "0px", "-22px"], {
    clamp: true,
  });
  const leadOpacity = useTransform(p, [0.08, 0.36, 1], [0, 1, 1], {
    clamp: true,
  });
  const portraitScale = useTransform(p, [0.0, 0.48, 1], [1.05, 1, 0.98], {
    clamp: true,
  });
  const portraitY = useTransform(p, [0.0, 0.48, 1], ["3vh", "0vh", "-2.5vh"], {
    clamp: true,
  });
  const skyScale = useTransform(p, [0.0, 1], [1.06, 1], { clamp: true });

  return (
    <div
      ref={stageRef}
      className="relative w-full h-[170vh] lg:h-[195vh] transition-colors duration-700"
      style={{ backgroundColor: isDark ? "#040711" : "#eef4fb" }}
    >
      <div
        className="sticky top-0 h-screen w-full overflow-hidden transition-colors duration-700"
        style={{ backgroundColor: isDark ? "#040711" : "#eef4fb" }}
      >
        {/* Shared theme-adaptive Cosmic Sacred-Geometry + Starfield & Shooting Stars backdrop */}
        <motion.div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0"
          style={{ scale: skyScale }}
        >
          <CosmicSacredBackground active={isInView} centered={false} />
        </motion.div>

        {/* Soft top dusk feather joining MayonBusRideSection cleanly into AboutCosmicStage */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 top-0 z-[15] h-24 transition-colors duration-700"
          style={{
            background: isDark
              ? "linear-gradient(to bottom, #040711 0%, transparent 100%)"
              : "linear-gradient(to bottom, #eef4fb 0%, transparent 100%)",
          }}
        />

        {/* Right-aligned dramatic portrait (public/ME.png) */}
        <motion.div
          className="pointer-events-none absolute top-14 sm:top-16 right-0 sm:right-[-2vw] lg:top-auto lg:bottom-0 lg:-right-[1vw] z-10 flex items-end justify-end will-change-transform"
          style={{ scale: portraitScale, y: portraitY, transformOrigin: "70% 100%" }}
        >
          <div
            className="relative w-[68vw] sm:w-[50vw] lg:w-[44.5vw] max-w-[310px] sm:max-w-[420px] lg:max-w-[710px]"
            style={{
              aspectRatio: "1554 / 1708",
              WebkitMaskImage:
                "linear-gradient(to bottom, black 70%, rgba(0,0,0,0.58) 87%, transparent 100%)",
              maskImage:
                "linear-gradient(to bottom, black 70%, rgba(0,0,0,0.58) 87%, transparent 100%)",
            }}
          >
            <img
              src="/ME.webp?v=2"
              alt="Kirby Cope portrait"
              loading="lazy"
              decoding="async"
              draggable={false}
              className="h-full w-full object-contain object-bottom drop-shadow-[0_28px_65px_rgba(15,23,42,0.55)]"
            />
          </div>
        </motion.div>

        {/* Foreground Typography Column — no outer z-* isolation so display lockup blends over ME.png & starfield */}
        <div className="relative flex h-full w-full justify-end">
          <div className="flex w-full lg:w-4/5 flex-col justify-end lg:justify-center px-5 sm:px-10 lg:pl-6 lg:pr-16 pt-[60vw] sm:pt-[42vw] pb-16 lg:pt-[14vh] lg:pb-16">
            <motion.div
              className="era-blend-diff relative z-20 will-change-transform"
              style={{ y: titleY, opacity: titleOpacity }}
            >
              <h2 className="font-inter-tight font-bold tracking-[-0.045em] leading-[0.86] text-[clamp(3.25rem,11.8vw,10.5rem)] select-none">
                Kirby Cope
              </h2>
            </motion.div>

            <motion.div
              className="relative z-20 mt-6 sm:mt-10 lg:mt-[8vh] max-w-xl lg:max-w-[39rem] will-change-transform"
              style={{ y: leadY, opacity: leadOpacity }}
            >
              <p className="font-instrument-serif text-slate-800 dark:text-[#F7F7EE]/95 text-[clamp(1.42rem,2.85vw,2.55rem)] leading-[1.08] tracking-[-0.02em] drop-shadow-[0_4px_18px_rgba(255,255,255,0.75)] dark:drop-shadow-[0_6px_24px_rgba(0,0,0,0.85)] transition-colors duration-500">
                <span
                  aria-hidden="true"
                  className="font-instrument-serif italic float-left text-[clamp(3.3rem,6vw,5.2rem)] leading-[0.76] pr-3 pt-1 text-slate-900 dark:text-[#F7F7EE]"
                >
                  C
                </span>
                <span className="sr-only">C</span>
                <SplitTextReveal
                  as="span"
                  mode="words"
                  trigger="inView"
                  duration={0.85}
                  stagger={0.018}
                  text="omputer Science student, full-stack developer, and multimedia artist from Bicol — trying not to get replaced by AI, just moving faster than it."
                />
              </p>
            </motion.div>
          </div>
        </div>
      </div>

      {/* Ragged deckle/mist horizon edge transitioning cleanly into FlowingMenu */}
      <TornHorizonDivider isDark={isDark} />
    </div>
  );
}
