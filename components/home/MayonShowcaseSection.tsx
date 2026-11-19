"use client";

import React, { useRef } from "react";
import nextDynamic from "next/dynamic";
import { motion, useInView } from "framer-motion";

const MayonCanvas = nextDynamic(() => import("./MayonCanvas"), {
  ssr: false,
  loading: () => (
    <div className="flex h-full w-full items-center justify-center">
      <div className="h-32 w-32 rounded-full bg-orange-500/10 blur-3xl animate-pulse" />
    </div>
  ),
});

export default function MayonShowcaseSection() {
  const sectionRef = useRef<HTMLElement>(null);
  const shouldRenderCanvas = useInView(sectionRef, {
    once: true,
    margin: "450px 0px 450px 0px",
  });
  const isActive = useInView(sectionRef, {
    margin: "150px 0px 150px 0px",
  });

  return (
    <section
      ref={sectionRef}
      id="mayon"
      className="relative z-20 w-full overflow-hidden bg-[#030712] pt-14 pb-24 lg:pt-20 lg:pb-32"
    >
      {/* Subtle twilight glow behind the volcano cone */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            "radial-gradient(ellipse 68% 54% at 50% 58%, rgba(234, 118, 52, 0.14) 0%, rgba(56, 102, 180, 0.12) 42%, transparent 74%)",
        }}
      />

      <div className="relative z-10 mx-auto max-w-6xl px-6 sm:px-10">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.35 }}
          transition={{ duration: 0.7, ease: [0.16, 1, 0.3, 1] }}
          className="flex flex-col items-center text-center"
        >
          <p className="font-instrument-sans text-xs sm:text-sm uppercase tracking-[0.22em] text-slate-400">
            Albay, Bicol · 13.2572° N, 123.6856° E
          </p>
          <h2 className="mt-3 font-inter-tight text-[clamp(2.4rem,6vw,4.75rem)] font-bold tracking-[-0.03em] leading-[0.95] text-[#F7F7EE]">
            Mount{" "}
            <span className="font-instrument-serif italic font-normal text-orange-300/95">
              Mayon
            </span>
          </h2>
          <p className="mt-3 max-w-xl font-instrument-sans text-sm sm:text-base text-slate-300/80">
            The silhouette back home in Bicol — drag to orbit the 3D terrain
            before diving into the stack.
          </p>
        </motion.div>

        <div className="relative mx-auto mt-6 h-[340px] w-full sm:h-[420px] lg:h-[470px]">
          {shouldRenderCanvas && <MayonCanvas active={isActive} />}
        </div>
      </div>

      {/* Smooth bottom blend from cosmic obsidian into TechStack's light/dark backdrop */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 bottom-0 h-28 bg-gradient-to-b from-transparent to-gray-100/90 dark:to-gray-950"
      />
    </section>
  );
}
