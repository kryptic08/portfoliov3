"use client";
import { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";

interface PageTransitionProps {
  onComplete?: () => void;
}

export default function PageTransition({ onComplete }: PageTransitionProps) {
  const [showTransition, setShowTransition] = useState(true);
  const [exitAnimation, setExitAnimation] = useState(false);

  useEffect(() => {
    if (showTransition && !exitAnimation) {
      // Start exit animation after a short delay
      const exitTimer = setTimeout(() => {
        setExitAnimation(true);
      }, 200);

      return () => clearTimeout(exitTimer);
    }

    if (exitAnimation) {
      // Complete transition after exit animation finishes
      const completeTimer = setTimeout(() => {
        setShowTransition(false);
        if (onComplete) onComplete();
      }, 800);

      return () => clearTimeout(completeTimer);
    }
  }, [showTransition, exitAnimation, onComplete]);

  // IMPROVED container animation with faster staggering
  const containerVariants = {
    hidden: {},
    visible: {
      transition: {
        staggerChildren: 0.08,
        delayChildren: 0.05,
      },
    },
    exit: {
      transition: {
        staggerChildren: 0.05,
        staggerDirection: 1,
        delayChildren: 0.05,
      },
    },
  };

  // IMPROVED curtain slide animation
  const curtainVariants = {
    hidden: { top: "-100%", height: "100%" },
    visible: (i: number) => ({
      top: "0%",
      height: "100%",
      transition: {
        duration: 0.3,
        delay: i * 0.08,
        ease: [0.25, 0.46, 0.45, 0.94],
      },
    }),
    exit: (i: number) => ({
      top: "100%", // Slide down and out
      transition: {
        duration: 0.4,
        delay: i * 0.06,
        ease: [0.25, 0.46, 0.45, 0.94],
      },
    }),
  };

  // Number of stripes for the curtain effect
  const numberOfStripes = 5;
  const stripes = Array.from({ length: numberOfStripes });

  if (!showTransition) return null;

  return (
    <div className="fixed inset-0 z-[100] pointer-events-none bg-gray-950">
      {/* Stripe curtain animation with DARKER BLUE tint */}
      <motion.div
        className="absolute inset-0 flex"
        variants={containerVariants}
        initial="hidden"
        animate={exitAnimation ? "exit" : "visible"}
      >
        {stripes.map((_, index) => (
          <motion.div
            key={index}
            className="flex-1 overflow-hidden"
            custom={index}
            variants={curtainVariants}
            style={{
              position: "relative",
              borderRight:
                index < numberOfStripes - 1
                  ? "1px solid rgba(60, 80, 120, 0.2)" // Darker, more subtle blue border
                  : "none",
              zIndex: 100 - index,
              backgroundColor: index % 2 === 0 ? "#0a0f1d" : "#060a14",
            }}
          >
            {/* Rectangle element that slides down - with darker blue gradient */}
            <motion.div
              className="absolute inset-0 w-full"
              style={{
                boxShadow:
                  index === 0
                    ? "0px 0px 15px rgba(15, 30, 90, 0.4)" // Darker blue shadow
                    : "none",
                background: `linear-gradient(to bottom, ${
                  index % 2 === 0 ? "#080d1a" : "#060a14"
                }, ${index % 2 === 0 ? "#0c1836" : "#091428"})`, // Darker gradient colors
              }}
            />
          </motion.div>
        ))}
      </motion.div>
    </div>
  );
}
