"use client";

import React, { useEffect, useRef, useState } from "react";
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
};

export default function BlobTextReveal({
  text,
  className,
  skeletonColor = "hsl(220 10% 20%)",
  paddingX = 12,
  paddingY = 8,
  fontSize = "1rem",
  revealSpeed = 1,
  cascadeDelay = 0.1,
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
  const shimmerDur = Math.max(0.8, 2 / Math.max(0.2, revealSpeed));

  // Set mounted state and setup intersection observer
  useEffect(() => {
    setMounted(true);

    if (typeof window === "undefined" || !wrapperRef.current) {
      return;
    }

    // Simple intersection observer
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
    hidden: { opacity: 0, y: 12, filter: "blur(4px)" },
    visible: (i: number) => ({
      opacity: 1,
      y: 0,
      filter: "blur(0px)",
      transition: { duration, ease: "easeOut", delay: i * cascadeDelay },
    }),
  };

  const skeletonVariants = {
    visible: (i: number) => ({
      opacity: 1,
      y: 0,
      transition: {
        duration: duration * 0.9,
        ease: "easeOut",
        delay: i * cascadeDelay,
      },
    }),
    hidden: (i: number) => ({
      opacity: 0,
      y: -8,
      transition: {
        duration: duration * 0.8,
        ease: "easeIn",
        delay: i * cascadeDelay,
      },
    }),
  };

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
            {/* Skeleton layer */}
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
                <linearGradient id={gradId} x1="0%" y1="0%" x2="100%" y2="0%">
                  <stop offset="0%" stopColor={skeletonColor} />
                  <stop offset="20%" stopColor={skeletonColor} />
                  <stop offset="40%" stopColor="rgba(255,255,255,0.14)" />
                  <stop offset="60%" stopColor={skeletonColor} />
                  <stop offset="100%" stopColor={skeletonColor} />
                </linearGradient>
                <clipPath id={`${gradId}-clip`}>
                  <rect
                    x="0"
                    y="0"
                    width={targetW}
                    height={targetH}
                    rx={Math.min(targetH / 2, Math.max(6, targetH * 0.45))}
                    ry={Math.min(targetH / 2, Math.max(6, targetH * 0.45))}
                  />
                </clipPath>
                <filter
                  id={`${gradId}-glow`}
                  x="-50%"
                  y="-50%"
                  width="200%"
                  height="200%"
                >
                  <feGaussianBlur
                    in="SourceGraphic"
                    stdDeviation="6"
                    result="blur"
                  />
                  <feMerge>
                    <feMergeNode in="blur" />
                    <feMergeNode in="SourceGraphic" />
                  </feMerge>
                </filter>
              </defs>

              {/* Base rounded pill */}
              <rect
                x="0"
                y="0"
                width={targetW}
                height={targetH}
                rx={Math.min(targetH / 2, Math.max(6, targetH * 0.45))}
                ry={Math.min(targetH / 2, Math.max(6, targetH * 0.45))}
                fill={skeletonColor}
                opacity="0.85"
              />

              {/* Soft blob overlays for organic feel */}
              <g
                clipPath={`url(#${gradId}-clip)`}
                filter={`url(#${gradId}-glow)`}
              >
                <ellipse
                  cx={targetW * 0.25}
                  cy={targetH * 0.5}
                  rx={Math.max(6, targetH * 0.4)}
                  ry={Math.max(5, targetH * 0.35)}
                  fill="rgba(255,255,255,0.06)"
                />
                <ellipse
                  cx={targetW * 0.55}
                  cy={targetH * 0.48}
                  rx={Math.max(5, targetH * 0.3)}
                  ry={Math.max(4, targetH * 0.28)}
                  fill="rgba(255,255,255,0.05)"
                />
                <ellipse
                  cx={targetW * 0.82}
                  cy={targetH * 0.52}
                  rx={Math.max(4, targetH * 0.22)}
                  ry={Math.max(3, targetH * 0.2)}
                  fill="rgba(255,255,255,0.05)"
                />
              </g>

              {/* Shimmer sweep */}
              <rect
                x={-targetW}
                y={0}
                width={targetW * 3}
                height={targetH}
                fill={`url(#${gradId})`}
                clipPath={`url(#${gradId}-clip)`}
                opacity="0.9"
              >
                <animate
                  attributeName="x"
                  from={-targetW}
                  to={targetW}
                  dur={`${shimmerDur}s`}
                  repeatCount="indefinite"
                />
              </rect>

              {/* Subtle border to make pill stand out on light/dark bg */}
              <rect
                x="0.5"
                y="0.5"
                width={Math.max(0, targetW - 1)}
                height={Math.max(0, targetH - 1)}
                rx={Math.min(targetH / 2, Math.max(6, targetH * 0.45))}
                ry={Math.min(targetH / 2, Math.max(6, targetH * 0.45))}
                fill="none"
                stroke="rgba(255,255,255,0.07)"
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
                ref={(el) => {
                  textRefs.current[index] = el;
                }}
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
