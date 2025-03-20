import React, { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { JetBrains_Mono } from "next/font/google";

const jetbrains = JetBrains_Mono({
  subsets: ["latin"],
  display: "swap",
});

interface IntroAnimationProps {
  onComplete: () => void;
}

const greetings = ["Hello", "Kumusta", "Bonjour", "Hola"];

const IntroAnimation: React.FC<IntroAnimationProps> = ({ onComplete }) => {
  const [currentGreeting, setCurrentGreeting] = useState(0);
  const [showCurtain, setShowCurtain] = useState(false);
  const [curtainComplete, setCurtainComplete] = useState(false);
  const [exitAnimation, setExitAnimation] = useState(false);

  // FASTER text animations - reduced timing
  useEffect(() => {
    if (currentGreeting < greetings.length) {
      const timer = setTimeout(() => {
        setCurrentGreeting(currentGreeting + 1);
      }, 300); // MUCH FASTER - reduced from 500ms to 300ms
      return () => clearTimeout(timer);
    } else if (!showCurtain) {
      // Start the curtain animation after all greetings
      setShowCurtain(true);
    }
  }, [currentGreeting, showCurtain]);

  // FASTER curtain show timing
  useEffect(() => {
    if (showCurtain && !exitAnimation) {
      const timer = setTimeout(() => {
        setExitAnimation(true);
      }, 600); // Faster show period - reduced from 800ms to 600ms
      return () => clearTimeout(timer);
    }
  }, [showCurtain, exitAnimation]);

  // FASTER completion timing
  useEffect(() => {
    if (exitAnimation && !curtainComplete) {
      const timer = setTimeout(() => {
        setCurtainComplete(true);
        onComplete(); // Notify parent component that intro is complete
      }, 800); // Faster exit - reduced from 1000ms to 800ms
      return () => clearTimeout(timer);
    }
  }, [exitAnimation, curtainComplete, onComplete]);

  // FASTER text animation transitions
  const textVariants = {
    hidden: { opacity: 0, y: 20 },
    visible: {
      opacity: 1,
      y: 0,
      transition: {
        duration: 0.2, // Faster - reduced from 0.3 to 0.2
        ease: [0.1, 0.6, 0.2, 1],
      },
    },
    exit: {
      opacity: 0,
      y: -20,
      transition: {
        duration: 0.15, // Faster - reduced from 0.2 to 0.15
        ease: [0.1, 0.6, 0.2, 1],
      },
    },
  };

  // IMPROVED container animation with faster staggering
  const containerVariants = {
    hidden: {},
    visible: {
      transition: {
        staggerChildren: 0.08, // Faster stagger
        delayChildren: 0.05, // Less delay
      },
    },
    exit: {
      transition: {
        staggerChildren: 0.05, // Faster exit stagger
        staggerDirection: 1, // Changed to forward direction for exit
        delayChildren: 0.05, // Less delay
      },
    },
  };

  // IMPROVED curtain slide animation - more dramatic
  const curtainVariants = {
    hidden: { top: "-100%", height: "100%" },
    visible: (i: number) => ({
      top: "0%",
      height: "100%",
      transition: {
        duration: 0.3, // Faster animation
        delay: i * 0.08, // Sequential with less delay between
        ease: [0.25, 0.46, 0.45, 0.94],
      },
    }),
    exit: (i: number) => ({
      top: "100%", // Slide down and out
      transition: {
        duration: 0.4,
        delay: i * 0.06, // Sequential exit with less delay
        ease: [0.25, 0.46, 0.45, 0.94],
      },
    }),
  };

  // REDUCED number of stripes from 12 to exactly 5
  const numberOfStripes = 5;
  const stripes = Array.from({ length: numberOfStripes });

  if (curtainComplete) return null;

  return (
    <motion.div
      className="fixed inset-0 flex items-center justify-center bg-gray-950 z-[100]"
      animate={exitAnimation ? { opacity: 0 } : { opacity: 1 }}
      transition={{ duration: 0.4, delay: 0.3 }} // Faster fade - reduced timing
    >
      {/* Greeting animations */}
      <AnimatePresence mode="wait">
        {currentGreeting < greetings.length && (
          <motion.div
            key={currentGreeting}
            className={`${jetbrains.className} text-white text-4xl sm:text-6xl md:text-7xl lg:text-8xl`}
            variants={textVariants}
            initial="hidden"
            animate="visible"
            exit="exit"
          >
            {greetings[currentGreeting]}
          </motion.div>
        )}
      </AnimatePresence>

      {/* IMPROVED stripe curtain animation - now with DARKER BLUE tint */}
      {showCurtain && (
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
                // Changed to much darker blue colors
                backgroundColor: index % 2 === 0 ? "#0a0f1d" : "#060a14",
              }}
            >
              {/* Rectangle element that slides down - now with darker blue gradient */}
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
      )}
    </motion.div>
  );
};

export default IntroAnimation;
