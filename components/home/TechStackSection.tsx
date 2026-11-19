"use client";

import { motion, useScroll, useSpring, useTransform } from "framer-motion";
import React, { useEffect, useRef, useState } from "react";
import { cn } from "@/lib/utils";
import TechMarquee from "@/components/TechMarquee";
import { SvgArrowLine } from "@/components/ui/EraMicro";

import {
  SiNextdotjs,
  SiTailwindcss,
  SiSupabase,
  SiMongodb,
  SiFramer,
  SiGreensock,
  SiFigma,
  SiGithub,
  SiJavascript,
  SiTypescript,
  SiCplusplus,
  SiPython,
  SiHtml5,
  SiReact,
  SiNodedotjs,
  SiAdobeaftereffects,
  SiAdobeillustrator,
  SiAdobephotoshop,
  SiAdobeindesign,
  SiAdobepremierepro,
  SiBlender,
  SiCloudflarepages,
  SiGooglegemini,
  VscVscode,
  FaJava,
} from "@/components/ui/tech-icons";

type CharacterProps = {
  char: React.ReactNode;
  index: number;
  centerIndex: number;
  scrollYProgress: any;
  spreadScale: number;
};

const CharacterV1 = ({
  char,
  index,
  centerIndex,
  scrollYProgress,
  spreadScale,
}: CharacterProps) => {
  const isString = typeof char === "string";
  const isSpace = isString && char === " ";

  const distanceFromCenter = index - centerIndex;
  const xScatterScale = spreadScale * (0.45 + 0.55 * spreadScale);

  const x = useTransform(
    scrollYProgress,
    [0.04, 0.42],
    [distanceFromCenter * 38 * xScatterScale, 0],
    { clamp: true },
  );
  const opacity = useTransform(scrollYProgress, [0.02, 0.35], [0.25, 1], {
    clamp: true,
  });

  return (
    <motion.span
      className={cn(
        "inline-block text-[#001427] dark:text-[#F5F7FA]",
        isSpace && "w-2 sm:w-4",
      )}
      style={{
        x,
        opacity,
      }}
    >
      {char}
    </motion.span>
  );
};

const CharacterV2 = ({
  char,
  index,
  centerIndex,
  scrollYProgress,
  spreadScale,
}: CharacterProps) => {
  const isSpace = typeof char === "string" && char === " ";
  const distanceFromCenter = index - centerIndex;
  const xScatterScale = spreadScale * (0.45 + 0.55 * spreadScale);

  const x = useTransform(
    scrollYProgress,
    [0.04, 0.42],
    [distanceFromCenter * 50 * xScatterScale, 0],
    { clamp: true },
  );
  const scale = useTransform(scrollYProgress, [0.04, 0.42], [0.75, 1], {
    clamp: true,
  });

  const y = useTransform(
    scrollYProgress,
    [0.04, 0.42],
    [Math.abs(distanceFromCenter) * 50 * spreadScale, 0],
    { clamp: true },
  );

  return (
    <motion.div
      className={cn(
        "inline-flex items-center justify-center text-4xl sm:text-6xl md:text-8xl",
        isSpace && "w-3 sm:w-4",
      )}
      style={{
        x,
        scale,
        y,
        transformOrigin: "center",
      }}
    >
      {char}
    </motion.div>
  );
};

const CharacterV3 = ({
  char,
  index,
  centerIndex,
  scrollYProgress,
  spreadScale,
}: CharacterProps) => {
  const isSpace = typeof char === "string" && char === " ";
  const distanceFromCenter = index - centerIndex;
  // Quadratic horizontal damping keeps outer wrapped icons inside narrow portrait viewports while converging sharply
  const xScatterScale = spreadScale * spreadScale;

  const x = useTransform(
    scrollYProgress,
    [0.04, 0.42],
    [distanceFromCenter * 90 * xScatterScale, 0],
    { clamp: true },
  );
  const rotate = useTransform(
    scrollYProgress,
    [0.04, 0.42],
    [distanceFromCenter * 50 * spreadScale, 0],
    { clamp: true },
  );

  const y = useTransform(
    scrollYProgress,
    [0.04, 0.42],
    [-Math.abs(distanceFromCenter) * 20 * spreadScale, 0],
    { clamp: true },
  );
  const scale = useTransform(scrollYProgress, [0.04, 0.42], [0.75, 1], {
    clamp: true,
  });

  return (
    <motion.div
      className={cn(
        "inline-flex items-center justify-center text-4xl sm:text-6xl md:text-8xl",
        isSpace && "w-3 sm:w-4",
      )}
      style={{
        x,
        rotate,
        y,
        scale,
        transformOrigin: "center",
      }}
    >
      {char}
    </motion.div>
  );
};

export default function TechStackSection() {
  const targetRef = useRef<HTMLDivElement | null>(null);
  const targetRef2 = useRef<HTMLDivElement | null>(null);
  const targetRef3 = useRef<HTMLDivElement | null>(null);
  const [spreadScale, setSpreadScale] = useState(1);

  useEffect(() => {
    if (typeof window === "undefined") return;
    const syncScale = () => {
      const w = window.innerWidth;
      setSpreadScale(Math.max(0.16, Math.min(1, (w - 90) / 1180)));
    };
    syncScale();
    window.addEventListener("resize", syncScale);
    return () => window.removeEventListener("resize", syncScale);
  }, []);

  const { scrollYProgress } = useScroll({
    target: targetRef,
    offset: ["start end", "end start"],
  });
  const smoothSpread1 = useSpring(scrollYProgress, {
    stiffness: 180,
    damping: 32,
    mass: 0.4,
  });
  const { scrollYProgress: scrollYProgress2 } = useScroll({
    target: targetRef2,
    offset: ["start end", "end start"],
  });
  const { scrollYProgress: scrollYProgress3 } = useScroll({
    target: targetRef3,
    offset: ["start end", "end start"],
  });

  // Decoupled horizontal drift & subtle scale across the monumental AI Era headline
  const headlineScale = useTransform(smoothSpread1, [0.1, 0.5, 0.9], [0.92, 1.05, 0.96], {
    clamp: true,
  });
  const headlineX = useTransform(smoothSpread1, [0, 0.5, 1], ["-3vw", "0vw", "3vw"], {
    clamp: true,
  });

  const text = "CS In AI era Starter kit";
  const words = text.split(" ");
  const totalChars = text.length;
  const centerIndex = Math.floor(totalChars / 2);

  const stackIcons = [
    <SiNextdotjs key="nextjs" className="text-black dark:text-white" />,
    <SiTailwindcss key="tailwind" className="text-[#06B6D4]" />,
    <SiSupabase key="supabase" className="text-[#3ECF8E]" />,
    <SiFramer key="framer" className="text-black dark:text-white" />,
    <SiGreensock key="gsap" className="text-[#88CE02]" />,
    <VscVscode key="vscode" className="text-[#007ACC]" />,
    <SiGithub key="github" className="text-black dark:text-white" />,
    <SiCloudflarepages key="cloudflarepages" className="text-orange-500" />,
    <SiReact key="react" className="text-blue-400" />,
    <SiGooglegemini key="googlegemini" className="text-blue-400" />,
    <SiAdobeaftereffects key="ae" className="text-purple-500" />,
    <SiAdobeillustrator key="ai" className="text-orange-600" />,
    <SiAdobephotoshop key="ps" className="text-blue-700" />,
  ];
  const iconCenterIndex = Math.floor(stackIcons.length / 2);

  const toolIcons = [
    <SiJavascript key="js" className="text-yellow-400" />,
    <SiTypescript key="ts" className="text-blue-500" />,
    <FaJava key="java" className="text-red-500" />,
    <SiCplusplus key="cpp" className="text-blue-600" />,
    <SiPython key="python" className="text-blue-300" />,
    <SiHtml5 key="html" className="text-orange-500" />,
    <SiNextdotjs key="nextjs-tool" className="text-black dark:text-white" />,
    <SiReact key="react" className="text-blue-400" />,
    <SiNodedotjs key="node" className="text-green-500" />,
    <SiAdobeaftereffects key="ae" className="text-purple-500" />,
    <SiAdobeillustrator key="ai" className="text-orange-600" />,
    <SiAdobephotoshop key="ps" className="text-blue-700" />,
    <SiAdobeindesign key="id" className="text-pink-600" />,
    <SiAdobepremierepro key="pr" className="text-purple-600" />,
    <SiBlender key="blender" className="text-orange-500" />,
    <SiFigma key="figma" className="text-[#F24E1E]" />,
  ];
  const toolIconCenterIndex = Math.floor(toolIcons.length / 2);

  return (
    <section className="relative w-full overflow-hidden">
      <div className="relative z-30 mx-auto flex max-w-5xl flex-col items-center gap-3 px-4 pt-12 sm:pt-16 [@media(max-height:520px)]:pt-20 text-center text-[#001427] dark:text-[#F5F7FA]">
        <span className="relative max-w-[12ch] font-mono text-[10px] uppercase tracking-[0.26em] leading-tight opacity-65">
          Scroll to see more
        </span>
        <SvgArrowLine direction="down" tipSize={11} className="h-12 opacity-45" />
      </div>

      <div
        ref={targetRef}
        className="relative box-border flex h-[clamp(380px,88vh,920px)] sm:h-[clamp(440px,106vh,1080px)] lg:h-[135vh] items-center justify-center gap-[2vw] overflow-hidden px-4 py-[2vw] sm:p-[2vw]"
      >
        <motion.div
          style={{ scale: headlineScale, x: headlineX }}
          className="relative z-30 w-full max-w-6xl text-[#001427] dark:text-[#F5F7FA] will-change-transform"
        >
          <div
            id="tech"
            className="font-instrument-sans w-full text-center text-[clamp(1.85rem,min(7.4vw,12vh),6.4rem)] [@media(max-height:520px)]:text-[clamp(1.6rem,10.5vh,2.7rem)] [@media(max-height:520px)]:px-16 font-bold uppercase tracking-tighter flex flex-wrap justify-center gap-x-[0.28em] leading-[0.94]"
          >
            {(() => {
              let cursor = 0;
              return words.map((word, wordIdx) => {
                const start = cursor;
                cursor += word.length + 1;
                return (
                  <span key={`${word}-${wordIdx}`} className="inline-flex whitespace-nowrap">
                    {word.split("").map((char, charIdx) => (
                      <CharacterV1
                        key={`${wordIdx}-${charIdx}`}
                        char={char}
                        index={start + charIdx}
                        centerIndex={centerIndex}
                        scrollYProgress={scrollYProgress}
                        spreadScale={spreadScale}
                      />
                    ))}
                  </span>
                );
              });
            })()}
          </div>
        </motion.div>
      </div>

      <div
        ref={targetRef2}
        className="relative z-30 -mt-[20vh] sm:-mt-[32vh] lg:-mt-[48vh] pointer-events-none box-border flex h-[clamp(380px,88vh,920px)] sm:h-[clamp(440px,106vh,1080px)] lg:h-[135vh] flex-col items-center justify-center gap-4 sm:gap-[2vw] overflow-hidden px-4 py-[2vw] sm:p-[2vw]"
      >
        <p className="font-instrument-sans flex items-center justify-center gap-2 sm:gap-3 px-2 text-base sm:text-xl md:text-2xl font-medium tracking-tight text-[#001427] dark:text-[#D5DEE8]">
          <Bracket className="h-6 sm:h-10 md:h-12 shrink-0 fill-current text-[#001427]/50 dark:text-white/50" />
          <span className="font-medium text-center pointer-events-auto">
            This Portfolio Is Using This Tech Stack
          </span>
          <Bracket className="h-6 sm:h-10 md:h-12 shrink-0 scale-x-[-1] fill-current text-[#001427]/50 dark:text-white/50" />
        </p>
        <div className="flex w-full max-w-4xl flex-wrap justify-center gap-4 sm:gap-[3vw] text-center pointer-events-auto">
          {stackIcons.map((char, index) => (
            <CharacterV2
              key={index}
              char={char}
              index={index}
              centerIndex={iconCenterIndex}
              scrollYProgress={scrollYProgress2}
              spreadScale={spreadScale}
            />
          ))}
        </div>
      </div>

      <div
        ref={targetRef3}
        className="relative z-30 -mt-[20vh] sm:-mt-[30vh] lg:-mt-[45vh] pointer-events-none box-border flex h-[clamp(380px,88vh,920px)] sm:h-[clamp(440px,106vh,1080px)] lg:h-[135vh] flex-col items-center justify-center gap-4 sm:gap-[2vw] overflow-hidden px-4 py-[2vw] sm:p-[2vw]"
      >
        <p className="font-instrument-sans flex items-center justify-center gap-2 sm:gap-3 px-2 text-base sm:text-xl md:text-2xl font-medium tracking-tight text-[#001427] dark:text-[#D5DEE8]">
          <Bracket className="h-6 sm:h-10 md:h-12 shrink-0 fill-current text-[#001427]/50 dark:text-white/50" />
          <span className="font-medium text-center pointer-events-auto">
            Overall Tech Stack
          </span>
          <Bracket className="h-6 sm:h-10 md:h-12 shrink-0 scale-x-[-1] fill-current text-[#001427]/50 dark:text-white/50" />
        </p>
        <div
          className="flex w-full max-w-4xl flex-wrap justify-center gap-4 sm:gap-[3vw] text-center pointer-events-auto"
          style={{
            perspective: "500px",
          }}
        >
          {toolIcons.map((char, index) => (
            <CharacterV3
              key={index}
              char={char}
              index={index}
              centerIndex={toolIconCenterIndex}
              scrollYProgress={scrollYProgress3}
              spreadScale={spreadScale}
            />
          ))}
        </div>
      </div>

    
      <div className="relative z-30 mt-2 lg:-mt-8 pb-12 lg:pb-16 w-full overflow-hidden">
        {/* <TechMarquee /> */}
      </div>
    </section>
  );
}

const Bracket = ({ className }: { className: string }) => {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 27 78"
      className={className}
    >
      <path d="M26.52 77.21h-5.75c-6.83 0-12.38-5.56-12.38-12.38V48.38C8.39 43.76 4.63 40 .01 40v-4c4.62 0 8.38-3.76 8.38-8.38V12.4C8.38 5.56 13.94 0 20.77 0h5.75v4h-5.75c-4.62 0-8.38 3.76-8.38 8.38V27.6c0 4.34-2.25 8.17-5.64 10.38 3.39 2.21 5.64 6.04 5.64 10.38v16.45c0 4.62 3.76 8.38 8.38 8.38h5.75v4.02Z"></path>
    </svg>
  );
};
