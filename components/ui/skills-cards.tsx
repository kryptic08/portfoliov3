"use client";

import React from "react";
import { AnimatePresence, motion } from "framer-motion";
import { CanvasRevealEffect } from "@/components/ui/canvas-reveal-effect";
import { Cpu, Layout, Film, BrainIcon } from "lucide-react";
import { KirbyLoader } from "@/components/ui/kirby-loader";
import { useTheme } from "@/context/ThemeProvider";

export default function SkillsCards() {
  const { theme } = useTheme();
  return (
    <div className="relative w-full mt-20 md:mt-0">
      {/* Card container with z-index to appear above the title */}
      <div className="py-12 grid grid-cols-2 md:grid-cols-2 lg:grid-cols-2 items-center justify-center w-full  gap-6 mx-auto z-10 relative">
        <SkillCard
          title="Design"
          description="UI/UX, Graphics & Visuals"
          icon={<Layout className="h-8 w-8 md:h-10 md:w-10" />}
          media="/overall-champs.png"
          mediaType="image"
          colors={[
            [236, 72, 153],
            [232, 121, 249],
          ]}
        />
        <SkillCard
          title="Animation"
          description="Motion & Interactive Elements"
          icon={<Film className="h-8 w-8 md:h-10 md:w-10" />}
          media="/glow-krylogo-anim.mp4"
          mediaType="video"
          colors={[[125, 211, 252]]}
        />
        <SkillCard
          title="Coding"
          description="Frontend & Backend Development"
          icon={<Cpu className="h-8 w-8 md:h-10 md:w-10" />}
          media="/Web2.png"
          mediaType="image"
          colors={[
            [167, 139, 250],
            [96, 165, 250],
          ]}
        />
        <SkillCard
          title="AI?"
          description="Me and AI are practically co-workers"
          icon={<BrainIcon className="h-8 w-8 md:h-10 md:w-10" />}
          media="/21.png"
          mediaType="image"
          colors={[
            [167, 139, 250],
            [96, 165, 250],
          ]}
        />
      </div>
      {/* Background title with low z-index */}
      <h1
        className={`font-inter-tight font-semibold uppercase 
        text-center w-full
        absolute bottom-0 left-1/2 -translate-x-1/2
        text-[clamp(4rem,20vw,12rem)]
        ${theme === "light" ? "text-gray-800/10" : "text-white/5"}
        z-0`}
      >
        MY SKILLS
      </h1>
    </div>
  );
}

const Icon = ({ className, ...rest }: any) => {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      fill="none"
      viewBox="0 0 24 24"
      strokeWidth="1.5"
      stroke="currentColor"
      className={className}
      {...rest}
    >
      <path strokeLinecap="round" strokeLinejoin="round" d="M12 6v12m6-6H6" />
    </svg>
  );
};

interface SkillCardProps {
  title: string;
  description: string;
  icon: React.ReactNode;
  media: string;
  mediaType: "image" | "video";
  colors?: number[][];
}

const SkillCard = ({
  title,
  description,
  icon,
  media,
  mediaType = "image",
  colors = [[255, 255, 255]],
}: SkillCardProps) => {
  const { theme } = useTheme();
  const [hovered, setHovered] = React.useState(false);
  const videoRef = React.useRef<HTMLVideoElement>(null);
  const [isVisible, setIsVisible] = React.useState(false);
  const [isLoading, setIsLoading] = React.useState(true);
  const cardRef = React.useRef<HTMLDivElement>(null);

  // Use Intersection Observer to detect when the card is visible
  React.useEffect(() => {
    const currentCard = cardRef.current;

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            setIsVisible(true);
            if (currentCard) observer.unobserve(currentCard);
          }
        });
      },
      { threshold: 0.1 }
    );

    if (currentCard) {
      observer.observe(currentCard);
    }

    return () => {
      if (currentCard) {
        observer.unobserve(currentCard);
      }
    };
  }, []);

  // Play video when hovered and visible
  React.useEffect(() => {
    if (mediaType === "video" && videoRef.current) {
      if (hovered && isVisible && document.visibilityState === "visible") {
        videoRef.current
          .play()
          .catch((err) => console.error("Video play error:", err));
      } else if (videoRef.current) {
        videoRef.current.pause();
        if (!isVisible && videoRef.current.src) {
          const currentSrc = videoRef.current.src;
          const resetSrcAfterInvisible = () => {
            if (!isVisible && videoRef.current) {
              videoRef.current.src = "";
              const observer = new IntersectionObserver((entries) => {
                if (entries[0].isIntersecting && videoRef.current) {
                  videoRef.current.src = currentSrc;
                  observer.disconnect();
                }
              });
              if (cardRef.current) observer.observe(cardRef.current);
            }
          };
          setTimeout(resetSrcAfterInvisible, 5000);
        }
      }
    }
  }, [hovered, mediaType, isVisible]);

  // Handle video loaded
  const handleVideoLoaded = () => {
    setIsLoading(false);
  };

  return (
    <div
      ref={cardRef}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      className={`
        border 
        ${
          theme === "light"
            ? "border-gray-200/50 bg-gray-50/50"
            : "border-gray-800/50 bg-gray-900/50"
        }
        group/skill-card flex flex-grow items-center justify-center
        w-full max-w-[95%] h-full max-h-[95%] md:max-w-sm p-4 md:p-6 aspect-[4/4] md:aspect-square
        relative rounded-3xl overflow-hidden backdrop-blur-md
        transition-all duration-500 hover:shadow-xl hover:scale-105
        shadow-md hover:shadow-gray-400/20
      `}
    >
      <Icon
        className={`absolute h-5 w-5 top-2 left-2 ${
          theme === "light" ? "text-gray-500/50" : "text-gray-400/50"
        } opacity-60 transition-opacity duration-300 group-hover/skill-card:opacity-20`}
      />
      <Icon
        className={`absolute h-5 w-5 bottom-2 left-2 ${
          theme === "light" ? "text-gray-500/50" : "text-gray-400/50"
        } opacity-60 transition-opacity duration-300 group-hover/skill-card:opacity-20`}
      />
      <Icon
        className={`absolute h-5 w-5 top-2 right-2 ${
          theme === "light" ? "text-gray-500/50" : "text-gray-400/50"
        } opacity-60 transition-opacity duration-300 group-hover/skill-card:opacity-20`}
      />
      <Icon
        className={`absolute h-5 w-5 bottom-2 right-2 ${
          theme === "light" ? "text-gray-500/50" : "text-gray-400/50"
        } opacity-60 transition-opacity duration-300 group-hover/skill-card:opacity-20`}
      />

      <AnimatePresence>
        {hovered && (
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.95 }}
            transition={{ duration: 0.3, ease: "easeOut" }}
            className="h-full w-full absolute inset-0"
          >
            <div className="absolute inset-0 flex items-center justify-center">
              {mediaType === "image" ? (
                <img
                  src={media}
                  alt={title}
                  className="object-cover h-full w-full rounded-3xl"
                  style={{ mixBlendMode: "normal" }}
                  loading="lazy"
                />
              ) : (
                <>
                  {isLoading && isVisible && (
                    <div
                      className={`absolute inset-0 flex items-center justify-center ${
                        theme === "light" ? "bg-gray-100/40" : "bg-black/30"
                      } backdrop-blur-sm rounded-3xl`}
                    >
                      <KirbyLoader
                        size="60px"
                        color={theme === "light" ? "#333333" : "#ffffff"}
                      />
                    </div>
                  )}
                  <video
                    ref={videoRef}
                    src={isVisible ? media : undefined}
                    data-src={media}
                    muted
                    loop
                    playsInline
                    className="object-cover h-full w-full rounded-3xl"
                    style={{ mixBlendMode: "normal" }}
                    preload="none"
                    onLoadedData={handleVideoLoaded}
                  />
                </>
              )}
            </div>
            <CanvasRevealEffect
              animationSpeed={2}
              containerClassName="bg-transparent rounded-3xl"
            />
          </motion.div>
        )}
      </AnimatePresence>

      <div className="relative z-20 flex flex-col items-center justify-center text-center w-full h-full">
        <div
          className={`
            flex items-center justify-center 
            group-hover/skill-card:-translate-y-3 group-hover/skill-card:opacity-0 
            transition duration-400 ease-out
            ${theme === "light" ? "text-purple-600" : "text-gray-200"}
            h-8 w-8 md:h-10 md:w-10
          `}
        >
          {icon}
        </div>
        <h2
          className={`
            ${theme === "light" ? "text-purple-900" : "text-white"}
            text-xl md:text-2xl mt-4 font-bold 
            group-hover/skill-card:-translate-y-2 group-hover/skill-card:opacity-0 
            transition duration-400 ease-out
          `}
        >
          {title}
        </h2>
        <p
          className={`
            ${theme === "light" ? "text-purple-700" : "text-gray-300"}
            text-sm md:text-base max-w-full mt-2 text-center
            group-hover/skill-card:opacity-0 
            transition duration-400 ease-out
          `}
        >
          {description}
        </p>
      </div>
    </div>
  );
};
