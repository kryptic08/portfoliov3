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
      />
      <SkillCard
        title="Animation"
        description="Motion & Interactive Elements"
        icon={<Film className="h-10 w-10" />}
        media="/glow-krylogo-anim.mp4"
        mediaType="video"
        colors={[[125, 211, 252]]}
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
    const currentCard = cardRef.current; // Store ref in variable

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            setIsVisible(true);
            // Once we've seen it, no need to keep observing
            if (currentCard) observer.unobserve(currentCard);
          }
        });
      },
      { threshold: 0.1 } // Trigger when at least 10% visible
    );

    if (currentCard) {
      observer.observe(currentCard);
    }

    return () => {
      if (currentCard) {
        observer.unobserve(currentCard); // Use stored variable
      }
    };
  }, []);

  // Play video when hovered and visible
  React.useEffect(() => {
    if (mediaType === "video" && videoRef.current) {
      if (hovered && isVisible) {
        // Only attempt to play if the document is visible (tab is active)
        if (document.visibilityState === "visible") {
          videoRef.current
            .play()
            .catch((err) => console.error("Video play error:", err));
        }
      } else if (videoRef.current) {
        videoRef.current.pause();

        // If no longer visible, consider removing src to free up memory
        if (!isVisible && videoRef.current.src) {
          const currentSrc = videoRef.current.src;
          const resetSrcAfterInvisible = () => {
            // Only reset if it's been invisible for a while (scrolled far away)
            if (!isVisible && videoRef.current) {
              videoRef.current.src = "";

              // Setup to reload when visible again
              const observer = new IntersectionObserver((entries) => {
                if (entries[0].isIntersecting && videoRef.current) {
                  videoRef.current.src = currentSrc;
                  observer.disconnect();
                }
              });

              if (cardRef.current) observer.observe(cardRef.current);
            }
          };

          // Wait a bit before unloading to avoid flickering during normal scrolling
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
      className={`border ${
        theme === "light"
          ? "border-gray-300/50 bg-gray-100/60"
          : "border-gray-700/30 bg-gray-950/60"
      } group/skill-card flex flex-col items-center justify-center max-w-sm w-full p-6 relative aspect-square rounded-2xl overflow-hidden backdrop-blur-sm transition-colors duration-300`}
    >
      <Icon
        className={`absolute h-6 w-6 -top-3 -left-3 ${
          theme === "light" ? "text-gray-600" : "text-gray-400"
        }`}
      />
      <Icon
        className={`absolute h-6 w-6 -bottom-3 -left-3 ${
          theme === "light" ? "text-gray-600" : "text-gray-400"
        }`}
      />
      <Icon
        className={`absolute h-6 w-6 -top-3 -right-3 ${
          theme === "light" ? "text-gray-600" : "text-gray-400"
        }`}
      />
      <Icon
        className={`absolute h-6 w-6 -bottom-3 -right-3 ${
          theme === "light" ? "text-gray-600" : "text-gray-400"
        }`}
      />

      <AnimatePresence>
        {hovered && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="h-full w-full absolute inset-0"
          >
            <div className="absolute inset-0 flex items-center justify-center">
              {mediaType === "image" ? (
                <img
                  src={media}
                  alt={title}
                  className="object-cover h-full w-full"
                  style={{ mixBlendMode: "normal" }}
                  loading="lazy"
                />
              ) : (
                <>
                  {isLoading && isVisible && (
                    <div
                      className={`absolute inset-0 flex items-center justify-center ${
                        theme === "light" ? "bg-gray-200/30" : "bg-black/20"
                      } backdrop-blur-sm`}
                    >
                      <KirbyLoader
                        size="80px"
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
                    className="object-cover h-full w-full"
                    style={{ mixBlendMode: "normal" }}
                    preload="none"
                    onLoadedData={handleVideoLoaded}
                  />
                </>
              )}
            </div>
            <CanvasRevealEffect
              animationSpeed={2.5}
              containerClassName="bg-transparent"
            />
          </motion.div>
        )}
      </AnimatePresence>

      <div className="relative z-20 flex flex-col items-center justify-center text-center w-full">
        <div
          className={`flex items-center justify-center group-hover/skill-card:-translate-y-4 group-hover/skill-card:opacity-0 transition duration-300 w-full mx-auto ${
            theme === "light" ? "text-purple-600" : "text-gray-300"
          }`}
        >
          {icon}
        </div>
        <h2
          className={`${
            theme === "light" ? "text-purple-800" : "text-white"
          } text-2xl mt-6 font-bold group-hover/skill-card:-translate-y-2 transition duration-300`}
        >
          {title}
        </h2>
        <p
          className={`${
            theme === "light" ? "text-purple-600" : "text-gray-400"
          } mt-3 text-center mx-auto max-w-xs group-hover/skill-card:opacity-0 transition duration-300`}
        >
          {description}
        </p>
      </div>
    </div>
  );
};
