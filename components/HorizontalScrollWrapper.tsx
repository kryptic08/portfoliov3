"use client";

import React, { useRef } from "react";
import { motion, useScroll, useTransform } from "framer-motion";

interface HorizontalScrollWrapperProps {
  children: React.ReactNode;
  /** How many panels (sections) are inside */
  panelCount: number;
  /** Additional className for the outer spacer */
  className?: string;
}

/**
 * Converts vertical scroll into horizontal panning.
 * Wrap N panels inside this component. Each panel should be w-screen / min-w-screen.
 * The outer container creates a tall spacer (panelCount * 100vh) and a sticky viewport
 * that translates horizontally as you scroll down.
 */
export default function HorizontalScrollWrapper({
  children,
  panelCount,
  className = "",
}: HorizontalScrollWrapperProps) {
  const containerRef = useRef<HTMLDivElement>(null);

  const { scrollYProgress } = useScroll({
    target: containerRef,
    offset: ["start start", "end end"],
  });

  // Move from 0% to -(panelCount-1)*100% as scroll progresses
  const x = useTransform(
    scrollYProgress,
    [0, 1],
    ["0%", `${-(panelCount - 1) * 100}%`]
  );

  return (
    <section
      ref={containerRef}
      className={`relative ${className}`}
      style={{ height: `${panelCount * 100}vh` }}
    >
      <div className="sticky top-0 h-screen overflow-hidden">
        <motion.div
          className="flex h-full"
          style={{ x, willChange: "transform" }}
        >
          {children}
        </motion.div>
      </div>
    </section>
  );
}
