"use client";
import React from "react";
import FlowingMenu from "../FloatingMenu";
import { useTheme } from "@/context/ThemeProvider";

const demoItems = [
  {
    link: "/",
    text: "Bicol",
    image: "/anime-mayon-copy.webp",
  },
  {
    link: "/certificates",
    text: "Programmer",
    image: "/21.webp",
  },
  {
    link: "/projects",
    text: "Designer",
    image: "/blue-home-desktop.webp",
  },
  {
    link: "/#tech-stack",
    text: "Motion Design",
    image: "/Sky/skyu.webp",
  },
];

const AboutSection = () => {
  const { theme } = useTheme();
  const isDark = theme === "dark";

  return (
    <section
      id="about"
      className="relative z-[32] h-fit w-full scroll-mt-24 transition-colors duration-500 mt-0 pt-16 sm:pt-24 lg:pt-28 pb-20 sm:pb-28 lg:pb-36"
      style={{ backgroundColor: isDark ? "#001427" : "#F4F7FA" }}
    >
      <div
        className="relative z-20 transition-colors duration-500"
        style={{ backgroundColor: isDark ? "#001427" : "#F4F7FA" }}
      >
        <FlowingMenu
          items={demoItems}
          speed={15}
          textColor={isDark ? "#F5F7FA" : "#001427"}
          bgColor={isDark ? "#001427" : "#F4F7FA"}
          marqueeBgColor={isDark ? "#F5F7FA" : "#001427"}
          marqueeTextColor={isDark ? "#001427" : "#FFFFFF"}
          borderColor={isDark ? "rgba(245,247,250,0.14)" : "rgba(0,20,39,0.14)"}
        />
      </div>
    </section>
  );
};

export default AboutSection;
