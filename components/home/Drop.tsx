"use client";

import React, { useRef } from "react";
import nextDynamic from "next/dynamic";
import { motion, useScroll, useSpring, useTransform } from "framer-motion";
import { usePathname } from "next/navigation";
import { SplitTextReveal } from "@/components/ui/SplitTextReveal";
import { useTheme } from "@/context/ThemeProvider";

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

export default function Drop() {
  const pathname = usePathname();
  const { theme } = useTheme();
  const isDark = theme === "dark";
  const dropRef = useRef<HTMLElement | null>(null);

  const { scrollYProgress } = useScroll({
    target: dropRef,
    offset: ["start end", "end start"],
  });
  const smoothDrop = useSpring(scrollYProgress, {
    stiffness: 180,
    damping: 32,
    mass: 0.4,
  });

  // Decoupled scroll-driven motion: foreground cloud canopy and each editorial block
  // travel on independent vertical/horizontal arcs so text floats apart from the sky.
  const skyParallaxY = useTransform(smoothDrop, [0, 1], ["-5vh", "6vh"], {
    clamp: true,
  });
  const upperBlockY = useTransform(smoothDrop, [0, 0.5, 1], ["8vh", "0vh", "-11vh"], {
    clamp: true,
  });
  const upperBlockX = useTransform(smoothDrop, [0, 0.5, 1], ["-2.5vw", "0vw", "2.5vw"], {
    clamp: true,
  });
  const upperBlockScale = useTransform(smoothDrop, [0.08, 0.45, 0.88], [0.95, 1, 1.035], {
    clamp: true,
  });

  const lowerBlockY = useTransform(smoothDrop, [0, 0.5, 1], ["12vh", "0vh", "-14vh"], {
    clamp: true,
  });
  const lowerBlockX = useTransform(smoothDrop, [0, 0.5, 1], ["3vw", "0vw", "-3vw"], {
    clamp: true,
  });
  const lowerBlockScale = useTransform(smoothDrop, [0.14, 0.5, 0.92], [0.94, 1, 1.045], {
    clamp: true,
  });

  return (
    <section
      ref={dropRef}
      id="drop"
      className="relative min-h-screen w-full overflow-visible"
    >
      {/* Keep foreground framing clouds bleeding smoothly across the Hero/Drop boundary while leaving a circular window over distant Mt. Mayon */}
      <motion.div
        style={{
          y: skyParallaxY,
          maskImage:
            "linear-gradient(to bottom, transparent 0%, transparent 14%, rgba(0,0,0,0.42) 34%, black 54%, black 78%, transparent 94%)",
          WebkitMaskImage:
            "linear-gradient(to bottom, transparent 0%, transparent 14%, rgba(0,0,0,0.42) 34%, black 54%, black 78%, transparent 94%)",
        }}
        className="pointer-events-none absolute -top-[18vh] inset-x-0 bottom-0 z-30 will-change-transform"
      >
        <div
          className="pointer-events-none absolute inset-0"
          style={{
            maskImage:
              "radial-gradient(ellipse 52% 54% at 56% 52%, transparent 0%, transparent 44%, rgba(0,0,0,0.36) 72%, black 92%)",
            WebkitMaskImage:
              "radial-gradient(ellipse 52% 54% at 56% 52%, transparent 0%, transparent 44%, rgba(0,0,0,0.36) 72%, black 92%)",
          }}
        >
          <SkyForeground
            className={`pointer-events-none absolute inset-0 h-full rotate-180 transition-[filter,opacity] duration-500 ${
              isDark
                ? "opacity-30 brightness-105"
                : "opacity-[0.36] contrast-[0.50] brightness-[2.14] saturate-[0.30]"
            }`}
            distortion={false}
          />
        </div>
      </motion.div>

      <div className="relative z-20 flex h-full w-full items-center justify-center px-3 sm:px-6">
        <motion.div
          className="pointer-events-none fixed top-[16vh] flex w-full justify-center px-3 sm:px-6 md:top-[18vh] lg:top-[20vh]"
          initial={{ opacity: 1 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.4, ease: "easeOut" }}
        />
      </div>

      {/* Upper Monumental Display Block */}
      <motion.div
        style={{ y: upperBlockY, x: upperBlockX, scale: upperBlockScale }}
        className="pointer-events-none absolute left-[4vw] top-[max(84px,14vh)] z-40 max-w-[78vw] sm:left-[2vw] sm:top-[max(92px,17vh)] sm:max-w-[66vw] sm:px-6 lg:top-[18vh] lg:p-10 text-slate-900 dark:text-[#F7F7EE] drop-shadow-[0_2px_20px_rgba(255,255,255,0.92)] dark:drop-shadow-[0_4px_22px_rgba(2,8,23,0.9)] will-change-transform origin-left transition-colors duration-300"
      >
        <SplitTextReveal
          key={`drop-top-${pathname}`}
          as="h2"
          mode="words"
          trigger="inView"
          delay={0.05}
          duration={0.95}
          stagger={0.045}
          italicSafe={true}
          className="font-instrument-serif text-left text-[clamp(2.05rem,min(7.8vw,13vh),6rem)] leading-[1.02] tracking-[-0.03em]"
          text="You are probably wondering."
        />
      </motion.div>

      {/* Lower Offset Asymmetric Counterweight Block */}
      <motion.div
        style={{ y: lowerBlockY, x: lowerBlockX, scale: lowerBlockScale }}
        className="pointer-events-none absolute right-[4vw] bottom-[max(96px,11.5vh)] z-40 max-w-[78vw] sm:right-[4vw] sm:bottom-[clamp(48px,13vh,130px)] sm:max-w-[60vw] lg:right-[5vw] lg:p-10 [@media(max-height:520px)]:bottom-6 [@media(max-height:520px)]:pr-16 will-change-transform origin-right"
      >
        <div className="flex flex-col items-end text-right text-slate-900 dark:text-[#F7F7EE] drop-shadow-[0_2px_22px_rgba(255,255,255,0.92)] dark:drop-shadow-[0_4px_24px_rgba(2,8,23,0.92)] transition-colors duration-300">
          <SplitTextReveal
            key={`drop-question-${pathname}`}
            as="h2"
            mode="words"
            trigger="inView"
            delay={0.12}
            duration={0.95}
            stagger={0.05}
            italicSafe={true}
            className="font-instrument-serif italic text-[clamp(1.95rem,min(8.2vw,13vh),6.2rem)] leading-[0.98] tracking-[-0.03em]"
            text="Why is he falling?"
          />
        </div>

        <SplitTextReveal
          key={`drop-answer-${pathname}`}
          as="p"
          mode="lines"
          trigger="inView"
          delay={0.22}
          duration={0.85}
          className="mt-2 sm:mt-3 max-w-[74vw] sm:max-w-md ml-auto text-right font-instrument-sans text-xs sm:text-sm md:text-base font-medium leading-relaxed text-slate-800 dark:text-white/95 drop-shadow-[0_1px_14px_rgba(255,255,255,0.85)] dark:drop-shadow-[0_3px_18px_rgba(2,8,23,0.92)] transition-colors duration-300"
          text="Well I'll let you in a secret. I don't know neither. I woke up falling."
        />
      </motion.div>
    </section>
  );
}
