"use client";
import React from "react";
import { AnimatePresence, motion } from "framer-motion";
import { CanvasRevealEffect } from "@/components/ui/canvas-reveal-effect";
import { Cpu, Layout, Film } from "lucide-react";

export default function SkillsCards() {
  return (
    <div className="py-12 flex flex-col lg:flex-row items-center justify-center w-full gap-6 mx-auto">
      <SkillCard
        title="Design"
        description="UI/UX, Graphics & Visuals"
        icon={<Layout className="h-10 w-10" />}
        media="/Overall-Champs.png"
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
        media="/Glow-KryLogo-ANim.mp4"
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
  const [hovered, setHovered] = React.useState(false);
  const videoRef = React.useRef<HTMLVideoElement>(null);

  // Play video when hovered
  React.useEffect(() => {
    if (mediaType === "video" && videoRef.current) {
      if (hovered) {
        videoRef.current
          .play()
          .catch((err) => console.error("Video play error:", err));
      } else {
        videoRef.current.pause();
      }
    }
  }, [hovered, mediaType]);

  return (
    <div
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      className="border border-gray-700/30 group/skill-card flex flex-col items-center justify-center dark:border-white/[0.2] max-w-sm w-full p-6 relative h-[24rem] rounded-2xl overflow-hidden bg-gray-950/60 backdrop-blur-sm"
    >
      <Icon className="absolute h-6 w-6 -top-3 -left-3 text-gray-400" />
      <Icon className="absolute h-6 w-6 -bottom-3 -left-3 text-gray-400" />
      <Icon className="absolute h-6 w-6 -top-3 -right-3 text-gray-400" />
      <Icon className="absolute h-6 w-6 -bottom-3 -right-3 text-gray-400" />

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
                  style={{ mixBlendMode: "normal" }} // Changed from screen to normal
                />
              ) : (
                <video
                  ref={videoRef}
                  src={media}
                  muted
                  loop
                  playsInline
                  className="object-cover h-full w-full"
                  style={{ mixBlendMode: "normal" }} // Changed from screen to normal
                />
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
        <div className="flex items-center justify-center group-hover/skill-card:-translate-y-4 group-hover/skill-card:opacity-0 transition duration-300 w-full mx-auto text-gray-300">
          {icon}
        </div>
        <h2 className="text-white text-2xl mt-6 font-bold group-hover/skill-card:text-white group-hover/skill-card:-translate-y-2 transition duration-300">
          {title}
        </h2>
        <p className="text-gray-400 mt-3 text-center mx-auto max-w-xs group-hover/skill-card:opacity-0 transition duration-300">
          {description}
        </p>
      </div>
    </div>
  );
};
