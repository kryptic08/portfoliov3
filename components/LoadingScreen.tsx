"use client";
import { useState, useEffect, useRef } from "react";
import { motion } from "framer-motion";

export default function LoadingScreen() {
  const [progress, setProgress] = useState(0);
  const [isVisible, setIsVisible] = useState(true);
  const [loadingText, setLoadingText] = useState("Loading assets");
  const [loadingTooLong, setLoadingTooLong] = useState(false);
  const [isMobile, setIsMobile] = useState(false);

  // Track if animation is playing to avoid performance issues
  const animatingRef = useRef(false);

  // Detect mobile devices
  useEffect(() => {
    setIsMobile(
      window.innerWidth < 768 ||
        /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(
          navigator.userAgent
        )
    );

    const handleResize = () => {
      setIsMobile(window.innerWidth < 768);
    };

    window.addEventListener("resize", handleResize);
    return () => window.removeEventListener("resize", handleResize);
  }, []);

  useEffect(() => {
    // Initial fast progress to show something is happening
    const timer = setTimeout(() => {
      setProgress(30); // Jump to 30% quickly
    }, 300);

    // Simulate loading progress
    const interval = setInterval(
      () => {
        setProgress((prev) => {
          if (prev >= 90) {
            clearInterval(interval);
            return 90; // Cap at 90% until actual load completes
          }
          return prev + Math.random() * 10;
        });

        // Only update text if we're not currently animating (for performance)
        if (!animatingRef.current) {
          animatingRef.current = true;

          // Update loading text faster on mobile (500ms vs 1000ms)
          const updateInterval = isMobile ? 500 : 1000;

          // More efficient text updates to avoid performance issues
          setTimeout(() => {
            setLoadingText((text) => {
              const texts = [
                "Loading assets",
                "Loading resources",
                "Fetching data",
                "Calling all autobots",
                "Asking for help",
              ];
              const currentIndex = texts.indexOf(text);
              let newIndex;
              do {
                newIndex = Math.floor(Math.random() * texts.length);
              } while (newIndex === currentIndex && texts.length > 1);

              animatingRef.current = false;
              return texts[newIndex];
            });
          }, updateInterval);
        }
      },
      isMobile ? 600 : 1000
    ); // Faster interval on mobile

    // Listen for the criticalAssetsLoaded event
    const handleAssetsLoaded = () => {
      setProgress(100);
      setTimeout(() => {
        setIsVisible(false);
      }, 500);
    };

    window.addEventListener("criticalAssetsLoaded", handleAssetsLoaded);

    // Check if loading is taking too long - faster on mobile
    const longLoadTimer = setTimeout(
      () => {
        setLoadingTooLong(true);
      },
      isMobile ? 3000 : 4000
    );

    // Failsafe - hide after 8 seconds max even if assets aren't loaded
    const failsafe = setTimeout(
      () => {
        setProgress(100);
        setTimeout(() => setIsVisible(false), 500);
      },
      isMobile ? 6000 : 8000
    ); // Faster timeout on mobile

    return () => {
      clearInterval(interval);
      clearTimeout(timer);
      clearTimeout(longLoadTimer);
      clearTimeout(failsafe);
      window.removeEventListener("criticalAssetsLoaded", handleAssetsLoaded);
    };
  }, [isMobile]);

  if (!isVisible) return null;

  // Calculate the circumference of the circle
  const circleRadius = 55;
  const circumference = 2 * Math.PI * circleRadius;
  const strokeDashoffset = circumference - (progress / 100) * circumference;

  return (
    <motion.div
      className="fixed inset-0 bg-gray-950 z-[1000] flex flex-col justify-center items-center"
      initial={{ opacity: 1 }}
      animate={{ opacity: progress === 100 ? 0 : 1 }}
      transition={{ duration: 0.5 }}
    >
      <div className="relative flex flex-col items-center justify-center">
        {/* Circular Loading Indicator */}
        <div className="relative flex justify-center mb-6">
          <svg width="180" height="180" viewBox="0 0 180 180">
            {/* Background circle */}
            <circle
              cx="90"
              cy="90"
              r={circleRadius}
              fill="none"
              stroke="#1F2937"
              strokeWidth={12}
            />

            {/* Progress circle with fill effect */}
            <motion.circle
              cx="90"
              cy="90"
              r={circleRadius}
              fill="none"
              stroke="url(#circleGradient)"
              strokeWidth={12}
              strokeLinecap="round"
              strokeDasharray={circumference}
              strokeDashoffset={strokeDashoffset}
              transform="rotate(-90 90 90)"
              initial={{ strokeDashoffset: circumference }}
              animate={{ strokeDashoffset }}
              transition={{ duration: 0.5 }}
            />

            {/* Add a subtle glow to the progress circle */}
            <filter id="glow" x="-20%" y="-20%" width="140%" height="140%">
              <feGaussianBlur stdDeviation="3" result="blur" />
              <feComposite in="SourceGraphic" in2="blur" operator="over" />
            </filter>

            {/* Add a subtle radial gradient fill that follows progress */}
            <circle
              cx="90"
              cy="90"
              r={circleRadius - 6} // Slightly smaller than the stroke circle
              fill="url(#radialGradient)"
              opacity={progress / 200} // Subtle opacity based on progress
            />

            {/* Define gradients for the circle */}
            <defs>
              <linearGradient
                id="circleGradient"
                x1="0%"
                y1="0%"
                x2="100%"
                y2="100%"
              >
                <stop offset="0%" stopColor="#3B82F6" />
                <stop offset="100%" stopColor="#A855F7" />
              </linearGradient>

              <radialGradient
                id="radialGradient"
                cx="50%"
                cy="50%"
                r="50%"
                fx="50%"
                fy="50%"
              >
                <stop offset="0%" stopColor="#3B82F6" stopOpacity="0.1" />
                <stop offset="80%" stopColor="#A855F7" stopOpacity="0.05" />
                <stop offset="100%" stopColor="#111827" stopOpacity="0" />
              </radialGradient>
            </defs>
          </svg>

          {/* Fixed positioning container for the logo */}
          <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
            {/* Kirby logo with enhanced breathing animation */}
            <motion.div
              className="w-10 h-10 flex items-center justify-center"
              animate={{
                scale: [1, 1.15, 1],
                filter: ["brightness(1)", "brightness(1.2)", "brightness(1)"],
              }}
              transition={{
                duration: 3,
                repeat: Infinity,
                repeatType: "loop",
                ease: "easeInOut",
                times: [0, 0.5, 1], // Ensure precise timing for the scale changes
              }}
              style={{
                transformOrigin: "center center",
                willChange: "transform, filter", // Optimize both transformations
                filter: "drop-shadow(0 0 8px rgba(255, 255, 255, 0.5))", // Add subtle glow
              }}
            >
              <svg
                xmlns="http://www.w3.org/2000/svg"
                viewBox="0 0 182.76 176.9"
                width="40"
                height="40"
                className="fill-white"
              >
                <g id="Layer_2" data-name="Layer 2">
                  <g id="Layer_1-2" data-name="Layer 1">
                    <path d="M180.89,41.9a6.28,6.28,0,0,0-3.21-1.13c-.34,0-.69,0-1,0H6.24a7.32,7.32,0,0,0-3.59.74A4.73,4.73,0,0,0,.24,44.18a1.47,1.47,0,0,1-.24.37V68H68.09c-.11.28-.37.3-.56.39L50.27,76.33Q28.64,86.28,7,96.19A13.19,13.19,0,0,0,2.22,99.7a9.36,9.36,0,0,0-2,4.06,3.23,3.23,0,0,1-.24.58v26.45c.24-.08.5-.13.73-.23l42.44-19.48L90.7,89.25c.9-.41.57-.41,1.49,0l89.73,41.2c.27.13.56.22.84.33V104.6c-.07-.4-.12-.8-.22-1.19a9.64,9.64,0,0,0-2.94-4.82A13.27,13.27,0,0,0,176,96.26q-16.44-7.53-32.87-15.09L115.35,68.41a1.4,1.4,0,0,1-.54-.4h67.95V44.68a7.4,7.4,0,0,0-.29-.91A4.54,4.54,0,0,0,180.89,41.9Z" />
                    <path d="M92.49,109c-.35-.16-.69-.47-1-.47s-.7.3-1,.46L.85,150.15a8.57,8.57,0,0,1-.85.3v20.2a2.71,2.71,0,0,1,.24.52,6.58,6.58,0,0,0,2.62,3.76,9.89,9.89,0,0,0,4.85,1.85c.21,0,.42.08.63.12h1.3l1-.18a11.81,11.81,0,0,0,3-.94l34.82-16,42.32-19.45a1.49,1.49,0,0,1,1.39,0l77,35.38a11,11,0,0,0,3.8,1.07.77.77,0,0,1,.29.1h1.31c.5-.09,1-.17,1.52-.27a9.14,9.14,0,0,0,4.79-2.44,5.49,5.49,0,0,0,1.79-3.44,1.15,1.15,0,0,1,.1-.23V150.45c-1.67-.75-3.35-1.5-5-2.27Z" />
                    <path d="M182.66,7.07A8.06,8.06,0,0,0,176,.14a3.94,3.94,0,0,1-.49-.14H7.43l-1,.25A8.07,8.07,0,0,0,.26,6.51,4.64,4.64,0,0,1,0,7.16V27.35c.32,0,.64-.05,1-.05H181.86c.3,0,.6,0,.9-.07V7.29A.88.88,0,0,1,182.66,7.07Z" />
                  </g>
                </g>
              </svg>
            </motion.div>
          </div>
        </div>

        {/* Loading text with animation - simplified for mobile */}
        <motion.div
          className="mt-4 text-center"
          animate={{ opacity: [0.8, 1, 0.8] }}
          transition={{
            duration: isMobile ? 1 : 1.5,
            repeat: Infinity,
            ease: "easeInOut",
          }}
        >
          {/* Simplified text animation for mobile */}
          {isMobile ? (
            <motion.p
              className="text-gray-300 text-sm md:text-base font-medium"
              key={loadingText} // Key ensures animation triggers on text change
              initial={{ opacity: 0.7, y: 5 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.2 }}
            >
              {loadingText}
              <motion.span
                animate={{ opacity: [0, 1, 0] }}
                transition={{ duration: 0.8, repeat: Infinity }}
              >
                ...
              </motion.span>
            </motion.p>
          ) : (
            // Full letter animation for desktop
            <motion.p
              className="text-gray-300 text-sm md:text-base font-medium"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ duration: 0.3 }}
            >
              {loadingText.split("").map((char, i) => (
                <motion.span
                  key={`${char}-${i}`}
                  initial={{ opacity: 0, y: 5 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{
                    duration: 0.2,
                    delay: i * 0.02,
                    ease: "easeOut",
                  }}
                >
                  {char}
                </motion.span>
              ))}
              <motion.span
                animate={{ opacity: [0, 1, 0] }}
                transition={{ duration: 0.8, repeat: Infinity }}
              >
                ...
              </motion.span>
            </motion.p>
          )}

          {/* Show additional message if loading takes too long */}
          {loadingTooLong && (
            <motion.p
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5 }}
              className="text-gray-500 text-xs mt-2"
            >
              Still working on it... hang tight!
              <br />
              This might take a moment on slower connections.
            </motion.p>
          )}
        </motion.div>

        {/* Progress percentage with optimized animation */}
        <motion.div
          className="mt-2 flex items-center justify-center gap-1"
          animate={{ opacity: isMobile ? 1 : [0.7, 1, 0.7] }}
          transition={isMobile ? {} : { duration: 2, repeat: Infinity }}
        >
          <motion.span
            key={Math.round(progress)}
            initial={isMobile ? { opacity: 1 } : { scale: 0.8, opacity: 0.7 }}
            animate={isMobile ? { opacity: 1 } : { scale: 1, opacity: 1 }}
            transition={{ duration: isMobile ? 0.1 : 0.3 }}
            className="text-xs text-white font-medium"
          >
            {Math.round(progress)}%
          </motion.span>
        </motion.div>
      </div>
    </motion.div>
  );
}
