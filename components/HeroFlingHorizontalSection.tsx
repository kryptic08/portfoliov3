"use client";

import Link from "next/link";
import { motion, useScroll, useTransform } from "framer-motion";
import { ArrowUpRight } from "lucide-react";
import { useRef } from "react";
import { useTheme } from "@/context/ThemeProvider";

function FastStreaks() {
  const streaks = Array.from({ length: 22 }, (_, index) => ({
    id: index,
    top: `${4 + index * 4.2}%`,
    width: 180 + (index % 7) * 130,
    height: index % 5 === 0 ? 2 : 1,
    opacity: 0.16 + (index % 4) * 0.06,
    duration: 0.72 + (index % 5) * 0.14,
    delay: index * 0.07,
  }));

  return (
    <div className="pointer-events-none absolute inset-0 overflow-hidden">
      {streaks.map((streak) => (
        <motion.div
          key={streak.id}
          className="absolute rounded-full bg-gradient-to-r from-transparent via-white to-transparent"
          style={{
            top: streak.top,
            left: "-35%",
            width: `${streak.width}px`,
            height: `${streak.height}px`,
            opacity: streak.opacity,
            filter: streak.height > 1 ? "blur(1px)" : "blur(0.8px)",
            transform: "skewX(-32deg)",
          }}
          animate={{
            x: ["0vw", "175vw"],
            opacity: [0, streak.opacity, streak.opacity * 0.7, 0],
          }}
          transition={{
            duration: streak.duration,
            delay: streak.delay,
            repeat: Infinity,
            ease: "linear",
          }}
        />
      ))}
    </div>
  );
}

export default function HeroFlingHorizontalSection() {
  const sectionRef = useRef<HTMLDivElement>(null);
  const { theme } = useTheme();
  const isLight = theme === "light";

  const { scrollYProgress } = useScroll({
    target: sectionRef,
    offset: ["start start", "end end"],
  });

  const trackX = useTransform(
    scrollYProgress,
    [0, 0.18, 1],
    ["0%", "-50%", "-50%"],
  );

  const mainVideoX = useTransform(
    scrollYProgress,
    [0.16, 0.78],
    ["138%", "-70%"],
  );
  const mainVideoY = useTransform(
    scrollYProgress,
    [0.16, 0.44, 0.78],
    ["12vh", "0vh", "-9vh"],
  );
  const mainVideoRotate = useTransform(
    scrollYProgress,
    [0.16, 0.78],
    [16, -12],
  );
  const mainVideoScale = useTransform(
    scrollYProgress,
    [0.16, 0.44, 0.78],
    [0.66, 1.04, 0.82],
  );

  const cloneVideoX = useTransform(
    scrollYProgress,
    [0.12, 0.82],
    ["118%", "-22%"],
  );
  const cloneVideoY = useTransform(
    scrollYProgress,
    [0.12, 0.42, 0.82],
    ["-32vh", "-2vh", "22vh"],
  );
  const cloneVideoRotate = useTransform(
    scrollYProgress,
    [0.12, 0.82],
    [24, -16],
  );
  const cloneVideoScale = useTransform(
    scrollYProgress,
    [0.12, 0.82],
    [0.24, 0.68],
  );
  const cloneVideoOpacity = useTransform(
    scrollYProgress,
    [0.12, 0.22, 0.74, 0.82],
    [0, 0.4, 0.4, 0],
  );

  const glowX = useTransform(scrollYProgress, [0.16, 0.8], ["40%", "-38%"]);
  const glowOpacity = useTransform(
    scrollYProgress,
    [0, 0.12, 0.78, 1],
    [0.12, 0.92, 0.92, 0.16],
  );
  const copyShift = useTransform(scrollYProgress, [0.22, 0.34], [55, 0]);
  const copyOpacity = useTransform(
    scrollYProgress,
    [0.18, 0.28, 0.88],
    [0, 1, 1],
  );

  return (
    <section
      ref={sectionRef}
      className="relative isolate z-[70] h-[150vh] w-full"
      aria-label="Pinned horizontal fling chapter"
    >
      <div className="sticky top-0 h-[100svh] overflow-hidden">
        <div
          className={`absolute inset-0 ${
            isLight
              ? "bg-[linear-gradient(180deg,#d4ddeb_0%,#c6d3e5_44%,#b2c3da_100%)]"
              : "bg-[linear-gradient(180deg,#08111f_0%,#0b1627_42%,#132239_100%)]"
          }`}
        />
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_18%_24%,rgba(255,255,255,0.22),transparent_24%),radial-gradient(circle_at_72%_18%,rgba(125,211,252,0.18),transparent_22%),radial-gradient(circle_at_70%_72%,rgba(34,197,94,0.14),transparent_22%)]" />
        <FastStreaks />

        <motion.div
          className="pointer-events-none absolute inset-y-[14%] left-0 w-[42vw] rounded-full bg-white/18 blur-[82px]"
          style={{ x: glowX, opacity: glowOpacity }}
        />

        <motion.video
          className="pointer-events-none absolute top-[10%] z-[1] w-[44vw] max-w-[500px] object-contain mix-blend-screen"
          autoPlay
          loop
          muted
          playsInline
          preload="metadata"
          style={{
            x: cloneVideoX,
            y: cloneVideoY,
            rotate: cloneVideoRotate,
            scale: cloneVideoScale,
            opacity: cloneVideoOpacity,
            filter: "drop-shadow(0 22px 55px rgba(255,255,255,0.12))",
          }}
        >
          <source src="/lottie-scroll/Solo 3 seconds.webm" type="video/webm" />
          <source
            src="https://video.kirbycope.com/Public/Mefall.webm"
            type="video/webm"
          />
        </motion.video>

        <motion.div
          className="flex h-full w-[200vw] will-change-transform"
          style={{ x: trackX }}
        >
          <section className="relative flex h-[100svh] w-screen items-center overflow-hidden px-6 sm:px-10 lg:px-16">
            <div className="max-w-[38rem]">
              <h2 className="font-inter-tight text-[clamp(3rem,8vw,6.8rem)] font-semibold uppercase leading-[0.9] text-white drop-shadow-[0_12px_32px_rgba(0,0,0,0.24)]">
                The Drop
                <br />
                Refuses Gravity.
              </h2>
              <p className="mt-5 max-w-[34rem] font-instrument-sans text-base leading-7 text-white/80 sm:text-lg">
                The fall bends sideways and holds the screen for one fast cut
                before it drops into the next section.
              </p>
            </div>
          </section>

          <section className="relative flex h-[100svh] w-screen items-center overflow-hidden">
            <div className="absolute inset-0 bg-[radial-gradient(circle_at_34%_50%,rgba(255,255,255,0.15),transparent_26%)]" />

            <motion.div
              className="absolute right-[7vw] top-[15vh] z-[5] max-w-[23rem] text-right"
              style={{ x: copyShift, opacity: copyOpacity }}
            >
              <h2 className="font-inter-tight text-[clamp(2.6rem,6vw,5.2rem)] font-semibold uppercase leading-[0.92] text-white drop-shadow-[0_12px_32px_rgba(0,0,0,0.24)]">
                A hard cut
                <br />
                through the sky.
              </h2>
              <p className="mt-4 ml-auto max-w-[22rem] font-instrument-sans text-sm leading-7 text-white/80 sm:text-base">
                Same fall, new direction. Keep moving and it drops straight into
                the about section.
              </p>
              <Link
                href="#about"
                className="mt-6 inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/10 px-5 py-3 font-inter-tight text-sm uppercase tracking-[0.18em] text-white backdrop-blur-md transition-colors hover:bg-white/14"
              >
                Into About
                <ArrowUpRight className="h-4 w-4" />
              </Link>
            </motion.div>

            <motion.div
              className="absolute inset-y-0 left-0 right-0 z-[3] flex items-center justify-center"
              style={{
                x: mainVideoX,
                y: mainVideoY,
                rotate: mainVideoRotate,
                scale: mainVideoScale,
              }}
            >
              <div className="relative flex w-full justify-center">
                <div className="absolute inset-y-[18%] left-[12%] w-[30%] rounded-full bg-white/18 blur-[76px]" />
                <video
                  className="w-[76vw] max-w-[940px] object-contain drop-shadow-[0_36px_90px_rgba(0,0,0,0.34)]"
                  autoPlay
                  loop
                  muted
                  playsInline
                  preload="metadata"
                >
                  <source
                    src="/lottie-scroll/Solo 3 seconds.webm"
                    type="video/webm"
                  />
                  <source
                    src="https://video.kirbycope.com/Public/Mefall.webm"
                    type="video/webm"
                  />
                </video>
              </div>
            </motion.div>
          </section>
        </motion.div>
      </div>
    </section>
  );
}
