"use client";

import React, { useEffect, useRef, useState } from "react";
import nextDynamic from "next/dynamic";
import {
  motion,
  useInView,
  useMotionTemplate,
  useMotionValueEvent,
  useScroll,
  useSpring,
  useTransform,
} from "framer-motion";
import { CloudShaderOverlay } from "@/components/ui/cloud-shader";
import { CosmicSacredBackground } from "@/components/home/AboutCosmicStage";
import { useTheme } from "@/context/ThemeProvider";

const SkyBackground = nextDynamic(
  () =>
    import("@/components/SkyDistortion/SkyDistortion").then((mod) => ({
      default: mod.SkyBackground,
    })),
  {
    ssr: false,
    loading: () => <div className="absolute inset-0" />,
  },
);

// /astronaut-reach.png is mefall.png rotated 90° clockwise and cropped to the
// body (361 x 389). The pointing fingertip sits at the right edge, 24.7% down.
const ASTRO_ASPECT = 389 / 361;
const FINGER_Y = 0.247;
const ASTRO_W = "clamp(165px, 34vw, 620px)";
const ASTRO_H = `calc(${ASTRO_W} * ${ASTRO_ASPECT})`;
const ASTRO_TOP = `calc(50% - ${ASTRO_H} * ${FINGER_Y})`;

// The suit guy (mefall.webm, 1920x1080 with alpha). Rotated 90° clockwise the
// frame is 1080x1920 and his body occupies x 282..686, y 782..1215 (404 x 433).
// His raised fingertip is on the right edge of that box, 22.3% down.
const SUIT_CROP_W = 404;
const SUIT_CROP_H = 433;
const SUIT_FINGER_Y = 96.5 / SUIT_CROP_H;
const SUIT_W = ASTRO_W;
const SUIT_H = `calc(${SUIT_W} * ${SUIT_CROP_H / SUIT_CROP_W})`;
const SUIT_TOP = `calc(50% - ${SUIT_H} * ${SUIT_FINGER_Y})`;
const U = `(${SUIT_W} / ${SUIT_CROP_W})`;

export default function CreationOfAdamSection() {
  const { theme } = useTheme();
  const isDark = theme === "dark";
  const containerRef = useRef<HTMLDivElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const frozenRef = useRef(false);
  const [portalPhase, setPortalPhase] = useState<"approach" | "portal" | "done">("approach");
  const [isSceneActive, setIsSceneActive] = useState(false);
  const [portalMounted, setPortalMounted] = useState(false);

  const isInView = useInView(containerRef, { margin: "0px 0px 0px 0px" });

  const { scrollYProgress } = useScroll({
    target: containerRef,
    offset: ["start start", "end end"],
  });
  const { scrollYProgress: enterProgress } = useScroll({
    target: containerRef,
    offset: ["start end", "start start"],
  });
  const p = useSpring(scrollYProgress, { stiffness: 260, damping: 40, mass: 0.4 });

  // Pure GPU-compositor opacity reveal across -mt-[100vh] once Orbit's exit cloud blanket swells (0.38 -> 0.94)
  const sceneMountOpacity = useTransform(enterProgress, [0.38, 0.94], [0, 1], {
    clamp: true,
  });
  const approachVeilOpacity = useTransform(scrollYProgress, [0, 0.14, 0.34], [0.76, 0.48, 0], {
    clamp: true,
  });
  const arrivalCrestOpacity = useTransform(enterProgress, [0, 0.25, 0.90, 1], [0, 0.96, 0.96, 0.85], {
    clamp: true,
  });

  // Portal cloud shader erupting from fingertip touch (0.68 -> 0.97)
  const portalFade = useTransform(p, [0.68, 0.97], [0, 1], { clamp: true });

  const openT = useTransform(
    portalFade,
    [0, 0.08, 0.3, 0.52, 0.74, 0.96, 1],
    [0, 0, 0.156, 0.5, 0.844, 1, 1],
    { clamp: true },
  );
  const domHolePct = useTransform(openT, [0, 1], [-14, 118]);
  const maskInner = useTransform(domHolePct, (v) => v - 6);
  const maskOuter = useTransform(domHolePct, (v) => v + 12);
  const portalMask = useMotionTemplate`radial-gradient(circle farthest-corner at 50% 50%, transparent ${maskInner}%, rgba(0, 0, 0, 0.5) ${domHolePct}%, black ${maskOuter}%)`;

  useMotionValueEvent(enterProgress, "change", (value) => {
    const active = isInView && value >= 0.34;
    setIsSceneActive((prev) => (prev === active ? prev : active));
  });

  useEffect(() => {
    if (!isInView) {
      setIsSceneActive(false);
    } else if (enterProgress.get() >= 0.34) {
      setIsSceneActive(true);
    }
  }, [isInView, enterProgress]);

  useMotionValueEvent(p, "change", (value) => {
    const nextPhase =
      value >= 0.985 ? "done" : value >= 0.68 ? "portal" : "approach";
    setPortalPhase((prev) => (prev === nextPhase ? prev : nextPhase));
    const needPortal = isInView && value >= 0.52 && value < 0.995;
    setPortalMounted((prev) => (prev === needPortal ? prev : needPortal));
  });

  useEffect(() => {
    const v = videoRef.current;
    if (!v) return;
    v.loop = true;
    if (isSceneActive && scrollYProgress.get() < 0.4) {
      frozenRef.current = false;
      v.play().catch(() => {});
    } else {
      v.pause();
    }
  }, [isSceneActive, scrollYProgress]);

  useMotionValueEvent(scrollYProgress, "change", (value) => {
    const v = videoRef.current;
    if (!v) return;
    if (value >= 0.4 && !frozenRef.current) {
      frozenRef.current = true;
      v.pause();
      v.currentTime = 0;
    } else if (value < 0.36 && frozenRef.current && isSceneActive) {
      frozenRef.current = false;
      v.play().catch(() => {});
    }
  });

  const leftX = useTransform(p, [0, 0.15, 0.62, 0.7], ["-22vw", "-12vw", "-0.6vw", "0vw"], {
    clamp: true,
  });
  const rightX = useTransform(p, [0, 0.15, 0.62, 0.7], ["22vw", "12vw", "0.6vw", "0vw"], {
    clamp: true,
  });
  const leftRot = useTransform(p, [0, 0.4, 0.7], [-6, -1.5, 0], { clamp: true });
  const rightRot = useTransform(p, [0, 0.4, 0.7], [6, 1.5, 0], { clamp: true });
  const leftY = useTransform(p, [0, 0.4, 0.7], ["-3vh", "1vh", "0vh"], { clamp: true });
  const rightY = useTransform(p, [0, 0.4, 0.7], ["3vh", "-1vh", "0vh"], { clamp: true });

  const cameraScale = useTransform(p, [0, 0.3, 0.7, 0.96], [1, 1, 1.55, 2.05], { clamp: true });

  // Cosmic sacred-geometry background parallax
  const bgScale = useTransform(p, [0, 0.3, 0.7, 0.96], [1, 1.03, 1.16, 1.28], { clamp: true });
  const bgY = useTransform(p, [0, 0.3, 0.7, 0.96], ["0%", "1%", "3.5%", "6%"], { clamp: true });

  // Sacred astrolabe touch-ring convergence around fingertips
  const haloRotate = useTransform(p, [0, 0.7, 1], [0, 48, 90]);
  const haloScale = useTransform(p, [0, 0.55, 0.68, 0.76], [1.04, 0.76, 0.54, 1.42], { clamp: true });
  const haloOpacity = useTransform(p, [0.06, 0.32, 0.68, 0.78], [0, 0.82, 0.96, 0], { clamp: true });

  // Multi-layered heavenly foreground clouds parallax (near cradle, mid nimbus bank, and upper celestial canopy)
  const fgScale = useTransform(p, [0, 0.3, 0.7, 0.96], [1.02, 1.08, 1.28, 1.52], { clamp: true });
  const fgY = useTransform(p, [0, 0.3, 0.7, 0.96], ["0%", "1.5%", "4.5%", "8.5%"], { clamp: true });
  const fgOpacity = useTransform(p, [0, 0.74, 0.95], [0.88, 0.82, 0.14], { clamp: true });

  const fgMidScale = useTransform(p, [0, 0.3, 0.7, 0.96], [1.06, 1.14, 1.36, 1.62], { clamp: true });
  const fgMidY = useTransform(p, [0, 0.3, 0.7, 0.96], ["2%", "-1.5%", "-5%", "-9%"], { clamp: true });
  const fgMidOpacity = useTransform(p, [0, 0.72, 0.94], [0.76, 0.72, 0.10], { clamp: true });

  const fgCanopyScale = useTransform(p, [0, 0.5, 0.92], [1.04, 1.16, 1.38], { clamp: true });
  const fgCanopyY = useTransform(p, [0, 0.5, 0.92], ["0%", "-3%", "-7%"], { clamp: true });
  const fgCanopyOpacity = useTransform(p, [0, 0.70, 0.94], [0.58, 0.52, 0.08], { clamp: true });

  // Touch ignition spark & horizontal flare
  const sparkScale = useTransform(p, [0.67, 0.695, 0.725, 0.77], [0, 1.65, 2.2, 0], { clamp: true });
  const sparkOpacity = useTransform(p, [0.67, 0.695, 0.725, 0.77], [0, 1, 0.85, 0], { clamp: true });
  const flareX = useTransform(p, [0.675, 0.70, 0.735, 0.78], [0, 1.5, 2.2, 0], { clamp: true });

  const figuresOpacity = useTransform(p, [0.73, 0.88, 0.97], [1, 0.82, 0], { clamp: true });
  const figuresFilter = useTransform(
    p,
    [0.72, 0.84, 0.96],
    ["blur(0px) brightness(1)", "blur(2px) brightness(1.32)", "blur(10px) brightness(1.15)"],
    { clamp: true },
  );

  // Separated editorial convergence typography plane during approach (0.06 -> 0.72)
  const typogOpacity = useTransform(p, [0.06, 0.18, 0.58, 0.71], [0, 1, 1, 0], { clamp: true });
  const leftWordX = useTransform(p, [0.06, 0.62], ["-5vw", "1.5vw"], { clamp: true });
  const rightWordX = useTransform(p, [0.06, 0.62], ["5vw", "-1.5vw"], { clamp: true });
  const planeScale = useTransform(p, [0.08, 0.60, 0.72], [0.96, 1, 1.12], { clamp: true });

  const ring = {
    left: "50%",
    top: "50%",
    x: "-50%",
    y: "-50%",
    mixBlendMode: "screen" as const,
  };

  return (
    <div
      ref={containerRef}
      id="creation"
      className="relative z-30 w-full h-[260vh] lg:h-[300vh] select-none"
    >
      {/* Billowing cloud apron straddling y=0 of #creation (outside overflow-hidden sticky) to erase the entry seam */}
      <motion.div
        aria-hidden="true"
        className="pointer-events-none absolute -top-[28vh] inset-x-0 z-[75] h-[56vh] overflow-hidden"
        style={{
          opacity: portalPhase === "approach" ? arrivalCrestOpacity : 0,
          maskImage:
            "linear-gradient(to bottom, transparent 0%, rgba(0,0,0,0.75) 28%, black 46%, black 56%, rgba(0,0,0,0.7) 74%, transparent 100%)",
          WebkitMaskImage:
            "linear-gradient(to bottom, transparent 0%, rgba(0,0,0,0.75) 28%, black 46%, black 56%, rgba(0,0,0,0.7) 74%, transparent 100%)",
        }}
      >
        <div
          className="pointer-events-none absolute inset-0"
          style={{
            background: isDark
              ? "linear-gradient(to bottom, rgba(71,106,158,0.88) 0%, rgba(44,68,108,0.92) 50%, rgba(13,31,61,0.82) 100%)"
              : "linear-gradient(to bottom, rgba(182,211,238,0.92) 0%, rgba(164,198,230,0.95) 50%, rgba(155,187,225,0.85) 100%)",
          }}
        />
        <img
          src="/Sky/Transi.webp"
          alt=""
          aria-hidden="true"
          loading="eager"
          decoding="async"
          className={`h-full w-full object-cover object-center transition-[filter] duration-500 ${
            isDark
              ? "opacity-95 brightness-[0.95] contrast-[1.02]"
              : "opacity-95 contrast-[0.58] brightness-[1.92] saturate-[0.42]"
          }`}
        />
      </motion.div>

      <motion.div
        className={`sticky top-0 h-screen w-full overflow-hidden ${
          portalPhase === "done" || !isSceneActive ? "pointer-events-none" : ""
        }`}
        style={{
          opacity: portalPhase === "done" ? 0 : sceneMountOpacity,
          visibility: isSceneActive ? "visible" : "hidden",
        }}
      >
        {portalPhase === "approach" && (
          <motion.div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 transition-colors duration-700"
            style={{
              backgroundColor: isDark ? "#0d1f3d" : "#9bbbe1",
              opacity: approachVeilOpacity,
            }}
          />
        )}

        {/* Scene 1 Layer: masked radially from the touch point outward during portal dispersal */}
        <motion.div
          className="absolute inset-0 will-change-transform"
          style={{
            opacity: portalPhase === "done" ? 0 : 1,
            maskImage: portalPhase === "portal" ? portalMask : undefined,
            WebkitMaskImage: portalPhase === "portal" ? portalMask : undefined,
          }}
        >
          {/* Shared Cosmic Sacred-Geometry + Starfield & Shooting Stars background from post-touch stage */}
          <motion.div
            className="pointer-events-none absolute -inset-[8%] z-0 will-change-transform"
            style={{
              scale: bgScale,
              y: bgY,
              transformOrigin: "50% 50%",
            }}
          >
            <CosmicSacredBackground active={isSceneActive && portalPhase !== "done"} centered={true} />
            <SkyBackground
              className="pointer-events-auto absolute inset-0 h-full w-full"
              distortion={isSceneActive && portalPhase === "approach"}
              renderImage={false}
              fluidPalette={
                isDark
                  ? { from: "#1e3a8a", to: "#fbbf24" }
                  : { from: "#93c5fd", to: "#fde68a" }
              }
            />
          </motion.div>

          <motion.div
            className="absolute inset-0 z-10 will-change-transform"
            style={{ scale: cameraScale, transformOrigin: "50% 50%" }}
          >
            {/* Delicate, smaller heavenly Seraphic Halo & Sacred Mandorla centered on the meeting fingertips */}
            <motion.div
              aria-hidden="true"
              className="pointer-events-none absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2"
              style={{
                rotate: haloRotate,
                scale: haloScale,
                opacity: haloOpacity,
              }}
            >
              <div
                className="pointer-events-none absolute inset-0 rounded-full blur-2xl"
                style={{
                  background: isDark
                    ? "radial-gradient(circle, rgba(253,230,138,0.24) 0%, rgba(147,197,253,0.12) 48%, transparent 74%)"
                    : "radial-gradient(circle, rgba(251,191,36,0.28) 0%, rgba(186,230,253,0.18) 50%, transparent 76%)",
                }}
              />
              <svg width="216" height="216" viewBox="0 0 216 216" fill="none">
                {/* Fine 12-ray divine sunbeams */}
                <g stroke={isDark ? "#FDE68A" : "#D97706"} strokeWidth="0.5" strokeOpacity="0.48">
                  <line x1="108" y1="14" x2="108" y2="202" strokeDasharray="2 5" />
                  <line x1="14" y1="108" x2="202" y2="108" strokeDasharray="2 5" />
                  <line x1="42" y1="42" x2="174" y2="174" strokeDasharray="1.5 6" />
                  <line x1="174" y1="42" x2="42" y2="174" strokeDasharray="1.5 6" />
                </g>
                {/* Outer seraphic whisper ring */}
                <circle
                  cx="108"
                  cy="108"
                  r="82"
                  stroke={isDark ? "#FBBF24" : "#B45309"}
                  strokeWidth="0.65"
                  strokeDasharray="2 6"
                  strokeOpacity="0.62"
                />
                {/* Heavenly vesica-piscis / mandorla petals */}
                <ellipse
                  cx="108"
                  cy="108"
                  rx="62"
                  ry="32"
                  stroke={isDark ? "#F7F7EE" : "#1E3A8A"}
                  strokeWidth="0.55"
                  strokeOpacity="0.42"
                />
                <ellipse
                  cx="108"
                  cy="108"
                  rx="32"
                  ry="62"
                  stroke={isDark ? "#F7F7EE" : "#1E3A8A"}
                  strokeWidth="0.55"
                  strokeOpacity="0.42"
                />
                {/* Delicate middle celestial ring */}
                <circle
                  cx="108"
                  cy="108"
                  r="58"
                  stroke={isDark ? "#93C5FD" : "#2563EB"}
                  strokeWidth="0.6"
                  strokeOpacity="0.52"
                />
                {/* Inner golden-ratio sanctum ring */}
                <circle
                  cx="108"
                  cy="108"
                  r="36"
                  stroke={isDark ? "#FDE68A" : "#D97706"}
                  strokeWidth="0.75"
                  strokeDasharray="8 4 1.5 4"
                  strokeOpacity="0.78"
                />
                <circle
                  cx="108"
                  cy="108"
                  r="18"
                  stroke={isDark ? "#FFFBEB" : "#B45309"}
                  strokeWidth="0.6"
                  strokeOpacity="0.68"
                />
                {/* 4-point celestial star glints at cardinal halo nodes */}
                <path
                  d="M108 20 L110 25 L115 27 L110 29 L108 34 L106 29 L101 27 L106 25 Z"
                  fill={isDark ? "#FDE68A" : "#D97706"}
                  fillOpacity="0.82"
                />
                <path
                  d="M108 182 L110 187 L115 189 L110 191 L108 196 L106 191 L101 189 L106 187 Z"
                  fill={isDark ? "#FDE68A" : "#D97706"}
                  fillOpacity="0.82"
                />
                <path
                  d="M20 108 L25 106 L27 101 L29 106 L34 108 L29 110 L27 115 L25 110 Z"
                  fill={isDark ? "#BAE6FD" : "#2563EB"}
                  fillOpacity="0.75"
                />
                <path
                  d="M182 108 L187 106 L189 101 L191 106 L196 108 L191 110 L189 115 L187 110 Z"
                  fill={isDark ? "#BAE6FD" : "#2563EB"}
                  fillOpacity="0.75"
                />
              </svg>
            </motion.div>

            <motion.div
              className="absolute inset-0"
              style={{ opacity: figuresOpacity, filter: figuresFilter }}
            >
              {/* Left: the guy in the suit (mefall.webm), rotated 90° clockwise, reaching right */}
              <motion.div
                className="absolute pointer-events-none overflow-visible"
                style={{
                  width: SUIT_W,
                  height: SUIT_H,
                  top: SUIT_TOP,
                  right: "50%",
                  x: leftX,
                  y: leftY,
                  rotate: leftRot,
                  transformOrigin: `100% ${SUIT_FINGER_Y * 100}%`,
                }}
              >
                <div
                  className="absolute"
                  style={{
                    width: `calc(1080 * ${U})`,
                    height: `calc(1920 * ${U})`,
                    left: `calc(-282 * ${U})`,
                    top: `calc(-782 * ${U})`,
                  }}
                >
                  <video
                    ref={videoRef}
                    className="absolute left-1/2 top-1/2 max-w-none drop-shadow-[0_20px_40px_rgba(15,23,42,0.35)]"
                    style={{
                      width: `calc(1920 * ${U})`,
                      height: `calc(1080 * ${U})`,
                      transform: "translate(-50%, -50%) rotate(90deg)",
                    }}
                    muted
                    playsInline
                    preload={isInView ? "auto" : "none"}
                  >
                    <source src="/mefall.webm?slot=creation" type="video/webm" />
                  </video>
                </div>
              </motion.div>

              {/* Right: the astronaut, mirrored, reaching left */}
              <motion.div
                className="absolute pointer-events-none"
                style={{
                  width: ASTRO_W,
                  height: ASTRO_H,
                  top: ASTRO_TOP,
                  left: "50%",
                  x: rightX,
                  y: rightY,
                  rotate: rightRot,
                  transformOrigin: `0% ${FINGER_Y * 100}%`,
                }}
              >
                <img
                  src="/astronaut-reach.png"
                  alt=""
                  aria-hidden
                  draggable={false}
                  className="h-full w-full -scale-x-100 drop-shadow-[0_20px_40px_rgba(15,23,42,0.35)]"
                />
              </motion.div>
            </motion.div>

            {/* Contact spark */}
            <motion.div
              className="absolute pointer-events-none rounded-full"
              style={{
                ...ring,
                width: 72,
                height: 72,
                scale: sparkScale,
                opacity: sparkOpacity,
                background:
                  "radial-gradient(circle, #ffffff 30%, rgba(253,230,138,0.92) 60%, transparent 80%)",
                boxShadow:
                  "0 0 42px 16px rgba(255,255,255,0.95), 0 0 90px 30px rgba(251,191,36,0.85)",
                zIndex: 30,
              }}
            />
            {/* Horizontal flare */}
            <motion.div
              className="absolute pointer-events-none rounded-full"
              style={{
                ...ring,
                width: "clamp(200px, 75vw, 460px)",
                height: 4,
                scaleX: flareX,
                opacity: sparkOpacity,
                background:
                  "linear-gradient(90deg, transparent, rgba(253,230,138,0.85) 30%, #fff 50%, rgba(186,230,253,0.85) 70%, transparent)",
                boxShadow: "0 0 24px 6px rgba(254,243,199,0.9)",
                zIndex: 30,
              }}
            />
          </motion.div>

          {/* Layer 1: Upper-corner & peripheral heavenly cloud canopy cradling the celestial vault */}
          <motion.div
            className="pointer-events-none absolute -inset-[10%] z-[57] select-none will-change-transform [mask-image:radial-gradient(ellipse_56%_50%_at_50%_52%,transparent_0%,transparent_48%,rgba(0,0,0,0.48)_72%,black_94%)]"
            style={{
              scale: fgCanopyScale,
              y: fgCanopyY,
              opacity: fgCanopyOpacity,
              transformOrigin: "50% 18%",
            }}
          >
            <img
              src="/Sky/SkyForegound.png"
              alt=""
              aria-hidden
              loading="eager"
              decoding="async"
              className={`h-full w-full -scale-y-100 -scale-x-100 object-cover transition-[filter] duration-500 ${
                isDark
                  ? "brightness-105 contrast-90"
                  : "contrast-[0.65] brightness-[1.72] saturate-[0.62]"
              }`}
            />
          </motion.div>

          {/* Layer 2: Mid-foreground billowing nimbus cloud amphitheater (Transi.webp + mirrored SkyForegound.png) */}
          <motion.div
            className="pointer-events-none absolute -inset-[10%] z-[58] select-none will-change-transform [mask-image:radial-gradient(ellipse_50%_46%_at_50%_44%,transparent_0%,rgba(0,0,0,0.28)_50%,black_84%)]"
            style={{
              scale: fgMidScale,
              y: fgMidY,
              opacity: fgMidOpacity,
              transformOrigin: "50% 78%",
            }}
          >
            <img
              src="/Sky/Transi.webp"
              alt=""
              aria-hidden
              loading="eager"
              decoding="async"
              className={`absolute inset-0 h-full w-full object-cover object-bottom transition-[filter] duration-500 ${
                isDark
                  ? "opacity-75 brightness-105 contrast-90"
                  : "opacity-85 contrast-[0.68] brightness-[1.68] saturate-[0.65]"
              }`}
            />
            <img
              src="/Sky/SkyForegound.png"
              alt=""
              aria-hidden
              loading="eager"
              decoding="async"
              className={`h-full w-full -scale-x-100 object-cover transition-[filter] duration-500 ${
                isDark
                  ? "opacity-80 brightness-100 contrast-90"
                  : "opacity-85 contrast-[0.62] brightness-[1.78] saturate-[0.60]"
              }`}
            />
          </motion.div>

          {/* Layer 3: Primary foreground heavenly cloud cradle & warm golden-ivory divine nimbus bloom */}
          <motion.div
            className="pointer-events-none absolute -inset-[10%] z-[60] select-none will-change-transform [mask-image:radial-gradient(ellipse_46%_42%_at_50%_45%,transparent_0%,rgba(0,0,0,0.38)_48%,black_82%)]"
            style={{
              scale: fgScale,
              y: fgY,
              opacity: fgOpacity,
              transformOrigin: "50% 85%",
            }}
          >
            <img
              src="/Sky/SkyForegound.png"
              alt=""
              aria-hidden
              loading="eager"
              decoding="async"
              className={`h-full w-full object-cover transition-[filter] duration-500 ${
                isDark
                  ? "brightness-105 contrast-95"
                  : "contrast-[0.72] brightness-[1.62] saturate-[0.68]"
              }`}
            />
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0"
              style={{
                background: isDark
                  ? "radial-gradient(ellipse 68% 36% at 50% 88%, rgba(251,191,36,0.14) 0%, rgba(56,189,248,0.10) 48%, transparent 80%)"
                  : "radial-gradient(ellipse 70% 38% at 50% 88%, rgba(254,243,199,0.52) 0%, rgba(186,230,253,0.32) 52%, transparent 82%)",
              }}
            />
          </motion.div>
        </motion.div>

        {/* Touch Portal Cloud Shader: lazily wakes only when reaching the fingertip touch zone */}
        {portalMounted && (
          <CloudShaderOverlay
            fadeMotionValue={portalFade}
            direction="portal"
            skyColor={isDark ? "#0d1f3d" : "#9bbbe1"}
            zIndex={66}
          />
        )}
      </motion.div>
    </div>
  );
}
