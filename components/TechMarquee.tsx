"use client";
import React, { useEffect, useState } from "react";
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
} from "react-icons/si";
import { FaJava } from "react-icons/fa";
import { useTheme } from "@/context/ThemeProvider";

// Define the Tech item interface
interface TechItem {
  name: string;
  icon: React.ReactNode;
  color: string;
}

const TechMarquee = () => {
  const { theme } = useTheme();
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
        className="flex flex-col items-center mx-4 md:mx-8 group"
      >
        <div
          className={`p-2 md:p-4 rounded-xl ${
            theme === "light"
              ? "bg-gray-200/70 backdrop-blur-sm border border-gray-300/50"
              : "bg-gray-800/60 backdrop-blur-sm border border-gray-700/50"
          } transition-all duration-300 ease-in-out transform group-hover:scale-110 
                     ${
                       theme === "light"
                         ? "group-hover:border-gray-400"
                         : "group-hover:border-gray-500"
                     } 
                     ${
                       theme === "light"
                         ? "group-hover:shadow-glow-light"
                         : "group-hover:shadow-glow"
                     } ${tech.color}`}
        >
          {React.cloneElement(tech.icon as React.ReactElement, {
            className: isMobile ? "w-6 h-6" : "w-8 h-8",
          })}
        </div>
        <span
          className={`mt-2 text-xs md:text-sm font-medium ${
            theme === "light"
              ? "text-gray-600 group-hover:text-gray-900"
              : "text-gray-400 group-hover:text-white"
          } transition-colors duration-300`}
        >
          {tech.name}
        </span>
      </div>
    );
  };

  return (
    <div
      className={`relative w-[100%] overflow-hidden py-6 md:py-10 before:absolute before:left-0 before:top-0 before:z-[2] before:h-full before:w-[50px] md:before:w-[100%] ${
        theme === "light"
          ? "before:bg-gradient-to-r before:from-gray-80 before:to-transparent"
          : "before:bg-gradient-to-r before:from-gray-950 before:to-transparent"
      } after:absolute after:right-0 after:top-0 after:z-[2] after:h-full after:w-full md:after:w-[100px] ${
        theme === "light"
          ? "after:bg-gradient-to-l after:from-gray-80 after:to-transparent"
          : "after:bg-gradient-to-l after:from-gray-950 after:to-transparent"
      } transition-colors duration-300`}
    >
      <div className="w-full text-center mb-4 md:mb-8">
        <h2
          className={`text-xl md:text-[95px] font-bold ${
            theme === "light" ? "text-purple-900" : "text-white"
          } transition-colors duration-300 font-inter-tight`}
        >
          My Playground
        </h2>
      </div>

      {/* First row - moves left */}
      <div
        className="flex animate-scroll-left py-3 md:py-5 mb-4 md:mb-8"
        style={{ animationDuration: currentSpeed }}
      >
        {[...row1, ...row1, ...row1].map((tech, idx) =>
          renderTechItem(tech, idx)
        )}
      </div>

      {/* Second row - moves right */}
      <div
        className="flex animate-scroll-right py-3 md:py-5"
        style={{ animationDuration: currentSpeed }}
      >
        {[...row2, ...row2, ...row2].map((tech, idx) =>
          renderTechItem(tech, idx)
        )}
      </div>
    </div>
  );
};

export default TechMarquee;
