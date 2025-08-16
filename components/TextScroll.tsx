"use client";
import React, { useEffect, useRef, useMemo, ReactNode, RefObject } from "react";

// Client-only dynamic GSAP loader to avoid SSR runtime errors
const loadGSAP = async () => {
  if (typeof window === "undefined") return null;
  try {
    const gsapModule = await import("gsap");
    const scrollTriggerModule = await import("gsap/ScrollTrigger");

    const gsap = (gsapModule &&
      (gsapModule.gsap || gsapModule.default || gsapModule)) as any;
    if (gsap && scrollTriggerModule && scrollTriggerModule.ScrollTrigger) {
      gsap.registerPlugin(scrollTriggerModule.ScrollTrigger);
    }

    return { gsap, ScrollTrigger: scrollTriggerModule.ScrollTrigger };
  } catch (e) {
    // If GSAP fails to load, fail gracefully (animations skipped)
    // eslint-disable-next-line no-console
    console.warn("GSAP failed to load:", e);
    return null;
  }
};

interface TextScrollProps {
  children: ReactNode;
  scrollContainerRef?: RefObject<HTMLElement>;
  enableBlur?: boolean;
  baseOpacity?: number;
  baseRotation?: number;
  blurStrength?: number;
  containerClassName?: string;
  textClassName?: string;
  rotationEnd?: string;
  wordAnimationEnd?: string;
}

const TextScroll: React.FC<TextScrollProps> = ({
  children,
  scrollContainerRef,
  enableBlur = true,
  baseOpacity = 0.1,
  baseRotation = 3,
  blurStrength = 4,
  containerClassName = "",
  textClassName = "",
  rotationEnd = "bottom bottom",
  wordAnimationEnd = "bottom bottom",
}) => {
  const containerRef = useRef<HTMLHeadingElement>(null);

  const splitText = useMemo(() => {
    const text = typeof children === "string" ? children : "";
    return text.split(/(\s+)/).map((word, index) => {
      if (word.match(/^\s+$/)) return word;
      return (
        <span className="inline-block word" key={index}>
          {word}
        </span>
      );
    });
  }, [children]);

  useEffect(() => {
    let killed = false;
    const el = containerRef.current;
    if (!el) return;

    const init = async () => {
      const modules = await loadGSAP();
      if (!modules) return;
      const { gsap, ScrollTrigger } = modules as any;

      const scroller =
        scrollContainerRef && scrollContainerRef.current
          ? scrollContainerRef.current
          : (window as any);

      try {
        gsap.fromTo(
          el,
          { transformOrigin: "0% 50%", rotate: baseRotation },
          {
            ease: "none",
            rotate: 0,
            scrollTrigger: {
              trigger: el,
              scroller,
              start: "top bottom",
              end: rotationEnd,
              scrub: true,
            },
          }
        );

        const wordElements = el.querySelectorAll<HTMLElement>(".word");

        gsap.fromTo(
          wordElements,
          { opacity: baseOpacity, willChange: "opacity" },
          {
            ease: "none",
            opacity: 1,
            stagger: 0.05,
            scrollTrigger: {
              trigger: el,
              scroller,
              start: "top bottom-=20%",
              end: wordAnimationEnd,
              scrub: true,
            },
          }
        );

        if (enableBlur) {
          gsap.fromTo(
            wordElements,
            { filter: `blur(${blurStrength}px)` },
            {
              ease: "none",
              filter: "blur(0px)",
              stagger: 0.05,
              scrollTrigger: {
                trigger: el,
                scroller,
                start: "top bottom-=20%",
                end: wordAnimationEnd,
                scrub: true,
              },
            }
          );
        }
      } catch (e) {
        // swallow errors to avoid breaking rendering
        // eslint-disable-next-line no-console
        console.warn("GSAP animation failed:", e);
      }

      // return cleanup
      return () => {
        if (killed) return;
        try {
          if (ScrollTrigger && ScrollTrigger.getAll) {
            ScrollTrigger.getAll().forEach((t: any) => t.kill && t.kill());
          }
        } catch (e) {
          /* ignore */
        }
        killed = true;
      };
    };

    const cleanupPromise = init();
    return () => {
      cleanupPromise.then((fn) => {
        if (typeof fn === "function") fn();
      });
    };
  }, [
    scrollContainerRef,
    enableBlur,
    baseRotation,
    baseOpacity,
    rotationEnd,
    wordAnimationEnd,
    blurStrength,
  ]);

  return (
    <h2 ref={containerRef} className={`my-5 ${containerClassName}`}>
      <p
        className={`text-[clamp(1.6rem,4vw,3rem)] leading-[1.5] font-semibold ${textClassName}`}
      >
        {splitText}
      </p>
    </h2>
  );
};

export default TextScroll;
