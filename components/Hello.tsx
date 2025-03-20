import React from "react";
import localFont from "next/font/local";
import { JetBrains_Mono } from "next/font/google";
import { motion } from "framer-motion";

const playfair = localFont({
  src: "/GreatVictorian-Standard.otf", // Ensure this path is correct
  display: "swap",
});

const jetbrains = JetBrains_Mono({
  subsets: ["latin"],
  display: "swap",
});

// Shared animation variants
const letterVariants = {
  hidden: {
    y: 50,
    opacity: 0,
    clipPath: "inset(100% 0 0 0)",
  },
  visible: (i: number) => ({
    y: 0,
    opacity: 1,
    clipPath: "inset(0% 0 0 0)",
    transition: {
      y: {
        delay: i * 0.1,
        duration: 0.5,
        ease: [0.2, 0.65, 0.3, 0.9],
      },
      opacity: {
        delay: i * 0.1,
        duration: 0.5,
      },
      clipPath: {
        delay: i * 0.1,
        duration: 0.5,
        ease: "steps(4)",
      },
    },
  }),
};

const wrapperVariants = {
  hidden: {},
  visible: {
    transition: {
      staggerChildren: 0.1,
    },
  },
};

// Separate COPE component that can be positioned independently
export const CopeText = () => {
  const lastNameLetters = "COPE".split("");

  return (
    <div
      className={`${playfair.className} absolute inset-0 flex items-center justify-center pointer-events-none overflow-hidden`}
    >
      <div className="flex items-center justify-center">
        <div
          className="text-white/90 
                     /* Size text appropriately for different screens */
                     text-[3.5rem] xs:text-[4rem] sm:text-[5rem] md:text-[6rem] lg:text-[7.5rem] xl:text-[12rem]
                     absolute 
                     /* Adjusted positioning to be closer to center */
                     top-[calc(50%+1rem)] xs:top-[calc(50%+1.5rem)] sm:top-[calc(50%+2rem)] md:top-[calc(50%+3rem)] lg:top-auto
                     transform -translate-y-1/2 lg:translate-y-0
                     /* Moved closer to center horizontally */
                     left-auto right-[15%] sm:right-[20%] md:right-[25%] lg:left-auto lg:right-auto
                     text-right sm:text-right lg:text-left
                     /* Desktop positioning */
                     lg:translate-x-[280px] xl:translate-x-[370px]"
        >
          <motion.div
            className="overflow-hidden"
            variants={wrapperVariants}
            initial="hidden"
            animate="visible"
          >
            {lastNameLetters.map((letter, index) => (
              <motion.span
                key={`last-${index}`}
                custom={index + 5 + 0.5} // Add delay as if after KIRBY
                variants={letterVariants}
                className="inline-block"
                style={{
                  display: "inline-block",
                  position: "relative",
                }}
              >
                {letter}
              </motion.span>
            ))}
          </motion.div>
        </div>
      </div>
    </div>
  );
};

// Main component with just KIRBY
const Text = () => {
  const firstNameLetters = "KIRBY".split("");

  return (
    <div
      className={`${playfair.className} relative w-full max-w-full overflow-hidden h-full`}
    >
      {/* PortfolioV3 positioned closer to the center at the top */}
      <motion.div
        className={`${jetbrains.className} text-white/50 text-sm sm:text-base md:text-lg 
                   absolute top-[10%] left-0 right-0 text-center z-10`}
        initial={{ opacity: 0, y: -10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.2, duration: 0.5 }}
      >
        PortfolioV3
      </motion.div>

      {/* Center content with names */}
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <div className="flex items-center justify-center">
          <div
            className="text-white/90 
                       text-[3.5rem] xs:text-[4rem] sm:text-[5rem] md:text-[6rem] lg:text-[7.5rem] xl:text-[12rem]
                       pointer-events-none
                       text-left sm:text-left lg:text-right 
                       mb-10 sm:mb-0
                       absolute left-[15%] sm:left-[20%] md:left-[25%] lg:left-auto lg:right-auto
                       lg:-translate-x-[280px] xl:-translate-x-[370px]
                       -translate-y-[2rem] xs:-translate-y-[2.5rem] sm:-translate-y-[3rem] md:-translate-y-[4rem] lg:translate-y-0"
          >
            <motion.div
              className="overflow-hidden"
              variants={wrapperVariants}
              initial="hidden"
              animate="visible"
            >
              {firstNameLetters.map((letter, index) => (
                <motion.span
                  key={`first-${index}`}
                  custom={index}
                  variants={letterVariants}
                  className="inline-block"
                  style={{
                    display: "inline-block",
                    position: "relative",
                  }}
                >
                  {letter}
                </motion.span>
              ))}
            </motion.div>
          </div>
        </div>
      </div>

      {/* Description text positioned closer to the center at the bottom */}
      <motion.div
        className={`${jetbrains.className} text-white/50 text-xs sm:text-sm md:text-base 
                   absolute bottom-[25%] left-0 right-0 text-center z-10 px-4`}
        initial={{ opacity: 0, y: 40 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 1.2, duration: 0.5 }}
      >
        Hello! I'm Currently Studying Computer Science, I am fascinated by
        design.
      </motion.div>
    </div>
  );
};

export default function Hello() {
  return (
    <div
      className={`${jetbrains.className} relative w-full h-full flex items-center justify-center overflow-hidden`}
    >
      <Text />
    </div>
  );
}
