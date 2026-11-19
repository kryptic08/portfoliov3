"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import dynamic from "next/dynamic";
import type { DotLottie } from "@lottiefiles/dotlottie-react";
import { useTheme } from "@/context/ThemeProvider";
import { useLottie } from "@/context/LottieProvider";
import { cn } from "@/lib/utils";

const DotLottieReact = dynamic(
  () =>
    import("@lottiefiles/dotlottie-react").then((mod) => ({
      default: mod.DotLottieReact,
    })),
  {
    ssr: false,
    loading: () => null,
  },
);

const HERO_LOGO_SRC = "/Kry_Logo%20Animation.lottie";
// Reverse playback across [0, 171] skips trailing blank frames (171..180) so
// "KIRBY COPE" immediately enters first, followed by "KOC." and the Kirby icon.
const REVERSE_SEGMENT: [number, number] = [0, 171];
// Unhurried editorial cadence that harmonizes with the floating hero scene
const PLAYBACK_SPEED = 0.6;
// Frame where the full "KIRBY COPE" wordmark is assembled (for reduced motion)
const STATIC_WORDMARK_FRAME = 123;
// Disable dotLottie's strict bounding-box freeze check because the 1920x1080
// composition canvas intentionally extends past narrow viewports around the
// centered logo; we handle offscreen pausing via IntersectionObserver instead.
const RENDER_CONFIG = {
  autoResize: true,
  freezeOnOffscreen: false,
} as const;

export function HeroLogoAnimation() {
  const { theme } = useTheme();
  const { introComplete } = useLottie();
  const isDark = theme === "dark";

  const containerRef = useRef<HTMLHeadingElement | null>(null);
  const dotLottieRef = useRef<DotLottie | null>(null);
  const [dotLottie, setDotLottie] = useState<DotLottie | null>(null);
  const [lottieReady, setLottieReady] = useState(false);
  const [isInView, setIsInView] = useState(true);
  const [prefersReducedMotion, setPrefersReducedMotion] = useState(false);

  // Track user's reduced-motion preference
  useEffect(() => {
    if (typeof window === "undefined") return;
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    const update = () => setPrefersReducedMotion(mq.matches);
    update();
    mq.addEventListener("change", update);
    return () => mq.removeEventListener("change", update);
  }, []);

  // Pause the animation whenever the Hero crown scrolls out of view
  useEffect(() => {
    const el = containerRef.current;
    if (!el || typeof IntersectionObserver === "undefined") return;

    const io = new IntersectionObserver(
      (entries) => {
        const entry = entries[0];
        if (entry) {
          setIsInView(entry.isIntersecting);
        }
      },
      { threshold: 0 },
    );

    io.observe(el);
    return () => io.disconnect();
  }, []);

  const handleDotLottieRef = useCallback((instance: DotLottie | null) => {
    dotLottieRef.current = instance;
    setDotLottie(instance);
    if (!instance) {
      setLottieReady(false);
    }
  }, []);

  // Attach load listener with proper cleanup
  useEffect(() => {
    if (!dotLottie) return;

    const onLoad = () => {
      setLottieReady(true);
    };

    if (dotLottie.isLoaded) {
      onLoad();
      return;
    }

    dotLottie.addEventListener("load", onLoad);
    return () => {
      dotLottie.removeEventListener("load", onLoad);
    };
  }, [dotLottie]);

  // Coordinate playback with intro completion, viewport visibility, and reduced motion
  useEffect(() => {
    const instance = dotLottieRef.current;
    if (!instance || !lottieReady) return;

    if (prefersReducedMotion) {
      instance.pause();
      instance.setFrame(STATIC_WORDMARK_FRAME);
      return;
    }

    if (!introComplete) {
      instance.pause();
      instance.setFrame(REVERSE_SEGMENT[1]);
      return;
    }

    if (isInView) {
      instance.play();
    } else {
      instance.pause();
    }
  }, [lottieReady, introComplete, isInView, prefersReducedMotion]);

  return (
    <h1
      ref={containerRef}
      className="relative mt-1.5 sm:mt-3 flex items-center justify-center overflow-visible [--hero-logo-h:clamp(46px,min(16.5vw,9vh),72px)] sm:[--hero-logo-h:clamp(74px,min(13.5vw,14vh),150px)] [@media(max-height:520px)]:[--hero-logo-h:clamp(36px,12vh,52px)]"
      style={{
        height: "var(--hero-logo-h)",
        width: "calc(var(--hero-logo-h) * 3.16)",
      }}
    >
      <span className="sr-only">KIRBY COPE</span>
      <div
        aria-hidden="true"
        className={cn(
          "pointer-events-none absolute left-1/2 top-1/2 transition-[opacity,filter] duration-500",
          isDark ? "brightness-0 invert" : "brightness-0",
          lottieReady ? "opacity-100" : "opacity-0",
        )}
        style={{
          // Artwork fills 478.5x151.6 inside the 1920x1080 Lottie canvas (14.037% height),
          // so scaling the 16:9 canvas by 7.124x matches --hero-logo-h cleanly.
          width: "calc(var(--hero-logo-h) * 12.665)",
          height: "calc(var(--hero-logo-h) * 7.124)",
          transform: "translate(-50.2%, -50.4%)",
        }}
      >
        <DotLottieReact
          src={HERO_LOGO_SRC}
          mode="reverse"
          speed={PLAYBACK_SPEED}
          loop={!prefersReducedMotion}
          autoplay={false}
          segment={REVERSE_SEGMENT}
          useFrameInterpolation
          renderConfig={RENDER_CONFIG}
          dotLottieRefCallback={handleDotLottieRef}
          style={{ width: "100%", height: "100%" }}
        />
      </div>
    </h1>
  );
}

export default HeroLogoAnimation;
