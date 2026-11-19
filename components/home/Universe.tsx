"use client";

import React, { useRef } from "react";
import dynamic from "next/dynamic";
import { motion, useScroll, useSpring, useTransform } from "framer-motion";
import { WavyBlock, WavyBlockItem } from "../ui/wavy-text-block";
import { SvgSemiCircleFrame } from "@/components/ui/EraMicro";

const ChatHeads = dynamic(() => import("../ui/chatheads"), {
  ssr: false,
  loading: () => null,
});

const titles = [
  "The Best",
  "Frontend",
  "Backend",
  "Designer",
  "Animator",
  "Editor",
  "You Could",
  "Say -- I hope 😬",
];

const Universe = () => {
  const sectionRef = useRef<HTMLDivElement>(null);

  const { scrollYProgress } = useScroll({
    target: sectionRef,
    offset: ["start end", "end start"],
  });
  const smoothScroll = useSpring(scrollYProgress, {
    stiffness: 180,
    damping: 32,
    mass: 0.4,
  });

  // Decoupled vertical differential between left kinetic role stack, arch hairline, and right dialog feed
  const arcY = useTransform(smoothScroll, [0, 0.5], ["28px", "-16px"], { clamp: true });
  const arcOpacity = useTransform(smoothScroll, [0.05, 0.28], [0, 1], { clamp: true });
  const rolesY = useTransform(smoothScroll, [0, 1], ["4vh", "-5vh"], { clamp: true });
  const chatY = useTransform(smoothScroll, [0, 1], ["9vh", "-9vh"], { clamp: true });

  return (
    <div
      ref={sectionRef}
      className="relative inset-0 h-fit w-full overflow-hidden"
    >
      {/* Delicate 1px Semi-Circle Arch bridging Drop -> Universe */}
      <motion.div
        aria-hidden="true"
        style={{ y: arcY, opacity: arcOpacity }}
        className="relative z-20 mx-auto flex max-w-4xl flex-col items-center px-5 pt-10 sm:pt-14 text-[#001427] dark:text-[#F5F7FA] will-change-transform"
      >
        <SvgSemiCircleFrame variant="arch-top" className="opacity-70" />
      </motion.div>

      {/* Foreground Content */}
      <div className="relative z-10 flex flex-col md:flex-row justify-between items-center md:items-start gap-6 md:gap-4 w-full px-5 sm:px-8 md:pl-8 lg:pl-10 xl:pl-[12rem] lg:pr-[10vw] xl:pr-[12vw]">
        <motion.div
          style={{ y: rolesY }}
          className="w-full md:w-[46%] lg:w-[44%] will-change-transform"
        >
          <WavyBlock className="relative z-10 flex flex-col pt-[5vh] lg:pt-[8vh] pb-[4vh] lg:pb-[10vh] justify-start items-center md:items-start gap-3 sm:gap-4 lg:gap-5 w-full text-center md:text-left">
            {titles.map((title, index) => (
              <WavyBlockItem key={title} index={index}>
                <div className="group inline-flex items-baseline gap-3 sm:gap-4">
                  <span className="font-mono text-[9px] sm:text-[10px] tracking-[0.24em] text-[#001427]/60 dark:text-[#F5F7FA]/60">
                    0{index + 1}
                  </span>
                  <h2
                    className={`whitespace-nowrap leading-[0.9] tracking-[-0.04em] transition-colors duration-300 ${
                      index === 0 || index === titles.length - 1
                        ? "font-instrument-serif italic font-normal text-[clamp(1.75rem,min(7.5vw,8vh),4.1rem)] md:text-[clamp(1.7rem,min(4.6vw,7.6vh),4.1rem)] text-[#001427] dark:text-[#F5F7FA]"
                        : "font-inter-tight font-bold uppercase text-[clamp(1.45rem,min(6.4vw,6.8vh),3.25rem)] md:text-[clamp(1.45rem,min(4.1vw,6.8vh),3.25rem)] text-[#001427] dark:text-white"
                    }`}
                  >
                    {title}
                  </h2>
                </div>
              </WavyBlockItem>
            ))}
          </WavyBlock>
        </motion.div>

        <motion.div
          style={{ y: chatY }}
          className="relative pt-[2vh] lg:pt-[8vh] w-full md:w-[50%] lg:w-[45%] pb-10 md:pb-0 z-20 will-change-transform"
        >
          <ChatHeads />
        </motion.div>
      </div>

      {/* Transition runway easing out of Universe directly onto the overlapping 3D Mayon Orbit */}
      <div aria-hidden="true" className="pointer-events-none h-[16vh] md:h-[26vh] lg:h-[34vh] w-full" />
    </div>
  );
};

export default Universe;
