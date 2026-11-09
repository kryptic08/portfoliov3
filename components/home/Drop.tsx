"use client";

import React, { useState, useEffect } from "react";
import nextDynamic from "next/dynamic";
import { motion } from "framer-motion";
import { usePathname } from "next/navigation";
import TextReveal from "@/components/TextReveal";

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

export default function Drop() {
  const pathname = usePathname();

  return (
    <section id="drop" className="relative min-h-screen w-full overflow-hidden">
      <SkyBackground
        className="pointer-events-auto absolute rotate-180 inset-0 z-0 [mask-image:linear-gradient(to_top,black,transparent)]"
        distortion={true}
      />

      <div className="absolute inset-0 z-30">
        {/* <div className="absolute translate-y-[-70vh] z-50">
          <img src="/Sky/Transi.webp" alt="skytrans" />
        </div> */}
        <SkyForeground
          className="pointer-events-none absolute rotate-180 translate-y-[-10px] z-30"
          distortion={true}
        />
      </div>

      <div className="relative z-20 flex h-full w-full items-center justify-center px-3 sm:px-6">
        <motion.div
          className="pointer-events-none fixed top-[16vh] flex w-full justify-center px-3 sm:px-6 md:top-[18vh] lg:top-[20vh]"
          initial={{ opacity: 1 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.4, ease: "easeOut" }}
        ></motion.div>
      </div>

      <div className="absolute left-0 translate-y-[20vh] z-50 p-10">
        <TextReveal key={`Hello!-${pathname}`} delay={0.3} duration={1}>
          <h2 className="font-instrument-serif text-left text-[clamp(2.5rem,12vw,5rem)] text-white drop-shadow-lg">
            You are probably wondering.
          </h2>
        </TextReveal>
      </div>

      <div className="absolute bottom-[13vh] right-[5vw] z-10 p-10">
        <TextReveal
          key={`kirby-${pathname}`}
          threshold="top 100%"
          delay={0.6}
          duration={1}
        >
          <h2 className="font-inter-tight font-semibold uppercase text-[clamp(2.5rem,12vw,5rem)] text-white drop-shadow-lg">
            Why is he falling?
          </h2>
          <p className="font-instrument-sans text-sm font-semibold text-white drop-shadow-lg sm:text-base md:text-lg">
            Well I let you in a secret. I don't know neither. I woke up falling.
          </p>
        </TextReveal>
      </div>
    </section>
  );
}
