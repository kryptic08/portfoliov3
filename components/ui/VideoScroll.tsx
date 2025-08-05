"use client";
import { useState, useEffect, useRef } from "react";
import { JetBrains_Mono } from "next/font/google";
import { motion } from "framer-motion";
import { cn } from "@/lib/utils";
import { useTheme } from "@/context/ThemeProvider";

// Dynamic imports to avoid SSR issues
const loadGSAP = async () => {
  if (typeof window === "undefined") return null;

  const gsapModule = await import("gsap");
  const scrollTriggerModule = await import("gsap/dist/ScrollTrigger");

  gsapModule.default.registerPlugin(scrollTriggerModule.ScrollTrigger);

  return {
    gsap: gsapModule.default,
    ScrollTrigger: scrollTriggerModule.ScrollTrigger,
  };
};

const jetbrains = JetBrains_Mono({
  subsets: ["latin"],
  display: "swap",
});

const FULL_TEXT_MESSAGE = "Hello I am Kirby Cope";
const SECOND_FULL_TEXT_MESSAGE = "I am a Computer Science Student!";

// Animation variants
const letterVariants = {
  hidden: { y: 20, opacity: 0, scale: 0.9, rotate: -1 },
  visible: (i: number) => ({
    y: 0,
    opacity: 1,
    scale: 1,
    rotate: 0,
    transition: {
      delay: i * 0.03,
      duration: 0.4,
      ease: [0.1, 0.6, 0.2, 1],
    },
  }),
};

const wrapperVariants = {
  hidden: {},
  visible: {
    transition: {
      staggerChildren: 0.03,
    },
  },
};

const letterExitVariants = {
  visible: { y: 0, opacity: 1, scale: 1, rotate: 0 },
  hidden: (i: number) => ({
    y: 60,
    opacity: 0,
    scale: 0.8,
    rotate: 2,
    transition: {
      delay: i * 0.02,
      duration: 0.4,
      ease: [0.4, 0.0, 0.6, 1],
    },
  }),
};

const wrapperExitVariants = {
  visible: {},
  hidden: {
    transition: {
      staggerChildren: 0.02,
      staggerDirection: -1,
    },
  },
};

interface VideoScrollProps {
  contentVisible: boolean;
}

// Helper component to render animated text with proper word wrapping
const AnimatedTextRenderer = ({
  text,
  animatedLength,
  isExiting,
  letterVariantsToUse,
  letterExitVariantsToUse,
}: {
  text: string;
  animatedLength: number;
  isExiting: boolean;
  letterVariantsToUse: any;
  letterExitVariantsToUse: any;
}) => {
  const elements: JSX.Element[] = [];
  let globalCharIndex = 0;

  // Split by sequences of spaces, keeping the spaces. Filter out empty strings.
  const parts = text.split(/(\s+)/).filter((part) => part.length > 0);

  parts.forEach((part, partIdx) => {
    if (part.match(/^\s+$/)) {
      // This part is one or more spaces
      for (let i = 0; i < part.length; i++) {
        const charKey = `char-${globalCharIndex}`;
        elements.push(
          <motion.span
            key={charKey}
            custom={globalCharIndex}
            variants={isExiting ? letterExitVariantsToUse : letterVariantsToUse}
            className="inline-block"
            style={{
              display:
                globalCharIndex >= animatedLength ? "none" : "inline-block",
            }}
          >
            {"\u00A0"}
          </motion.span>
        );
        globalCharIndex++;
      }
    } else {
      // This part is a word
      const wordChars: JSX.Element[] = [];
      for (let i = 0; i < part.length; i++) {
        const char = part[i];
        const charKey = `char-${globalCharIndex}`;
        wordChars.push(
          <motion.span
            key={charKey}
            custom={globalCharIndex}
            variants={isExiting ? letterExitVariantsToUse : letterVariantsToUse}
            className="inline-block"
            style={{
              display:
                globalCharIndex >= animatedLength ? "none" : "inline-block",
            }}
          >
            {char}
          </motion.span>
        );
        globalCharIndex++;
      }
      elements.push(
        <span
          key={`word-${partIdx}`}
          className="inline-block whitespace-nowrap"
        >
          {wordChars}
        </span>
      );
    }
  });

  return <>{elements}</>;
};

export default function VideoScroll({ contentVisible }: VideoScrollProps) {
  const { theme } = useTheme();
  const videoRef = useRef<HTMLVideoElement>(null);
  const bgVideoRef = useRef<HTMLVideoElement>(null); // Ref for background video
  const videoSectionRef = useRef<HTMLDivElement>(null);
  const [animatedTextLength, setAnimatedTextLength] = useState(0);
  const [secondAnimatedTextLength, setSecondAnimatedTextLength] = useState(0);

  const [isFirstTextExiting, setIsFirstTextExiting] = useState(false);
  const [isSecondTextExiting, setIsSecondTextExiting] = useState(false);

  // Theme-aware background colors
  const themeColors = {
    dark: "bg-gray-900",
    light: "bg-white",
  };

  useEffect(() => {
    if (
      !contentVisible ||
      !videoRef.current ||
      !bgVideoRef.current ||
      !videoSectionRef.current
    )
      return;

    const video = videoRef.current;
    const bgVideo = bgVideoRef.current; // Background video element
    const section = videoSectionRef.current;

    video.pause();
    video.currentTime = 0;
    video.autoplay = false;
    video.muted = true;

    bgVideo.pause(); // Pause background video
    bgVideo.currentTime = 0; // Reset background video time
    bgVideo.autoplay = false;
    bgVideo.muted = true;

    let scrollTriggerInstance: ScrollTrigger | undefined;
    let snapTween: gsap.core.Tween | undefined;
    let lastVideoTime = 0;

    const firstTextStartTime = 1.0;
    const firstTextAnimationDuration = 2.0;
    const firstTextEndTime =
      firstTextStartTime + firstTextAnimationDuration + 0.5;

    const secondTextStartTime = firstTextEndTime;
    const secondTextAnimationDuration = 3.0;
    const secondTextEndTime = secondTextStartTime + secondTextAnimationDuration;

    const setupScrollTrigger = () => {
      if (scrollTriggerInstance) {
        scrollTriggerInstance.kill();
      }
      if (snapTween) {
        snapTween.kill();
      }

      video.pause();
      video.currentTime = 0;
      bgVideo.pause(); // Also pause and reset bgVideo
      bgVideo.currentTime = 0;
      setAnimatedTextLength(0);
      setSecondAnimatedTextLength(0);
      setIsFirstTextExiting(false);
      setIsSecondTextExiting(false);

      if (!video.duration || !isFinite(video.duration)) {
        console.warn("Video duration not available for snap points setup.");
      }

      const snapPointsInTime = [
        0,
        firstTextEndTime,
        secondTextEndTime,
        video.duration || 1,
      ];

      const snapValues =
        video.duration > 0
          ? snapPointsInTime
              .map((time) => Math.min(1, Math.max(0, time / video.duration)))
              .filter((value, index, array) => array.indexOf(value) === index)
              .sort((a, b) => a - b)
          : [0, 1];

      const updateTextAnimations = (currentVideoTime: number) => {
        const isScrollingBackward = currentVideoTime < lastVideoTime;
        lastVideoTime = currentVideoTime;

        const firstTextHalfway =
          firstTextStartTime + (firstTextEndTime - firstTextStartTime) / 2;
        const secondTextHalfway =
          secondTextStartTime +
          (secondTextEndTime + 0.5 - secondTextStartTime) / 2;

        // First text animation logic
        if (
          currentVideoTime >= firstTextStartTime &&
          currentVideoTime < firstTextEndTime
        ) {
          const timeIntoTextAnimation = currentVideoTime - firstTextStartTime;
          const textProgress = Math.min(
            1,
            Math.max(0, timeIntoTextAnimation / firstTextAnimationDuration)
          );
          const charsToShow = Math.floor(
            textProgress * FULL_TEXT_MESSAGE.length
          );
          setAnimatedTextLength(charsToShow);
          setIsFirstTextExiting(false);
        } else if (currentVideoTime >= firstTextEndTime) {
          setAnimatedTextLength(0);
          setIsFirstTextExiting(false);
        } else {
          if (
            isScrollingBackward &&
            currentVideoTime < firstTextHalfway &&
            animatedTextLength > 0 &&
            !isFirstTextExiting
          ) {
            setIsFirstTextExiting(true);
            setTimeout(() => {
              setAnimatedTextLength(0);
              setIsFirstTextExiting(false);
            }, 1000);
          } else if (!isFirstTextExiting) {
            setAnimatedTextLength(0);
          }
        }

        // Second text animation logic
        if (
          currentVideoTime >= secondTextStartTime &&
          currentVideoTime < secondTextEndTime + 0.5
        ) {
          const timeIntoSecondTextAnimation =
            currentVideoTime - secondTextStartTime;
          const secondTextProgress = Math.min(
            1,
            Math.max(
              0,
              timeIntoSecondTextAnimation / secondTextAnimationDuration
            )
          );
          const charsToShowSecond = Math.floor(
            secondTextProgress * SECOND_FULL_TEXT_MESSAGE.length
          );
          setSecondAnimatedTextLength(charsToShowSecond);
          setIsSecondTextExiting(false);
        } else if (currentVideoTime >= secondTextEndTime + 0.5) {
          setSecondAnimatedTextLength(0);
          setIsSecondTextExiting(false);
        } else {
          if (
            isScrollingBackward &&
            currentVideoTime < secondTextHalfway &&
            secondAnimatedTextLength > 0 &&
            !isSecondTextExiting
          ) {
            setIsSecondTextExiting(true);
            setTimeout(() => {
              setSecondAnimatedTextLength(0);
              setIsSecondTextExiting(false);
            }, 1000);
          } else if (!isSecondTextExiting) {
            setSecondAnimatedTextLength(0);
          }
        }
      };

      scrollTriggerInstance = ScrollTrigger.create({
        trigger: section,
        start: "top top",
        end: "bottom bottom",
        pin: true,
        scrub: 0.05,
        snap: {
          snapTo: snapValues,
          duration: { min: 0.4, max: 1.0 },
          delay: 0.2,
          ease: "power1.inOut",
          onStart: () => {
            if (snapTween) {
              snapTween.kill();
            }
          },
          onComplete: (scrollTriggerSelf) => {
            if (!video.duration || !isFinite(video.duration)) return;
            const targetProgress = scrollTriggerSelf.progress;
            const targetVideoTime = targetProgress * video.duration;

            snapTween = gsap.to(video, {
              currentTime: targetVideoTime,
              duration: 0.5,
              ease: "power1.out",
              onUpdate: () => {
                if (bgVideoRef.current) {
                  bgVideoRef.current.currentTime = video.currentTime;
                }
                updateTextAnimations(video.currentTime);
              },
            });
          },
        },
        onUpdate: (scrollTriggerSelf) => {
          if (
            video.readyState >= video.HAVE_METADATA &&
            video.duration &&
            isFinite(video.duration)
          ) {
            let newVideoTime = scrollTriggerSelf.progress * video.duration;
            newVideoTime = Math.max(0, Math.min(newVideoTime, video.duration));

            if (
              Math.abs(video.currentTime - newVideoTime) > 0.001 &&
              !video.seeking
            ) {
              video.currentTime = newVideoTime;
            }
            if (bgVideoRef.current) {
              // Sync background video
              bgVideoRef.current.currentTime = video.currentTime;
            }
            updateTextAnimations(video.currentTime);
          }
        },
        onToggle: (scrollTriggerSelf) => {
          if (!scrollTriggerSelf.isActive) {
            if (snapTween) {
              snapTween.kill();
            }
            video.pause();
            video.currentTime = 0;
            if (bgVideoRef.current) {
              // Also reset bgVideo
              bgVideoRef.current.pause();
              bgVideoRef.current.currentTime = 0;
            }
            lastVideoTime = 0;
            setAnimatedTextLength(0);
            setSecondAnimatedTextLength(0);
            setIsFirstTextExiting(false);
            setIsSecondTextExiting(false);
          }
        },
      });
    };

    const handleMetadataLoaded = () => {
      // Ensure both refs are current and videos are ready
      if (
        videoRef.current &&
        videoRef.current.readyState >= videoRef.current.HAVE_METADATA &&
        bgVideoRef.current &&
        bgVideoRef.current.readyState >= bgVideoRef.current.HAVE_METADATA &&
        videoRef.current.duration &&
        isFinite(videoRef.current.duration)
      ) {
        setupScrollTrigger();

        // Clean up listeners once both are loaded and setup is done
        if (videoRef.current)
          videoRef.current.removeEventListener(
            "loadedmetadata",
            handleMetadataLoaded
          );
        if (bgVideoRef.current)
          bgVideoRef.current.removeEventListener(
            "loadedmetadata",
            handleMetadataLoaded
          );
      }
    };

    const initializeVideo = () => {
      forceReset();
      if (
        video.readyState >= video.HAVE_METADATA &&
        video.duration &&
        isFinite(video.duration) &&
        bgVideo.readyState >= bgVideo.HAVE_METADATA // Check bgVideo directly
      ) {
        setupScrollTrigger();
      } else {
        video.addEventListener("loadedmetadata", handleMetadataLoaded);
        bgVideo.addEventListener("loadedmetadata", handleMetadataLoaded);
      }
    };

    const forceReset = () => {
      video.pause();
      video.currentTime = 0;
      if (bgVideoRef.current) {
        // Also reset bgVideo
        bgVideoRef.current.pause();
        bgVideoRef.current.currentTime = 0;
      }
    };

    forceReset();
    setTimeout(forceReset, 50);

    initializeVideo();

    return () => {
      if (scrollTriggerInstance) {
        scrollTriggerInstance.kill();
      }
      if (snapTween) {
        snapTween.kill();
      }
      // Remove event listeners if they are still attached
      if (videoRef.current) {
        videoRef.current.removeEventListener(
          "loadedmetadata",
          handleMetadataLoaded
        );
      }
      if (bgVideoRef.current) {
        bgVideoRef.current.removeEventListener(
          "loadedmetadata",
          handleMetadataLoaded
        );
      }
    };
  }, [contentVisible]); // Added semicolon here

  return (
    <section
      ref={videoSectionRef}
      className={`h-[170vh] ${themeColors[theme]} transition-colors duration-300`}
    >
      <div className="h-screen w-full sticky top-0 flex items-center justify-center overflow-hidden">
        {" "}
        {/* Added overflow-hidden */}
        <div className="w-full h-full relative">
          {/* Background Blurred Video - Hidden on sm and up */}
          <video
            ref={bgVideoRef}
            className="absolute inset-0 w-full h-full object-cover filter blur-lg pointer-events-none sm:hidden"
            muted
            playsInline
            preload="auto"
            autoPlay={false}
          >
            <source src="/Who-am-I.mp4" type="video/mp4" />
          </video>

          {/* Foreground Main Video - object-contain on mobile, object-cover on sm and up */}
          <video
            ref={videoRef}
            className="relative z-10 w-full h-full object-contain sm:object-cover"
            muted
            playsInline
            preload="auto"
            autoPlay={false}
          >
            <source src="/Who-am-I.mp4" type="video/mp4" />
            Your browser does not support the video tag.
          </video>

          <div className="absolute top-20 right-4 flex justify-end pointer-events-none z-20">
            {" "}
            {/* Ensure z-index is higher than main video */}
            <motion.div
              initial={{ opacity: 1 }}
              animate={{ opacity: 0 }}
              transition={{ delay: 5, duration: 1 }}
              className={`text-right text-white p-3 rounded-lg ${
                theme === "dark" ? "bg-black/80" : "bg-gray-900/80"
              } backdrop-blur-sm max-w-[200px] shadow-lg transition-colors duration-300`}
            >
              <p className="text-sm font-bold mb-1">Scroll down to play</p>
              <p className="text-xs">Video advances as you scroll</p>
            </motion.div>
          </div>

          {animatedTextLength > 0 && (
            <motion.div
              className="absolute top-1/2 -translate-y-1/2 left-4 w-5/12 md:top-auto md:translate-y-0 md:bottom-28 md:left-16 md:w-auto md:max-w-[500px] text-white z-20 pointer-events-none"
              variants={
                isFirstTextExiting ? wrapperExitVariants : wrapperVariants
              }
              initial="hidden"
              animate={isFirstTextExiting ? "hidden" : "visible"}
            >
              <p
                className={`${jetbrains.className} text-xl md:text-5xl font-semibold text-left`}
              >
                <AnimatedTextRenderer
                  text={FULL_TEXT_MESSAGE}
                  animatedLength={animatedTextLength}
                  isExiting={isFirstTextExiting}
                  letterVariantsToUse={letterVariants}
                  letterExitVariantsToUse={letterExitVariants}
                />
              </p>
            </motion.div>
          )}

          {secondAnimatedTextLength > 0 && (
            <motion.div
              className="absolute top-1/2 -translate-y-1/2 right-4 w-5/12 md:top-auto md:translate-y-0 md:bottom-20 md:left-16 md:right-auto md:w-auto md:max-w-[500px] text-white z-20 pointer-events-none"
              variants={
                isSecondTextExiting ? wrapperExitVariants : wrapperVariants
              }
              initial="hidden"
              animate={isSecondTextExiting ? "hidden" : "visible"}
            >
              <p
                className={`${jetbrains.className} text-lg md:text-5xl font-semibold text-right md:text-left`}
              >
                <AnimatedTextRenderer
                  text={SECOND_FULL_TEXT_MESSAGE}
                  animatedLength={secondAnimatedTextLength}
                  isExiting={isSecondTextExiting}
                  letterVariantsToUse={letterVariants}
                  letterExitVariantsToUse={letterExitVariants}
                />
              </p>
            </motion.div>
          )}
        </div>
      </div>
    </section>
  );
}
