"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import { motion, useInView, useReducedMotion } from "framer-motion";
import { cn } from "@/lib/utils";

export type SplitTextMode = "words" | "chars" | "lines";

interface SplitTextRevealProps {
  text?: string;
  children?: React.ReactNode;
  as?: "h1" | "h2" | "h3" | "h4" | "p" | "span" | "div";
  mode?: SplitTextMode;
  className?: string;
  itemClassName?: string;
  delay?: number;
  duration?: number;
  stagger?: number;
  trigger?: "inView" | "mount";
  once?: boolean;
  italicSafe?: boolean;
  yOffset?: string;
  rotateFrom?: number;
}

const ERA_EASE: [number, number, number, number] = [0.25, 1, 0.5, 1];

/**
 * Editorial masked text reveal inspired by Era Residence's GSAP SplitText choreography.
 * Clips words, characters, or lines inside overflow-safe masks (including italic swash bleed)
 * and transitions smoothly with custom expo-out deceleration.
 */
export function SplitTextReveal({
  text,
  children,
  as = "div",
  mode = "words",
  className,
  itemClassName,
  delay = 0,
  duration = 0.85,
  stagger = 0.04,
  trigger = "inView",
  once = false,
  italicSafe = false,
  yOffset = "112%",
  rotateFrom = 2.5,
}: SplitTextRevealProps) {
  const containerRef = useRef<HTMLElement | null>(null);
  const prefersReduced = useReducedMotion();
  const isInView = useInView(containerRef, {
    once,
    amount: 0.12,
  });
  const [mountActive, setMountActive] = useState(trigger === "mount");

  useEffect(() => {
    if (trigger === "mount") {
      const id = requestAnimationFrame(() => setMountActive(true));
      return () => cancelAnimationFrame(id);
    }
  }, [trigger]);

  const shouldShow = prefersReduced || (trigger === "mount" ? mountActive : isInView);

  const tokens = useMemo(() => {
    const raw =
      typeof text === "string"
        ? text
        : typeof children === "string"
          ? children
          : null;

    if (raw === null) return null;
    if (mode === "lines") {
      return raw.split("\n");
    }
    if (mode === "chars") {
      return raw.split("");
    }
    return raw.split(/(\s+)/);
  }, [text, children, mode]);

  const Tag = as as React.ElementType;

  // Extra padding + negative margin preserves tall serif ascenders and calligraphic italic tails/descenders
  const maskPaddingClass = italicSafe
    ? "px-[0.18em] -mx-[0.18em] py-[0.26em] -my-[0.26em]"
    : "px-[0.06em] -mx-[0.06em] py-[0.12em] -my-[0.12em]";

  if (tokens === null) {
    return (
      <div
        ref={containerRef as React.RefObject<HTMLDivElement>}
        className={cn("overflow-hidden", maskPaddingClass)}
      >
        <motion.div
          initial={prefersReduced ? false : { y: yOffset, opacity: 0, rotate: rotateFrom }}
          animate={
            shouldShow
              ? { y: "0%", opacity: 1, rotate: 0 }
              : { y: yOffset, opacity: 0, rotate: rotateFrom }
          }
          transition={{ duration, delay, ease: ERA_EASE }}
        >
          <Tag className={className}>{children}</Tag>
        </motion.div>
      </div>
    );
  }

  let animatedIndex = 0;

  return (
    <Tag ref={containerRef as React.Ref<never>} className={cn("block", className)}>
      {tokens.map((token, idx) => {
        if (mode === "words" && /^\s+$/.test(token)) {
          return <React.Fragment key={`sp-${idx}`}>{token}</React.Fragment>;
        }
        if (mode === "chars" && token === " ") {
          return (
            <span key={`ch-sp-${idx}`} className="inline-block w-[0.28em]">
              &nbsp;
            </span>
          );
        }

        const currentIdx = animatedIndex++;
        const itemDelay = delay + currentIdx * stagger;

        return (
          <span
            key={`tok-${idx}`}
            className={cn(
              mode === "lines" ? "block" : "inline-block",
              "overflow-hidden align-baseline",
              maskPaddingClass,
            )}
          >
            <motion.span
              className={cn("inline-block will-change-transform", itemClassName)}
              initial={
                prefersReduced
                  ? false
                  : { y: yOffset, opacity: 0.001, rotate: rotateFrom }
              }
              animate={
                shouldShow
                  ? { y: "0%", opacity: 1, rotate: 0 }
                  : { y: yOffset, opacity: 0.001, rotate: rotateFrom }
              }
              transition={{
                duration,
                delay: shouldShow ? itemDelay : 0,
                ease: ERA_EASE,
              }}
            >
              {token}
            </motion.span>
          </span>
        );
      })}
    </Tag>
  );
}

export default SplitTextReveal;
