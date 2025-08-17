"use client";

import { motion } from "framer-motion";
import { useEffect, useState } from "react";
import { GlowingButton } from "@/components/ui/glowing-button";
import { Home } from "lucide-react";
import Image from "next/image";
import dynamic from "next/dynamic";
import { JetBrains_Mono } from "next/font/google";
import { useTheme } from "@/context/ThemeProvider";
import { TextShimmer } from "@/components/ui/TextShimmer";

// Dynamic import for DotLottieReact to avoid SSR issues
const DotLottieReact = dynamic(
  () =>
    import("@lottiefiles/dotlottie-react").then((mod) => ({
      default: mod.DotLottieReact,
    })),
  {
    ssr: false,
    loading: () => (
      <div className="w-full h-full bg-gray-200 dark:bg-gray-800 rounded-lg animate-pulse" />
    ),
  }
);

const jetbrains = JetBrains_Mono({
  subsets: ["latin"],
  display: "swap",
});

export default function NotFound() {
  const { theme } = useTheme();
  const [isClient, setIsClient] = useState(false);

  useEffect(() => {
    setIsClient(true);
  }, []);
  const [contentVisible, setContentVisible] = useState(false);

  // Set page title
  useEffect(() => {
    document.title = "404 - Page Not Found";
    // Show content immediately for 404 pages
    setContentVisible(true);
  }, []);

  // Remove transition logic since 404 doesn't need it
  // const handleTransitionComplete = () => {
  //   setContentVisible(true);
  // };

  // Shaking animation variants
  const shakeAnimation = {
    initial: { rotate: 0 },
    animate: {
      rotate: [0, -5, 5, -5, 5, -5, 0],
      transition: {
        duration: 0.5,
        repeat: Infinity,
        repeatDelay: 1.5,
      },
    },
  };

  const typewriterParent = {
    hidden: { opacity: 0 },
    visible: {
      opacity: 1,
      transition: {
        staggerChildren: 0.2,
        delayChildren: 0.2, // Reduced delay for page transition
      },
    },
  };

  const typewriterChild = {
    hidden: { opacity: 0, y: 20 },
    visible: {
      opacity: 1,
      y: 0,
      transition: {
        type: "spring",
        damping: 12,
        stiffness: 100,
      },
    },
  };

  return (
    <div className={`${jetbrains.className} container`}>
      {/* Remove PageTransition component */}
      {/* <PageTransition onComplete={handleTransitionComplete} /> */}

      <div
        className={`flex flex-col lg:flex-row justify-center items-center min-h-screen p-5 gap-8 lg:gap-12 transition-opacity duration-500 ${
          contentVisible ? "opacity-100" : "opacity-0"
        }`}
      >
        {/* Left Column - Content */}
        <div className="flex-1 flex flex-col items-center lg:items-start text-center lg:text-left order-2 lg:order-1">
          <div className="flex flex-col lg:flex-row items-center lg:items-end gap-4 lg:gap-8">
            <motion.div
              variants={typewriterParent}
              initial="hidden"
              animate={contentVisible ? "visible" : "hidden"}
              className="flex text-8xl lg:text-[12rem] font-bold m-0 text-red-800"
            >
              {"404".split("").map((char, i) => (
                <motion.span key={i} variants={typewriterChild}>
                  {char}
                </motion.span>
              ))}
            </motion.div>

            <motion.div
              initial={{ y: 20, opacity: 0 }}
              animate={
                contentVisible ? { y: 0, opacity: 1 } : { y: 20, opacity: 0 }
              }
              transition={{ delay: 0.7, duration: 0.5 }}
              className="mb-4 lg:mb-12"
            >
              <GlowingButton
                title="Go Home!"
                icon={<Home size={18} />}
                href="/"
                alwaysGlow={true}
                glow={true}
                className="shadow-lg hover:shadow-xl transition-shadow"
              />
            </motion.div>
          </div>

          {/* Center Divider - Only visible on desktop */}
          <div className="hidden lg:block h-px w-full my-8 bg-gradient-to-r from-white/5 via-white/20 to-white/5" />
          <h1>
            Bruh who are you?{" "}
            <span className="text-red-800">
              Exposing your ip address:{" "}
              <span className="font-inter-tight font-extrabold ">
                102.213.432{" "}
              </span>
              <span className="text-[9px] font-light ">Just Kidding</span>
            </span>
          </h1>

          <motion.h2
            className="text-xl lg:text-2xl mb-2"
            initial={{ y: 20, opacity: 0 }}
            animate={
              contentVisible ? { y: 0, opacity: 1 } : { y: 20, opacity: 0 }
            }
            transition={{ delay: 0.4, duration: 0.5 }}
          >
            <TextShimmer>Oops! What are you doing here?!</TextShimmer>
          </motion.h2>
          <motion.p
            initial={{ y: 20, opacity: 0 }}
            animate={
              contentVisible ? { y: 0, opacity: 1 } : { y: 20, opacity: 0 }
            }
            transition={{ delay: 0.5, duration: 0.5 }}
            className="max-w-md"
          >
            <TextShimmer>
              The page you are looking for is not here, stop being nosy hmmmph!
            </TextShimmer>
          </motion.p>

          {/* Lottie Animation */}
          <motion.div
            initial={{ y: 20, opacity: 0 }}
            animate={
              contentVisible ? { y: 0, opacity: 1 } : { y: 20, opacity: 0 }
            }
            transition={{ delay: 0.6, duration: 0.5 }}
            className="w-48 h-48 lg:w-64 lg:h-64 my-4"
          >
            <div
              className={`w-full h-full ${
                theme === "light" ? "invert" : ""
              } transition-all duration-300`}
            >
              {isClient ? (
                <DotLottieReact
                  src="https://lottie.host/198fc033-63f2-4c3b-809d-1e757c0e28e1/pbtSsgwAAG.lottie"
                  loop
                  autoplay
                  speed={1.95}
                  style={{ width: "100%", height: "100%" }}
                />
              ) : (
                <div className="w-full h-full bg-gray-200 dark:bg-gray-800 rounded-lg animate-pulse" />
              )}
            </div>
          </motion.div>
        </div>

        {/* Right Column - Image */}
        <div className="flex-1 flex items-center justify-center order-1 lg:order-2 select-none pointer-events-none">
          <motion.div
            initial={{ scale: 0, opacity: 0 }}
            animate={
              contentVisible
                ? { scale: 1, opacity: 1 }
                : { scale: 0, opacity: 0 }
            }
            transition={{ duration: 0.5, delay: 0.3 }}
            className="relative w-48 h-48 lg:w-96 lg:h-96"
          >
            <motion.div
              variants={shakeAnimation}
              initial="initial"
              animate="animate"
              className="w-full h-full rounded-2xl overflow-hidden border-4 border-red-800/50"
            >
              <Image
                src="/angrycat.jpg"
                alt="Angry Cat"
                width={384}
                height={384}
                className="w-full h-full object-cover"
                priority
              />
            </motion.div>
          </motion.div>
        </div>
      </div>
    </div>
  );
}
