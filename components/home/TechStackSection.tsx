"use client";

import { motion, useScroll, useTransform } from "framer-motion";
import React, { useRef } from "react";
import { cn } from "@/lib/utils";
import TechMarquee from "@/components/TechMarquee";
import BlobTextReveal from "@/components/BlobTextReveal";
import ScrollReveal from "@/components/ScrollReveal";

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
} from "react-icons/si";
import { VscVscode } from "react-icons/vsc";
import { FaJava } from "react-icons/fa";

type CharacterProps = {
  char: React.ReactNode;
  index: number;
  centerIndex: number;
  scrollYProgress: any;
};

const CharacterV1 = ({
  char,
  index,
  centerIndex,
  scrollYProgress,
}: CharacterProps) => {
  const isString = typeof char === "string";
  const isSpace = isString && char === " ";

  const distanceFromCenter = index - centerIndex;

  const x = useTransform(
    scrollYProgress,
    [0, 0.5],
    [distanceFromCenter * 50, 0],
  );
  const rotateX = useTransform(
    scrollYProgress,
    [0, 0.5],
    [distanceFromCenter * 50, 0],
  );

  return (
    <motion.span
      className={cn(
        "inline-block text-[#3ecf8e] drop-shadow-sm",
        isSpace && "w-3 sm:w-4",
      )}
      style={{
        x,
        rotateX,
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
}: CharacterProps) => {
  const isSpace = typeof char === "string" && char === " ";
  const distanceFromCenter = index - centerIndex;

  const x = useTransform(
    scrollYProgress,
    [0, 0.5],
    [distanceFromCenter * 50, 0],
  );
  const scale = useTransform(scrollYProgress, [0, 0.5], [0.75, 1]);

  const y = useTransform(
    scrollYProgress,
    [0, 0.5],
    [Math.abs(distanceFromCenter) * 50, 0],
  );

  return (
    <motion.div
      className={cn(
        "inline-flex items-center justify-center text-5xl sm:text-7xl md:text-8xl",
        isSpace && "w-4",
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
}: CharacterProps) => {
  const isSpace = typeof char === "string" && char === " ";
  const distanceFromCenter = index - centerIndex;

  const x = useTransform(
    scrollYProgress,
    [0, 0.5],
    [distanceFromCenter * 90, 0],
  );
  const rotate = useTransform(
    scrollYProgress,
    [0, 0.5],
    [distanceFromCenter * 50, 0],
  );

  const y = useTransform(
    scrollYProgress,
    [0, 0.5],
    [-Math.abs(distanceFromCenter) * 20, 0],
  );
  const scale = useTransform(scrollYProgress, [0, 0.5], [0.75, 1]);

  return (
    <motion.div
      className={cn(
        "inline-flex items-center justify-center text-5xl sm:text-7xl md:text-8xl",
        isSpace && "w-4",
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

  const { scrollYProgress } = useScroll({ target: targetRef });
  const { scrollYProgress: scrollYProgress2 } = useScroll({
    target: targetRef2,
  });
  const { scrollYProgress: scrollYProgress3 } = useScroll({
    target: targetRef3,
  });

  const text = "CS In AI era Starter kit";
  const characters = text.split("");
  const centerIndex = Math.floor(characters.length / 2);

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
    <section className="relative z-50 w-full overflow-hidden">
      <div className="absolute top-22 left-1/2 z-10 grid -translate-x-1/2 content-start justify-items-center gap-6 text-center text-gray-900 dark:text-white">
        <span className="relative max-w-[12ch] text-xs pt-10 uppercase leading-tight opacity-40 after:absolute after:left-1/2 after:top-full after:h-16 after:w-px after:bg-gradient-to-b after:from-transparent after:to-current after:content-['']">
          Scroll to see more
        </span>
      </div>

      <div
        ref={targetRef}
        className="relative box-border flex h-[210vh] items-center justify-center gap-[2vw] overflow-hidden p-[2vw]"
      >
        <div
          id="tech"
          className="font-instrument-sans w-full max-w-5xl text-center text-5xl sm:text-7xl md:text-8xl font-bold uppercase tracking-tighter text-gray-900 dark:text-white flex flex-wrap justify-center leading-none"
          style={{
            perspective: "500px",
          }}
        >
          {characters.map((char, index) => (
            <CharacterV1
              key={index}
              char={char}
              index={index}
              centerIndex={centerIndex}
              scrollYProgress={scrollYProgress}
            />
          ))}
        </div>
      </div>

      <div
        ref={targetRef2}
        className="relative -mt-[100vh] pointer-events-none box-border flex h-[210vh] flex-col items-center justify-center gap-[2vw] overflow-hidden p-[2vw]"
      >
        <p className="font-instrument-sans flex items-center justify-center gap-3 text-xl sm:text-2xl font-medium tracking-tight text-gray-900 dark:text-gray-300">
          <Bracket className="h-8 sm:h-12 fill-current" />
          <span className="font-medium text-center pointer-events-auto">
            This Portfolio Is Using This Tech Stack
          </span>
          <Bracket className="h-8 sm:h-12 scale-x-[-1] fill-current" />
        </p>
        <div className="flex w-full max-w-4xl flex-wrap justify-center gap-[2vw] sm:gap-[3vw] text-center pointer-events-auto">
          {stackIcons.map((char, index) => (
            <CharacterV2
              key={index}
              char={char}
              index={index}
              centerIndex={iconCenterIndex}
              scrollYProgress={scrollYProgress2}
            />
          ))}
        </div>
      </div>

      <div
        ref={targetRef3}
        className="relative -mt-[95vh] pointer-events-none box-border flex h-[210vh] flex-col items-center justify-center gap-[2vw] overflow-hidden p-[2vw]"
      >
        <p className="font-instrument-sans flex items-center justify-center gap-3 text-xl sm:text-2xl font-medium tracking-tight text-gray-900 dark:text-gray-300">
          <Bracket className="h-8 sm:h-12 fill-current" />
          <span className="font-medium text-center pointer-events-auto">
            Overall Tech Stack
          </span>
          <Bracket className="h-8 sm:h-12 scale-x-[-1] fill-current" />
        </p>
        <div
          className="flex w-full max-w-4xl flex-wrap justify-center gap-[2vw] sm:gap-[3vw] text-center pointer-events-auto"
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
            />
          ))}
        </div>
      </div>

      {/* Cinematic Marquee at the bottom of the section */}
      <div className="relative z-10 -mt-20 pb-20 w-full overflow-hidden opacity-60">
        <TechMarquee />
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
