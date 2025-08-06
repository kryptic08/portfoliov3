"use client";

import React, { useLayoutEffect, useRef, useState } from "react";
import { motion } from "framer-motion";

export type BlobTextRevealProps = {
  text: string | React.ReactNode;
  className?: string;
  skeletonColor?: string;
  paddingX?: number;
  paddingY?: number;
  fontSize?: string;
  revealSpeed?: number;
  cascadeDelay?: number;
  theme?: "light" | "dark";
};

export default function BlobTextReveal({
  text,
  className,
  skeletonColor = "#E5E7EB", // Default for dark mode (gray-200)
  paddingX = 12,
  paddingY = 8,
  fontSize = "1rem",
  revealSpeed = 1,
  cascadeDelay = 0.1,
  theme = "light",
}: BlobTextRevealProps) {
  const wrapperRef = useRef<HTMLDivElement>(null);
  const textRefs = useRef<(HTMLSpanElement | null)[]>([]);
  const [mounted, setMounted] = useState(false);
  const [inView, setInView] = useState(false);

  // Split text into words if it's a string
  const words = typeof text === "string" ? text.split(/\s+/) : [text];

  // Initialize with estimated dimensions for SSR
  const [dims, setDims] = useState<{ w: number; h: number }[]>(() =>
    words.map((word) => {
      const wordLength = typeof word === "string" ? word.length : 10;
      return {
        w: Math.max(40, wordLength * 8),
        h: 24,
      };
    })
  );

  const duration = Math.max(0.3, 1 / revealSpeed);

  // Set mounted state and setup intersection observer
  useLayoutEffect(() => {
    setMounted(true);

    if (typeof window === "undefined" || !wrapperRef.current) {
      return;
    }

    // Intersection observer for in-view detection
    const observer = new IntersectionObserver(
      ([entry]) => {
        setInView(entry.isIntersecting);
      },
      { threshold: 0.1 }
    );

    observer.observe(wrapperRef.current);

    // ResizeObserver for dimensions
    const resizeObserver = new ResizeObserver(() => {
      const newDims = textRefs.current.map((el) => {
        if (!el) return { w: 0, h: 0 };
        const rect = el.getBoundingClientRect();
        return { w: Math.ceil(rect.width), h: Math.ceil(rect.height) };
      });
      setDims(newDims);
    });

    textRefs.current.forEach((el) => el && resizeObserver.observe(el));

    return () => {
      observer.disconnect();
      resizeObserver.disconnect();
    };
  }, []);

  // Animation variants
  const textVariants = {
    hidden: { opacity: 0, y: -12 },
    visible: (i: number) => ({
      opacity: 1,
      y: 0,
      transition: { duration, ease: "easeOut", delay: i * cascadeDelay },
    }),
  };

  const skeletonVariants = {
    visible: (i: number) => ({
      opacity: 0.5,
      y: 0,
      transition: { duration, ease: "easeOut", delay: i * cascadeDelay },
    }),
    hidden: (i: number) => ({
      opacity: 0,
      y: 12,
      transition: { duration, ease: "easeIn", delay: i * cascadeDelay },
    }),
  };

  // Determine skeleton fill color based on theme
  const skeletonFill = theme === "light" ? "#1F2A44" : skeletonColor;

  return (
    <motion.div
      ref={wrapperRef}
      className={[
        "inline-flex flex-wrap gap-2 will-change-transform",
        className,
      ]
        .filter(Boolean)
        .join(" ")}
    >
      {words.map((word, index) => {
        const targetW = Math.max(1, (dims[index]?.w || 0) + paddingX * 2);
        const targetH = Math.max(1, (dims[index]?.h || 0) + paddingY * 2);
        const gradId = `skeleton-grad-${index}`;

        return (
          <div
            key={index}
            className="relative"
            style={{ width: targetW, height: targetH }}
          >
            {/* Skeleton layer: pill-shaped with theme-based color and glow */}
            <motion.svg
              className="absolute inset-0"
              width={targetW}
              height={targetH}
              viewBox={`0 0 ${targetW} ${targetH}`}
              aria-hidden="true"
              variants={skeletonVariants}
              initial="visible"
              animate={mounted && inView ? "hidden" : "visible"}
              custom={index}
            >
              <defs>
                <filter
                  id={`${gradId}-glow`}
                  x="-20%"
                  y="-20%"
                  width="140%"
                  height="140%"
                >
                  <feGaussianBlur
                    in="SourceGraphic"
                    stdDeviation="2"
                    result="blur"
                  />
                  <feMerge>
                    <feMergeNode in="blur" />
                    <feMergeNode in="SourceGraphic" />
                  </feMerge>
                </filter>
              </defs>

              {/* Pill-shaped rectangle */}
              <rect
                x="0"
                y="0"
                width={targetW}
                height={targetH}
                rx={targetH / 2}
                ry={targetH / 2}
                fill={skeletonFill}
                filter={`url(#${gradId}-glow)`}
                opacity={0.5}
              />
            </motion.svg>

            {/* Text content */}
            <motion.div
              className="absolute inset-0 flex items-center justify-center"
              variants={textVariants}
              initial="hidden"
              animate={mounted && inView ? "visible" : "hidden"}
              custom={index}
            >
              <span
                ref={(el) => (textRefs.current[index] = el)}
                style={{
                  padding: `${paddingY}px ${paddingX}px`,
                  fontSize,
                }}
                className="text-balance inline-block"
              >
                {word}
              </span>
            </motion.div>
          </div>
        );
      })}
    </motion.div>
  );
}
