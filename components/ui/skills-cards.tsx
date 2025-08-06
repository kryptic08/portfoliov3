"use client";

import React from "react";
import { AnimatePresence, motion } from "framer-motion";
import { CanvasRevealEffect } from "@/components/ui/canvas-reveal-effect";
import { Cpu, Layout, Film } from "lucide-react";
import { KirbyLoader } from "@/components/ui/kirby-loader";
import { useTheme } from "@/context/ThemeProvider";

export default function SkillsCards() {
  return (
    <div className="py-12 flex flex-col lg:flex-row items-center justify-center w-full gap-6 mx-auto">
      <SkillCard
        title="Design"
        description="UI/UX, Graphics & Visuals"
        icon={<Layout className="h-10 w-10" />}
        media="/overall-champs.png"
        mediaType="image"
        colors={[
          [236, 72, 153],
          [232, 121, 249],
        ]}
        size="md"
      />
      <SkillCard
        title="Animation"
        description="Motion & Interactive Elements"
        icon={<Film className="h-10 w-10" />}
        media="/glow-krylogo-anim.mp4"
        mediaType="video"
        colors={[[125, 211, 252]]}
        size="md"
      />
      <SkillCard
        title="Coding"
        description="Frontend & Backend Development"
        icon={<Cpu className="h-10 w-10" />}
        media="/TIT.png"
        mediaType="image"
        colors={[
          [167, 139, 250],
          [96, 165, 250],
        ]}
        size="md"
      />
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
  size?: "sm" | "md" | "lg";
}

const SkillCard = ({
  title,
  description,
  icon,
  media,
  mediaType = "image",
  colors = [[255, 255, 255]],
  size = "md",
}: SkillCardProps) => {
  const { theme } = useTheme();
  const [hovered, setHovered] = React.useState(false);
  const videoRef = React.useRef<HTMLVideoElement>(null);
  const [isVisible, setIsVisible] = React.useState(false);
  const [isLoading, setIsLoading] = React.useState(true);
  const cardRef = React.useRef<HTMLDivElement>(null);

  // Size-specific styles
  const sizeStyles = {
    sm: {
      container: "max-w-[16rem] p-4 aspect-[3/4] sm:aspect-square",
      icon: "h-8 w-8",
      title: "text-lg",
      description: "text-sm max-w-[12rem]",
    },
    md: {
      container: "max-w-sm p-6 aspect-square",
      icon: "h-10 w-10",
      title: "text-2xl",
      description: "text-base max-w-xs",
    },
    lg: {
      container: "max-w-md p-8 aspect-square",
      icon: "h-12 w-12",
      title: "text-3xl",
      description: "text-lg max-w-sm",
    },
  };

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
        group/skill-card flex flex-col items-center justify-center w-full
        ${sizeStyles[size].container}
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
            ${sizeStyles[size].icon}
          `}
        >
          {icon}
        </div>
        <h2
          className={`
            ${theme === "light" ? "text-purple-900" : "text-white"}
            ${sizeStyles[size].title} mt-4 font-bold 
            group-hover/skill-card:-translate-y-2 group-hover/skill-card:opacity-0 
            transition duration-400 ease-out
          `}
        >
          {title}
        </h2>
        <p
          className={`
            ${theme === "light" ? "text-purple-700" : "text-gray-300"}
            ${sizeStyles[size].description} mt-2 text-center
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
