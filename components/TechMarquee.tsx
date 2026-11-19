"use client";
import React, { useEffect, useRef, useState } from "react";
import { useInView } from "framer-motion";
import {
  SiJavascript,
  SiTypescript,
  SiCplusplus,
  SiPython,
  SiHtml5,
  SiNextdotjs,
  SiReact,
  SiNodedotjs,
  SiAdobeaftereffects,
  SiAdobeillustrator,
  SiAdobephotoshop,
  SiAdobeindesign,
  SiAdobepremierepro,
  SiBlender,
} from "@/components/ui/tech-icons";
import { FaJava } from "@/components/ui/tech-icons";
import { useTheme } from "@/context/ThemeProvider";

// Define the Tech item interface
interface TechItem {
  name: string;
  icon: React.ReactNode;
  color: string;
}

const TechMarquee = () => {
  const { theme } = useTheme();
  const containerRef = useRef<HTMLDivElement>(null);
  const inView = useInView(containerRef, { margin: "200px 0px" });
  // Add state to track screen size
  const [isMobile, setIsMobile] = useState(false);

  // Detect mobile screens
  useEffect(() => {
    const checkMobile = () => {
      setIsMobile(window.innerWidth < 768);
    };

    checkMobile();
    window.addEventListener("resize", checkMobile);

    return () => {
      window.removeEventListener("resize", checkMobile);
    };
  }, []);

  // Calculate animation speeds
  const desktopSpeed = "5s";
  const mobileSpeed = "5s";
  const currentSpeed = isMobile ? mobileSpeed : desktopSpeed;

  const row1: TechItem[] = [
    {
      name: "JavaScript",
      icon: <SiJavascript className="w-8 h-8" />,
      color: "text-yellow-400",
    },
    {
      name: "TypeScript",
      icon: <SiTypescript className="w-8 h-8" />,
      color: "text-blue-500",
    },
    {
      name: "Java", // Added Java entry
      icon: <FaJava className="w-8 h-8" />,
      color: "text-red-500",
    },
    {
      name: "C++",
      icon: <SiCplusplus className="w-8 h-8" />,
      color: "text-blue-600",
    },
    {
      name: "Python",
      icon: <SiPython className="w-8 h-8" />,
      color: "text-blue-300",
    },
    {
      name: "HTML",
      icon: <SiHtml5 className="w-8 h-8" />,
      color: "text-orange-500",
    },
    {
      name: "Next.js",
      icon: <SiNextdotjs className="w-8 h-8" />,
      color: theme === "light" ? "text-black" : "text-white",
    },
    {
      name: "React",
      icon: <SiReact className="w-8 h-8" />,
      color: "text-blue-400",
    },
  ];

  const row2: TechItem[] = [
    {
      name: "Node.js",
      icon: <SiNodedotjs className="w-8 h-8" />,
      color: "text-green-500",
    },
    {
      name: "After Effects",
      icon: <SiAdobeaftereffects className="w-8 h-8" />,
      color: "text-purple-500",
    },
    {
      name: "Illustrator",
      icon: <SiAdobeillustrator className="w-8 h-8" />,
      color: "text-orange-600",
    },
    {
      name: "Photoshop",
      icon: <SiAdobephotoshop className="w-8 h-8" />,
      color: "text-blue-700",
    },
    {
      name: "InDesign",
      icon: <SiAdobeindesign className="w-8 h-8" />,
      color: "text-pink-600",
    },
    {
      name: "Premiere Pro",
      icon: <SiAdobepremierepro className="w-8 h-8" />,
      color: "text-purple-600",
    },
    {
      name: "Blender",
      icon: <SiBlender className="w-8 h-8" />,
      color: "text-orange-500",
    },
  ];

  // Make sure we're triple-checking that each icon exists before we try to render it
  const renderTechItem = (tech: TechItem, idx: number) => {
    if (!tech || !tech.icon) return null;

    return (
      <div
        key={`${tech.name}-${idx}`}
        className="era-hover-item flex flex-col items-center mx-3.5 sm:mx-5 md:mx-8 group cursor-pointer"
      >
        <div
          className={`era-card-elevation p-2 md:p-4 rounded-xl backdrop-blur-md ${
            theme === "light"
              ? "bg-white border border-[#001427]/10"
              : "bg-[#061D33] border border-white/10"
          } transition-all duration-300 ease-in-out transform group-hover:scale-110 
                     ${
                       theme === "light"
                         ? "group-hover:border-[#001427]/35"
                         : "group-hover:border-white/30"
                     } 
                     ${tech.color}`}
        >
          {React.cloneElement(tech.icon as React.ReactElement, {
            className: isMobile ? "w-6 h-6" : "w-8 h-8",
          })}
        </div>
        <span
          className={`mt-2 whitespace-nowrap font-mono text-[10px] sm:text-xs uppercase tracking-[0.14em] font-medium ${
            theme === "light"
              ? "text-[#4A5E75] group-hover:text-[#001427]"
              : "text-[#8FA3B8] group-hover:text-white"
          } transition-colors duration-300`}
        >
          {tech.name}
        </span>
      </div>
    );
  };

  return (
    <div
      ref={containerRef}
      className="relative w-full overflow-hidden rounded-[20px] py-4 md:py-8 [mask-image:_linear-gradient(to_right,transparent_0,_black_50px,_black_calc(100%-50px),transparent_100%)] md:[mask-image:_linear-gradient(to_right,transparent_0,_black_120px,_black_calc(100%-120px),transparent_100%)] transition-colors duration-300"
    >
      <div className="relative z-20 mx-auto max-w-6xl px-5 mb-6 md:mb-10 pt-8 text-center text-[#001427] dark:text-[#F5F7FA]">
        <div aria-hidden="true" className="mx-auto mb-3 h-px w-10 bg-[#001427]/25 dark:bg-white/25" />
        <h2 className="text-[clamp(2.85rem,8.8vw,6.4rem)] leading-[0.88] tracking-[-0.03em] font-instrument-serif">
          My <span className="italic text-[#001427] dark:text-[#F5F7FA]">Playground</span>
        </h2>
      </div>

      {/* First row - moves left */}
      <div
        className="era-hover-group flex animate-scroll-left py-3 md:py-5 mb-4 md:mb-8 will-change-transform"
        style={{
          animationDuration: currentSpeed,
          animationPlayState: inView ? "running" : "paused",
        }}
      >
        {[...row1, ...row1, ...row1].map((tech, idx) =>
          renderTechItem(tech, idx),
        )}
      </div>

      {/* Second row - moves right */}
      <div
        className="era-hover-group flex animate-scroll-right py-3 md:py-5 will-change-transform"
        style={{
          animationDuration: currentSpeed,
          animationPlayState: inView ? "running" : "paused",
        }}
      >
        {[...row2, ...row2, ...row2].map((tech, idx) =>
          renderTechItem(tech, idx),
        )}
      </div>
    </div>
  );
};

export default TechMarquee;
