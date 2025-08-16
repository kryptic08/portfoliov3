"use client";

import React, { useId } from "react";
import { motion } from "framer-motion";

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

  return (
    <div className={className} style={{ filter: `url(#${filterId})` }}>
      <svg width="0" height="0" style={{ position: "absolute" }}>
        <defs>
          <filter id={filterId} x="0%" y="0%" width="100%" height="100%">
            <motion.feTurbulence
              type={type}
              baseFrequency={baseFrequency}
              numOctaves={numOctaves}
              seed={seed}
              result="turbulence"
              animate={isAnimated ? { seed: [seed, seed + 200] } : {}}
              transition={
                isAnimated
                  ? {
                      duration: 20 / animationSpeed,
                      repeat: Infinity,
                      repeatType: "loop",
                      ease: "linear",
                    }
                  : {}
              }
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
