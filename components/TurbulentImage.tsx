"use client";

import React, { useId } from "react";

interface TurbulentImageProps {
  children: React.ReactNode;
  className?: string;
  baseFrequency?: number;
  numOctaves?: number;
  seed?: number;
  scale?: number;
  isAnimated?: boolean;
  animationSpeed?: number;
  type?: "fractalNoise" | "turbulence";
}

const TurbulentImage: React.FC<TurbulentImageProps> = ({
  children,
  className,
  baseFrequency = 0.015,
  numOctaves = 2,
  seed = 0,
  scale = 20,
  isAnimated = true,
  animationSpeed = 0.5,
  type = "fractalNoise",
}) => {
  const filterId = `turbulence-filter-${useId().replace(/:/g, "")}`;
  const containerRef = React.useRef<HTMLDivElement>(null);
  const feTurbulenceRef = React.useRef<SVGFETurbulenceElement>(null);

  React.useEffect(() => {
    if (!isAnimated || typeof window === "undefined") return;
    const container = containerRef.current;
    const fe = feTurbulenceRef.current;
    if (!container || !fe) return;

    let rafId: number | null = null;
    let isVisible = false;
    let startTime = performance.now();
    const durationMs = (20 / animationSpeed) * 1000;

    const tick = (now: number) => {
      rafId = null;
      if (!isVisible) return;
      const elapsed = (now - startTime) % durationMs;
      const currentSeed = seed + (elapsed / durationMs) * 200;
      fe.setAttribute("seed", currentSeed.toFixed(1));
      rafId = requestAnimationFrame(tick);
    };

    const observer = new IntersectionObserver(
      ([entry]) => {
        isVisible = Boolean(entry?.isIntersecting);
        if (isVisible && rafId === null) {
          startTime = performance.now();
          rafId = requestAnimationFrame(tick);
        } else if (!isVisible && rafId !== null) {
          cancelAnimationFrame(rafId);
          rafId = null;
        }
      },
      { threshold: 0 },
    );

    observer.observe(container);

    return () => {
      observer.disconnect();
      if (rafId !== null) cancelAnimationFrame(rafId);
    };
  }, [isAnimated, animationSpeed, seed]);

  return (
    <div ref={containerRef} className={className} style={{ filter: `url(#${filterId})` }}>
      <svg width="0" height="0" style={{ position: "absolute" }}>
        <defs>
          <filter id={filterId} x="0%" y="0%" width="100%" height="100%">
            <feTurbulence
              ref={feTurbulenceRef}
              type={type}
              baseFrequency={baseFrequency}
              numOctaves={numOctaves}
              seed={seed}
              result="turbulence"
            />
            <feDisplacementMap in="SourceGraphic" in2="turbulence" scale={scale} />
          </filter>
        </defs>
      </svg>
      {children}
    </div>
  );
};

export default TurbulentImage;
