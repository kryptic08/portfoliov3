"use client";

import React, { useRef, useEffect, useState } from "react";
import Image from "next/image";
import nextDynamic from "next/dynamic";
import { motion, useScroll, useTransform } from "framer-motion";
import { usePathname } from "next/navigation";
import WeatherCompact from "@/components/ui/WeatherCompact";
import ScrollReveal from "@/components/ScrollReveal";
import TextReveal from "@/components/TextReveal";
import { ArrowDownIcon } from "lucide-react";
import { shouldPlayHomeIntro } from "@/lib/intro";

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

const SkyBackground = nextDynamic(
  () =>
    import("@/components/SkyDistortion/SkyDistortion").then((mod) => ({
      default: mod.SkyBackground,
    })),
  {
    ssr: false,
    loading: () => (
      <div className="absolute inset-0 bg-gradient-to-b from-blue-200 to-blue-100" />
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
}: {
  heroMediaPhase: "video" | "still";
}) {
  const { scrollYProgress } = useScroll();
  const mainVideoRef = useRef<HTMLVideoElement>(null);

  const y = useTransform(
    scrollYProgress,
    [0, 0.2, 0.5, 0.8, 1],
    ["0vh", "15vh", "45vh", "85vh", "150vh"],
  );
  const zIndex = useTransform(
    scrollYProgress,
    [0, 0.25, 0.3, 1],
    [45, 45, 15, 15],
  );
  const scale = useTransform(scrollYProgress, [0, 1], [1, 0.85]);
  const opacity = useTransform(scrollYProgress, [0, 0.8, 1], [1, 1, 0.3]);

  useEffect(() => {
    if (heroMediaPhase === "video") {
      mainVideoRef.current?.play().catch(() => {});
    } else {
      mainVideoRef.current?.pause();
    }
  }, [heroMediaPhase]);

  const [hasSeenIntro] = useState(() => {
    return !shouldPlayHomeIntro();
  });

  return (
    <motion.div
      className="relative h-[45vh] w-[180vw] max-w-[1200px] overflow-hidden rounded-xl drop-shadow-2xl sm:h-[50vh] sm:w-[120vw] md:h-[58vh] md:w-[100vw] lg:h-[62vh] lg:w-[960px]"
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
        y,
        scale,
        opacity,
        zIndex,
        position: "relative",
        willChange: "transform, opacity, z-index",
      }}
    >
      <video
        ref={mainVideoRef}
        className="absolute inset-0 h-full w-full object-contain"
        autoPlay
        loop
        muted
        playsInline
        preload="auto"
        style={{ opacity: heroMediaPhase === "video" ? 1 : 0 }}
      >
        <source src="/lottie-scroll/Solo 3 seconds.webm" type="video/webm" />
        <source
          src="https://video.kirbycope.com/Public/Mefall.webm"
          type="video/webm"
        />
      </video>

      <motion.div
        className="absolute inset-0"
        style={{ opacity: heroMediaPhase === "still" ? 1 : 0 }}
        animate={
          heroMediaPhase === "still"
            ? { y: [0, -8, 0], rotate: [0, -1.5, 0.5, 0], scale: [1, 1.015, 1] }
            : {}
        }
        transition={{
          duration: 5.5,
          repeat: Infinity,
          ease: "easeInOut",
        }}
      >
        <Image
          src="/mefall.png"
          alt="Me fall"
          fill
          priority
          sizes="(max-width: 768px) 180vw, (max-width: 1024px) 120vw, 100vw"
          className="object-contain"
        />
      </motion.div>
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

type HeroMediaPhase = "video" | "still";

export default function HeroSection({
  heroMediaPhase = "still",
}: {
  heroMediaPhase?: HeroMediaPhase;
}) {
  const pathname = usePathname();
  const [mountBackgroundEffects, setMountBackgroundEffects] = useState(true);

  return (
    <section id="hero" className="relative min-h-screen w-full overflow-hidden">
      {mountBackgroundEffects ? (
        <SkyBackground
          className="pointer-events-auto absolute inset-0 z-0"
          distortion={true}
        />
      ) : (
        <div className="absolute inset-0 z-0 bg-gradient-to-b from-blue-200 to-blue-100" />
      )}

      {/* <div className="pointer-events-none fixed inset-0 z-10">
        <DotGrid
          dotSize={1}
          gap={15}
          baseColor="#b3b9c9/60"
          activeColor="#b3b9c9"
          proximity={150}
          shockRadius={250}
          shockStrength={5}
          resistance={750}
          returnDuration={1.5}
        />
      </div> */}

      <div className="relative z-20 flex h-full w-full items-center justify-center px-3 sm:px-6">
        <div
          className="pointer-events-auto absolute left-1/2 top-[30vh] z-50 -translate-x-1/2"
          aria-label="Scroll trigger"
        >
          {mountBackgroundEffects && <DraggableStar size={40} maxDragDistance={10} />}
        </div>

        <motion.div
          className="pointer-events-none fixed top-[16vh] flex w-full justify-center px-3 sm:px-6 md:top-[18vh] lg:top-[20vh]"
          initial={false}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.4, ease: "easeOut" }}
        >
          <ParallaxFallingVideo heroMediaPhase={heroMediaPhase} />
        </motion.div>
      </div>

      {mountBackgroundEffects ? (
        <SkyForeground
          className="pointer-events-none absolute inset-0 z-30"
          distortion={true}
        />
      ) : (
        <div className="pointer-events-none absolute inset-0 z-30" />
      )}

      <div className="pointer-events-none fixed right-20 top-1/2 z-10 -translate-y-1/2 ">
        {mountBackgroundEffects && (
          <ScrollReveal variant="scale" delay={0.2}>
            <CircularText
              className="font-inter-tight scale-120 "
              text="Scroll Down For More -"
              spinDuration={5}
            />
          </ScrollReveal>
        )}
      </div>

      <div className="absolute left-0 top-5 z-50 p-10">
        <TextReveal key={`portfolio-${pathname}`} delay={0.3} duration={1}>
          <h2 className="font-instrument-serif italic text-left text-[clamp(2.5rem,12vw,5rem)] text-white drop-shadow-lg">
            PORTFOLIO
          </h2>
          <p className="font-instrument-sans text-left text-sm font-semibold text-white drop-shadow-lg">
            <span className="italic">V3, Redesigned.</span>
            <br className="hidden" />
            <span className="ml-2 font-instrument-sans">
              CS {getAcademicStatus()}
              <span className="font-instrument-sans font-bold italic text-[#22C55E] drop-shadow-md">
                {" "}
                - Falling into the AI World
              </span>
            </span>
          </p>
        </TextReveal>
          <p className="font-instrument-sans text-left text-sm font-semibold text-white drop-shadow-lg sm:text-base md:text-lg">
            Trying to not get replaced by AI, just moving faster than it.
          </p>
        <TextReveal delay={0.5} duration={1}>
          <a
            href="/Kirby_O._Cope-Resume.pdf"
            download="Kirby_O._Cope-Resume.pdf"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex w-fit items-center font-instrument-serif italic text-left text-10 text-white drop-shadow-lg px-3 py-1 bg-green-800 hover:bg-green-600 rounded-full"
          >
            <span>Download CV here!</span>
            <ArrowDownIcon className="ml-2 h-5 w-5  hover:translate-y-2 transition-transform" />
          </a>
        </TextReveal>
      </div>

      <div className="absolute bottom-[13vh] right-[5vw] z-50 p-10">
        <TextReveal
          key={`kirby-${pathname}`}
          threshold="top 100%"
          delay={0.6}
          duration={1}
        >
          <h1 className="font-instrument-serif italic text-[clamp(2.5rem,12vw,5rem)] text-white drop-shadow-lg">
            KIRBY COPE
          </h1>
          <p className="font-instrument-sans text-sm font-semibold text-white drop-shadow-lg sm:text-base md:text-lg">
            Trying to not get replaced by AI, just moving faster than it.
          </p>
        </TextReveal>

        <div className="mt-4">
          <WeatherCompact city="Bicol" />
        </div>
      </div>
    </section>
  );
}
