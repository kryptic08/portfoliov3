"use client";

import React, { useRef } from "react";
import { motion, useScroll, useSpring, useTransform } from "framer-motion";
import TextScroll from "@/components/TextScroll";
import { useTheme } from "@/context/ThemeProvider";

export default function QuoteSection() {
  const { theme } = useTheme();
  const isDark = theme === "dark";
  const quoteRef = useRef<HTMLElement | null>(null);

  const { scrollYProgress } = useScroll({
    target: quoteRef,
    offset: ["start end", "end start"],
  });
  const smoothQuote = useSpring(scrollYProgress, {
    stiffness: 180,
    damping: 32,
    mass: 0.4,
  });

  // Decoupled horizontal counter-drift + gentle final rise toward the GrassFooter arch bridge
  const line1X = useTransform(smoothQuote, [0.05, 0.75], ["-3.5vw", "3.5vw"], {
    clamp: true,
  });
  const line3Scale = useTransform(smoothQuote, [0.25, 0.75], [0.95, 1.04], {
    clamp: true,
  });

  return (
    <section ref={quoteRef} className="relative overflow-hidden pb-16 sm:pb-20 md:pb-24">
      <div
        aria-hidden="true"
        className="relative z-20 mx-auto mb-8 flex max-w-6xl flex-col items-center px-4 pt-6 text-[#001427] dark:text-[#F5F7FA]"
      >
        <span className="h-8 w-px bg-[#001427]/25 dark:bg-white/25" />
      </div>

      <div className="relative mx-auto max-w-6xl px-4 py-4 sm:px-8 md:py-8 lg:px-10 xl:pl-36">
        <motion.div
          style={{ x: line1X }}
          className="relative z-20 will-change-transform text-[#001427] dark:text-[#F5F7FA]"
        >
          <TextScroll
            enableBlur={false}
            baseOpacity={0.18}
            baseRotation={-2.5}
            textClassName="text-center font-inter-tight font-bold uppercase tracking-[-0.04em] text-[clamp(1.75rem,min(8.2vw,13vh),7.6rem)] leading-[0.92]"
          >
            &ldquo;AI will replace you&rdquo;
          </TextScroll>
        </motion.div>

        <div className="relative z-20 mt-4 sm:mt-6">
          <TextScroll
            enableBlur={false}
            baseOpacity={0.18}
            baseRotation={1.5}
            textClassName="text-center font-instrument-sans font-medium tracking-[-0.03em] text-[clamp(1.4rem,min(5.2vw,9vh),4.5rem)] leading-[1.05] text-[#4A5E75] dark:text-[#8FA3B8]"
          >
            Why fall against your will,
          </TextScroll>
        </div>

        <motion.div
          style={{ scale: line3Scale }}
          className="relative z-20 mt-2 sm:mt-4 will-change-transform"
        >
          <TextScroll
            enableBlur={false}
            baseOpacity={0.18}
            baseRotation={2}
            textClassName="text-center font-instrument-serif italic text-[clamp(1.85rem,7.8vw,2.35rem)] sm:text-[clamp(2.55rem,min(9vw,14vh),8.4rem)] leading-[0.96] tracking-[-0.03em] text-[#001427] dark:text-[#F5F7FA]"
          >
            when you can rise above it?
          </TextScroll>
        </motion.div>
      </div>

      {/* Clean linear handoff into Footer monolith */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 bottom-0 z-10 h-52 sm:h-64 transition-colors duration-700 overflow-hidden"
        style={{
          background: isDark
            ? "linear-gradient(to bottom, rgba(0,20,39,0) 0%, #001020 100%)"
            : "linear-gradient(to bottom, rgba(244,247,250,0) 0%, #EAEFF5 100%)",
        }}
      />
    </section>
  );
}
