"use client";
import React, { useEffect, useRef, useState } from "react";
import dynamic from "next/dynamic";
import { useScroll } from "framer-motion";
import HeroSection from "./HeroSection";
import { shouldPlayHomeIntro } from "@/lib/intro";
const Drop = dynamic(() => import("./Drop"), {
  ssr: false,
});

const Universe = dynamic(() => import("./Universe"), {
  ssr: false,
});

const smokeBaseClass =
  "pointer-events-none absolute left-0 w-full object-cover z-[51] scale-150 sm:scale-125 md:scale-100";

const HeroDrop = () => {
  const heroDropRef = useRef<HTMLDivElement>(null);
  const smokeDownRef = useRef<HTMLVideoElement>(null);
  const smokeUpRef = useRef<HTMLVideoElement>(null);
  const { scrollYProgress } = useScroll({
    target: heroDropRef,
    offset: ["start start", "end start"],
  });
  const [heroMediaPhase, setHeroMediaPhase] = useState<"video" | "still">("still");
  const [mountSecondarySections, setMountSecondarySections] = useState(() => {
    return !shouldPlayHomeIntro();
  });

  useEffect(() => {
    if (!mountSecondarySections) {
      const t = setTimeout(() => setMountSecondarySections(true), 1200);
      return () => clearTimeout(t);
    }
  }, [mountSecondarySections]);

  useEffect(() => {
    let prev = 0;
    let prevDir = 1;
    let isSectionVisible = true;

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

    const unsubscribe = scrollYProgress.on("change", (value) => {
      if (value < 0.28) {
        setHeroMediaPhase("still");
      } else {
        setHeroMediaPhase("video");
      }

      if (!isSectionVisible) {
        prev = value;
        return;
      }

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
      unsubscribe();
      io?.disconnect();
    };
  }, [scrollYProgress]);

  return (
    <>
      <div ref={heroDropRef} className="relative ">
        <HeroSection heroMediaPhase={heroMediaPhase} />
        <img
          src="/Sky/Transi.webp"
          alt="skytrans"
          loading="lazy"
          decoding="async"
          className="absolute left-0 w-full object-cover pointer-events-none z-50 scale-150 sm:scale-125 md:scale-100 translate-y-[-100px] sm:translate-y-[-250px] md:translate-y-[-400px] lg:translate-y-[-495px]"
        />
        <video //the scroll up effect 
          ref={smokeDownRef}
          className={`${smokeBaseClass} rotate-180 translate-y-[1px] sm:translate-y-[3px] md:translate-y-[5px] lg:translate-y-[6px]`}
          loop
          muted
          playsInline
          preload="none"
          style={{ mixBlendMode: "screen", WebkitMaskImage: "radial-gradient(ellipse 80% 50% at 50% 50%, black 40%, transparent 100%)", maskImage: "radial-gradient(ellipse 80% 50% at 50% 50%, black 40%, transparent 100%)" }}
        >
          <source src="/Sky/smoekfx.mp4" type="video/mp4" />
        </video>
        <video //the scroll down effect
          ref={smokeUpRef}
          className={`${smokeBaseClass} translate-y-[-138px] sm:translate-y-[-344px] md:translate-y-[-551px] lg:translate-y-[-682px]`}
          loop
          muted
          playsInline
          preload="none"
          style={{ mixBlendMode: "screen", WebkitMaskImage: "radial-gradient(ellipse 80% 50% at 50% 50%, black 40%, transparent 100%)", maskImage: "radial-gradient(ellipse 80% 50% at 50% 50%, black 40%, transparent 100%)" }}
        >
          <source src="/Sky/smoekfx.mp4" type="video/mp4" />
        </video>
        <div className="relative min-h-screen w-full">
          {mountSecondarySections && <Drop />}
        </div>
      </div>
      <div className="relative min-h-[60vh]">
        {mountSecondarySections && <Universe />}
      </div>
    </>
  );
};

export default HeroDrop;
