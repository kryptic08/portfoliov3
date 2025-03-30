import React from "react";
import localFont from "next/font/local";
import { JetBrains_Mono } from "next/font/google";
import { motion } from "framer-motion";
import { useTheme } from "@/context/ThemeProvider";
import { FiArrowRight } from "react-icons/fi";

const playfair = localFont({
  src: "/Fraunces[SOFT,WONK,opsz,wght].ttf", // Ensure this path is correct
  display: "swap",
});

const jetbrains = JetBrains_Mono({
  subsets: ["latin"],
  display: "swap",
});

// Enhanced animation variants with smoother easing and more sophisticated effects
const letterVariants = {
  hidden: {
    y: 80,
    opacity: 0,
    scale: 0.95,
    rotate: -2,
    clipPath: "inset(100% 0 0 0)",
  },
  visible: (i: number) => ({
    y: 0,
    opacity: 1,
    scale: 1,
    rotate: 0,
    clipPath: "inset(0% 0 0 0)",
    transition: {
      y: {
        delay: i * 0.08,
        duration: 0.8,
        ease: [0.1, 0.6, 0.2, 1], // Improved elastic ease
      },
      opacity: {
        delay: i * 0.08,
        duration: 0.6,
      },
      scale: {
        delay: i * 0.08,
        duration: 0.7,
        ease: [0.1, 0.6, 0.2, 1], // Elastic ease
      },
      rotate: {
        delay: i * 0.08,
        duration: 0.7,
        ease: [0.1, 0.6, 0.2, 1], // Elastic ease
      },
      clipPath: {
        delay: i * 0.08,
        duration: 0.6,
        ease: [0.25, 0.1, 0.25, 1], // Smooth cubic easing
      },
    },
  }),
};

// Enhanced container animation with smoother staggering
const wrapperVariants = {
  hidden: {},
  visible: {
    transition: {
      staggerChildren: 0.08,
      delayChildren: 0.2,
      ease: "easeInOut",
    },
  },
};

// Separate name-specific variants for differentiated animations
const portfolioVariants = {
  hidden: {},
  visible: {
    transition: {
      staggerChildren: 0.08,
      delayChildren: 0.7, // Delay the second name animation until after first name
      ease: "easeInOut",
    },
  },
};

// Separate COPE component that can be positioned independently
export const CopeText = ({ shouldAnimate = true }) => {
  const { theme } = useTheme();
  const lastNameLetters = "Portfolio".split("");

  return (
    <div
      className={`${playfair.className} absolute inset-0 flex items-center justify-center pointer-events-none overflow-hidden`}
    >
      <div className="flex items-center justify-center">
        <div
          className={`${theme === "light" ? "text-purple-800" : "text-white"}
                     /* Size text appropriately for different screens */
                     text-[2.2rem] xs:text-[2.6rem] sm:text-[3.5rem] md:text-[4.8rem] 
                     /* Preserve desktop sizing */
                     lg:text-[7.5rem] xl:text-[12rem]
                     absolute 
                     /* Improved mobile positioning - adjusted for balance with main name */
                     top-[58%] xs:top-[57%] sm:top-[56%] md:top-[55%]
                     /* Preserve desktop positioning */
                     lg:bottom-[25%] lg:top-auto
                     /* Center on all screen sizes */
                     left-1/2 -translate-x-1/2
                     /* Preserve desktop positioning */
                     lg:left-auto lg:right-auto
                     text-center lg:text-left
                     /* Preserve desktop positioning exactly */
                     lg:translate-x-[280px] xl:translate-x-[370px]
                     transition-colors duration-300`}
        >
          <motion.div
            className="overflow-hidden"
            variants={portfolioVariants}
            initial="hidden"
            animate={shouldAnimate ? "visible" : "hidden"}
          >
            {lastNameLetters.map((letter, index) => (
              <motion.span
                key={`last-${index}`}
                custom={index}
                variants={letterVariants}
                className="inline-block relative"
                style={{
                  display: "inline-block",
                  position: "relative",
                }}
              >
                {letter}
                <motion.svg
                  className="absolute left-0 right-0 bottom-0 w-full h-[6px]"
                  viewBox="0 0 100 8"
                  preserveAspectRatio="none"
                  initial={{ opacity: 0 }}
                  animate={shouldAnimate ? { opacity: 1 } : { opacity: 0 }}
                  transition={{
                    delay: 0.08 * index + 0.7, // Later delay for second name
                    duration: 0.4,
                  }}
                >
                  <motion.path
                    d="M0,3 Q30,0 50,5 T100,3"
                    stroke={
                      theme === "light"
                        ? "rgba(0,0,0,0.3)"
                        : "rgba(255,255,255,0.4)"
                    }
                    strokeWidth="1.5"
                    fill="none"
                    initial={{ pathLength: 0, opacity: 0 }}
                    animate={
                      shouldAnimate
                        ? { pathLength: 1, opacity: 1 }
                        : { pathLength: 0, opacity: 0 }
                    }
                    transition={{
                      delay: 0.08 * index + 0.7, // Later delay for second name
                      duration: 0.5,
                      ease: [0.25, 0.46, 0.45, 0.94],
                    }}
                  />
                </motion.svg>
              </motion.span>
            ))}
          </motion.div>
        </div>
      </div>
    </div>
  );
};

// Main component with just KIRBY
const Text = ({ shouldAnimate = true }) => {
  const { theme } = useTheme();
  const firstNameLetters = "Kirby\u00A0Cope's".split("");

  return (
    <div
      className={`${playfair.className} relative w-full max-w-full overflow-hidden h-full`}
    >
      {/* PortfolioV3 positioned closer to the center at the top */}
      <motion.div
        className={`${jetbrains.className} ${
          theme === "light" ? "text-purple-800" : "text-white"
        } text-sm sm:text-base md:text-lg 
                   absolute top-[4%] xs:top-[3%] sm:top-[2%] left-0 right-0 text-center z-10 transition-colors duration-300`}
        initial={{ opacity: 0, y: -10 }}
        animate={shouldAnimate ? { opacity: 1, y: 0 } : { opacity: 0, y: -10 }}
        transition={{ delay: 0.2, duration: 0.5 }}
      >
        PortfolioV3
      </motion.div>

      {/* Welcome text with narrow width for wrapping */}
      <motion.div
        className={`${jetbrains.className} ${
          theme === "light" ? "text-purple-600" : "text-white/50"
        } text-xs sm:text-s
                   absolute top-[9%] xs:top-[8%] sm:top-[7%] left-0 right-0 mx-auto text-center z-10
                   max-w-[90%] xs:max-w-[26rem] px-2 transition-colors duration-300`}
        initial={{ opacity: 0, y: -10 }}
        animate={shouldAnimate ? { opacity: 1, y: 0 } : { opacity: 0, y: -10 }}
        transition={{ delay: 0.4, duration: 0.5 }}
      >
        Welcome to my website/portfolio. This a one stop place to show my
        fascinations
      </motion.div>

      {/* Center content with names */}
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <div className="flex items-center justify-center">
          <div
            className={`${theme === "light" ? "text-purple-800" : "text-white"}
               /* Adjusted font sizes for better mobile proportions */
               text-[2.2rem] xs:text-[2.6rem] sm:text-[3.5rem] md:text-[4.8rem]
               /* Keep desktop sizing */
               lg:text-[7.5rem] xl:text-[12rem]
               pointer-events-none
               text-center
               mt-0 sm:mt-5
               /* Improved mobile vertical position - adjusted to balance with portfolio text */
               absolute top-[42%] -translate-y-1/2
               /* Ensure perfect horizontal centering on mobile */
               left-1/2 -translate-x-1/2
               /* Desktop positioning preserved exactly */
               lg:top-[25%] lg:left-[35%] lg:transform lg:-translate-x-1/2 lg:-translate-y-1/2 whitespace-nowrap
               transition-colors duration-300`}
          >
            <motion.div
              className="overflow-hidden"
              variants={wrapperVariants}
              initial="hidden"
              animate={shouldAnimate ? "visible" : "hidden"}
            >
              {firstNameLetters.map((letter, index) => (
                <motion.span
                  key={`first-${index}`}
                  custom={index}
                  variants={letterVariants}
                  className="inline-block relative"
                  style={{
                    display: "inline-block",
                    position: "relative",
                  }}
                >
                  {letter}
                  <motion.svg
                    className="absolute left-0 right-0 bottom-0 w-full h-[6px]"
                    viewBox="0 0 100 8"
                    preserveAspectRatio="none"
                    initial={{ opacity: 0 }}
                    animate={shouldAnimate ? { opacity: 1 } : { opacity: 0 }}
                    transition={{
                      delay: 0.08 * index + 0.5,
                      duration: 0.4,
                    }}
                  >
                    <motion.path
                      d="M0,3 Q25,6 50,3 T100,3"
                      stroke={
                        theme === "light"
                          ? "rgba(0,0,0,0.3)"
                          : "rgba(255,255,255,0.4)"
                      }
                      strokeWidth="1.5"
                      fill="none"
                      initial={{ pathLength: 0, opacity: 0 }}
                      animate={
                        shouldAnimate
                          ? { pathLength: 1, opacity: 1 }
                          : { pathLength: 0, opacity: 0 }
                      }
                      transition={{
                        delay: 0.08 * index + 0.5,
                        duration: 0.5,
                        ease: [0.25, 0.46, 0.45, 0.94],
                      }}
                    />
                  </motion.svg>
                </motion.span>
              ))}
            </motion.div>
          </div>
        </div>
      </div>

      {/* Remove Glass Button CTA */}

      {/* Description text positioned closer to the center */}
      <motion.div
        className={`${jetbrains.className} ${
          theme === "light" ? "text-purple-700" : "text-white"
        } text-xs sm:text-sm md:text-base 
           /* Adjusted position to maintain spacing with Portfolio text */
           absolute bottom-[10%] xs:bottom-[12%] sm:bottom-[15%] md:bottom-[20%] lg:bottom-[20%] 
           left-0 right-0 text-center z-10 px-4 max-w-[95%] xs:max-w-full mx-auto transition-colors duration-300`}
        initial={{ opacity: 0, y: 40 }}
        animate={shouldAnimate ? { opacity: 1, y: 0 } : { opacity: 0, y: 40 }}
        transition={{ delay: 1.2, duration: 0.5 }}
      >
        Hello! I'm Currently Studying Computer Science, I am fascinated by
        design.
      </motion.div>
    </div>
  );
};

export default function Hello({ shouldAnimate = true }) {
  return (
    <div
      className={`${jetbrains.className} relative w-full h-full flex items-center justify-center overflow-hidden`}
    >
      <Text shouldAnimate={shouldAnimate} />
      <CopeText shouldAnimate={shouldAnimate} />
    </div>
  );
}
