"use client";
import React, { useEffect, useRef, useState } from "react";
import dynamic from "next/dynamic";
import { useScroll } from "framer-motion";
import HeroSection from "./HeroSection";
import MayonOrbitOceanSection from "./MayonOrbitOceanSection";
import MayonBusRideSection from "./MayonBusRideSection";
import { shouldPlayHomeIntro } from "@/lib/intro";
import { useTheme } from "@/context/ThemeProvider";
const Drop = dynamic(() => import("./Drop"), {
  ssr: false,
});

const Universe = dynamic(() => import("./Universe"), {
  ssr: false,
});

const HeroMayonAtmosphere = dynamic(() => import("./HeroMayonAtmosphere"), {
  ssr: false,
  loading: () => null,
});

const smokeBaseClass =
  "pointer-events-none absolute left-0 w-full object-cover z-[51] scale-150 sm:scale-125 md:scale-100";

const HeroDrop = () => {
  const { theme } = useTheme();
  const isDark = theme === "dark";
  const preCreationRef = useRef<HTMLDivElement>(null);
  const heroDropRef = useRef<HTMLDivElement>(null);
  const orbitSectionRef = useRef<HTMLDivElement>(null);
  const busSectionRef = useRef<HTMLDivElement>(null);
  const smokeDownRef = useRef<HTMLVideoElement>(null);
  const smokeUpRef = useRef<HTMLVideoElement>(null);
  const { scrollYProgress } = useScroll({
    target: heroDropRef,
    offset: ["start start", "end start"],
  });
  const { scrollYProgress: preCreationProgress } = useScroll({
    target: preCreationRef,
    offset: ["start start", "end start"],
  });
  const { scrollYProgress: orbitEnterProgress } = useScroll({
    target: orbitSectionRef,
    offset: ["start end", "start start"],
  });
  const { scrollYProgress: orbitProgress } = useScroll({
    target: orbitSectionRef,
    offset: ["start start", "end end"],
  });
  const { scrollYProgress: orbitExitProgress } = useScroll({
    target: orbitSectionRef,
    offset: ["end end", "end start"],
  });
  const { scrollYProgress: busEnterProgress } = useScroll({
    target: busSectionRef,
    offset: ["start end", "start start"],
  });
  const { scrollYProgress: busProgress } = useScroll({
    target: busSectionRef,
    offset: ["start start", "end end"],
  });
  const { scrollYProgress: busExitProgress } = useScroll({
    target: busSectionRef,
    offset: ["end end", "end start"],
  });
  const [heroMediaPhase, setHeroMediaPhase] = useState<"video" | "still">("still");
  const [mountSecondarySections, setMountSecondarySections] = useState(false);

  useEffect(() => {
    if (!shouldPlayHomeIntro()) {
      setMountSecondarySections(true);
      return;
    }
    const t = setTimeout(() => setMountSecondarySections(true), 1200);
    return () => clearTimeout(t);
  }, []);

  useEffect(() => {
    let prev = 0;
    let prevDir = 1;
    let isSectionVisible = true;
    let lastMediaPhase: "video" | "still" = "still";

    let io: IntersectionObserver | null = null;
    if (typeof IntersectionObserver !== "undefined" && heroDropRef.current) {
      io = new IntersectionObserver(
        (entries) => {
          const entry = entries[0];
          if (!entry) return;
          isSectionVisible = entry.isIntersecting;
          if (!isSectionVisible) {
            smokeDownRef.current?.pause();
            smokeUpRef.current?.pause();
          }
        },
        { threshold: 0 }
      );
      io.observe(heroDropRef.current);
    }

    let smokePauseTimer: ReturnType<typeof setTimeout> | null = null;

    const pauseSmokeVideos = () => {
      smokeDownRef.current?.pause();
      smokeUpRef.current?.pause();
    };

    const unsubscribe = scrollYProgress.on("change", (value) => {
      // Pre-warm/play the suit video once scrolling starts into the cloud transition
      const nextPhase = value < 0.14 ? "still" : "video";
      if (nextPhase !== lastMediaPhase) {
        lastMediaPhase = nextPhase;
        setHeroMediaPhase(nextPhase);
      }

      if (!isSectionVisible || value < 0.08 || value > 0.62) {
        pauseSmokeVideos();
        prev = value;
        return;
      }

      if (smokePauseTimer) clearTimeout(smokePauseTimer);
      smokePauseTimer = setTimeout(pauseSmokeVideos, 650);

      const dir = value >= prev ? 1 : -1;
      if (dir !== prevDir) {
        if (dir === 1) {
          smokeDownRef.current?.play().catch(() => {});
          if (smokeUpRef.current) {
            smokeUpRef.current.currentTime = 0;
            smokeUpRef.current.pause();
          }
        } else {
          smokeUpRef.current?.play().catch(() => {});
          if (smokeDownRef.current) {
            smokeDownRef.current.currentTime = 0;
            smokeDownRef.current.pause();
          }
        }
      }
      prevDir = dir;
      prev = value;
    });
    return () => {
      if (smokePauseTimer) clearTimeout(smokePauseTimer);
      unsubscribe();
      io?.disconnect();
    };
  }, [scrollYProgress]);

  return (
    <div className="relative">
      <HeroMayonAtmosphere
        preCreationProgress={preCreationProgress}
        orbitEnterProgress={orbitEnterProgress}
        orbitProgress={orbitProgress}
        orbitExitProgress={orbitExitProgress}
        busEnterProgress={busEnterProgress}
        busProgress={busProgress}
        busExitProgress={busExitProgress}
      />
      <div ref={preCreationRef} className="relative">
        <div ref={heroDropRef} className="relative ">
          <HeroSection
            heroMediaPhase={heroMediaPhase}
            heroDropProgress={scrollYProgress}
            preCreationProgress={preCreationProgress}
            orbitEnterProgress={orbitEnterProgress}
            orbitProgress={orbitProgress}
            preCreationRef={preCreationRef}
          />
          <div
            className="pointer-events-none absolute left-0 right-0 z-[80] -translate-y-[52%]"
            style={{
              maskImage:
                "linear-gradient(to bottom, transparent 0%, black 10%, black 90%, transparent 100%)",
              WebkitMaskImage:
                "linear-gradient(to bottom, transparent 0%, black 10%, black 90%, transparent 100%)",
            }}
          >
            <img
              src="/Sky/Transi.webp"
              alt="skytrans"
              loading="eager"
              decoding="async"
              className={`w-full h-[52vh] min-h-[280px] sm:h-[58vh] md:h-auto object-cover origin-center scale-x-125 sm:scale-x-110 md:scale-x-100 transition-[filter,opacity] duration-500 opacity-100 ${
                isDark
                  ? "brightness-[0.95] contrast-[1.02]"
                  : "contrast-[0.58] brightness-[1.92] saturate-[0.42]"
              }`}
            />
          </div>
          <video //the scroll up effect 
            ref={smokeDownRef}
            className={`${smokeBaseClass} rotate-180 translate-y-[1px] sm:translate-y-[3px] md:translate-y-[5px] lg:translate-y-[6px]`}
            loop
            muted
            playsInline
            preload="none"
            style={{ mixBlendMode: "screen", WebkitMaskImage: "radial-gradient(ellipse 68% 42% at 50% 50%, black 28%, rgba(0,0,0,0.5) 58%, transparent 88%)", maskImage: "radial-gradient(ellipse 68% 42% at 50% 50%, black 28%, rgba(0,0,0,0.5) 58%, transparent 88%)" }}
          >
            <source src="/Sky/smoekfx.mp4" type="video/mp4" />
          </video>
          <video //the scroll down effect
            ref={smokeUpRef}
            className={`${smokeBaseClass} -translate-y-[84%]`}
            loop
            muted
            playsInline
            preload="none"
            style={{ mixBlendMode: "screen", WebkitMaskImage: "radial-gradient(ellipse 68% 42% at 50% 50%, black 28%, rgba(0,0,0,0.5) 58%, transparent 88%)", maskImage: "radial-gradient(ellipse 68% 42% at 50% 50%, black 28%, rgba(0,0,0,0.5) 58%, transparent 88%)" }}
          >
            <source src="/Sky/smoekfx.mp4" type="video/mp4" />
          </video>
          <div className="relative min-h-screen w-full">
            {mountSecondarySections && <Drop />}
          </div>
        </div>
        <div className="relative z-[28] min-h-[60vh]">
          {mountSecondarySections && <Universe />}
        </div>
      </div>

      {/* 3D Mt. Mayon 170° Orbit -> Sunset Color Shift -> Continuous Window Bus Ride */}
      <MayonOrbitOceanSection
        sectionRef={orbitSectionRef}
        orbitProgress={orbitProgress}
        enterProgress={orbitEnterProgress}
      />
      <MayonBusRideSection
        sectionRef={busSectionRef}
        enterProgress={busEnterProgress}
        progress={busProgress}
        exitProgress={busExitProgress}
      />
    </div>
  );
};

export default HeroDrop;
