"use client";

import React from "react";
import { GlowingEffect } from "@/components/ui/glowing-effect";
import { Sparkles, MapPin, Cpu, Pin, PenTool } from "lucide-react";
import { useTheme } from "@/context/ThemeProvider";

interface GridItemProps {
  area: string;
  icon?: React.ReactNode;
  title: string;
  description: React.ReactNode;
  image?: {
    src: string;
    alt: string;
    width?: number;
    height?: number;
  };
}

const GridItem = ({ area, icon, title, description, image }: GridItemProps) => {
  const { theme } = useTheme();

  // Create themed icon with proper color for both light and dark modes
  const themedIcon = icon
    ? React.cloneElement(icon as React.ReactElement, {
        className: `h-5 w-5 ${theme === "light" ? "text-white" : "text-white"}`,
      })
    : null;

  return (
    <li className={`min-h-[12rem] sm:min-h-[14rem] list-none ${area}`}>
      <div
        className={`relative h-full rounded-xl ${
          theme === "light" ? "border-gray-300" : "border"
        } p-1.5 sm:rounded-2.5xl sm:p-2 md:rounded-3xl md:p-3 transition-colors duration-300`}
      >
        {/* Make sure the image is positioned properly and visible */}
        <div className="absolute inset-0 overflow-hidden rounded-lg sm:rounded-xl md:rounded-2xl z-0">
          {image && (
            <img
              src={image.src}
              alt={image.alt}
              className="w-full h-full object-cover object-center"
              loading="lazy"
            />
          )}
          {/* Almost transparent overlay in light mode for better image visibility */}
          <div
            className={`absolute inset-0 ${
              theme === "light" ? "bg-white/5" : "bg-black/30"
            } backdrop-blur-[1px]`}
          ></div>
        </div>

        {/* Apply GlowingEffect with proper z-index, but don't pass the icon */}
        <GlowingEffect
          blur={0}
          borderWidth={3}
          spread={60}
          glow={true}
          disabled={false}
          proximity={80}
          inactiveZone={0.01}
          image={image}
        />

        {/* Position the icon at the top right with higher z-index */}
        {themedIcon && (
          <div className="absolute top-3 right-3 z-30">
            <div
              className={`p-3 ${
                theme === "light" ? "bg-purple-600/65" : "bg-gray-800/65"
              } rounded-sm`}
            >
              {themedIcon}
            </div>
          </div>
        )}

        {/* Overlay content with higher z-index and dark background for better readability in light mode */}
        <div
          className={`relative flex h-full flex-col justify-between gap-3 sm:gap-6 overflow-hidden rounded-lg sm:rounded-xl ${
            theme === "light"
              ? "border-gray-200 bg-black/50 shadow-lg" // Changed to dark background with 50% opacity
              : "border-0.75 bg-gray-900/40 dark:shadow-[0px_0px_27px_0px_#2D2D2D]"
          } p-4 sm:p-6 md:p-6 z-10 transition-colors duration-300`}
        >
          <div className="relative flex flex-1 flex-col justify-between gap-2 sm:gap-3">
            <div className="space-y-2 sm:space-y-3">
              {/* Add text shadow to improve readability over images */}
              <h3
                className={`pt-0.5 text-lg/[1.2rem] sm:text-xl/[1.375rem] font-semibold -tracking-4 md:text-2xl/[1.875rem] text-balance ${
                  theme === "light" ? "text-white" : "text-purple-300"
                } ${
                  theme === "light"
                    ? "drop-shadow-[0_1px_1px_rgba(0,0,0,0.7)]"
                    : "drop-shadow-[0_1px_1px_rgba(0,0,0,0.8)]"
                } transition-colors duration-300`}
              >
                {title}
              </h3>
              <h2
                className={`[&_b]:md:font-semibold [&_strong]:md:font-semibold text-xs/[1rem] sm:text-sm/[1.125rem] 
                md:text-base/[1.375rem] ${
                  theme === "light" ? "text-white" : "text-purple-300"
                } ${
                  theme === "light"
                    ? "drop-shadow-[0_1px_1px_rgba(0,0,0,0.7)]"
                    : "drop-shadow-[0_1px_1px_rgba(0,0,0,0.8)]"
                } transition-colors duration-300`}
              >
                {description}
              </h2>
            </div>
          </div>
        </div>
      </div>
    </li>
  );
};

export default function GlowingEffectDemoSecond() {
  return (
    <ul className="grid grid-cols-1 grid-rows-none gap-3 sm:gap-4 md:grid-cols-12 md:grid-rows-3 lg:gap-4 xl:max-h-[34rem] xl:grid-rows-2">
      <GridItem
        area="md:[grid-area:1/1/2/7] xl:[grid-area:1/1/2/5]"
        icon={<Sparkles />}
        image={{
          src: "/we.png",
          alt: "Image",
          width: 1040,
          height: 1040,
        }}
        title="Curious by nature"
        description="If I found it cool, I'll figure it how it works."
      />

      <GridItem
        area="md:[grid-area:1/7/2/13] xl:[grid-area:2/1/3/5]"
        icon={<Cpu />}
        image={{
          src: "/yuy.png",
          alt: "Tech Setup",
          width: 1548,
          height: 1548,
        }}
        title="I am a person who is obsessed with technology"
        description="Always looking, searching, and using new technologies."
      />

      <GridItem
        area="md:[grid-area:2/1/3/7] xl:[grid-area:1/5/3/8]"
        icon={<Pin />}
        image={{
          src: "/blue-home-desktop.png",
          alt: "Image",
          width: 1040,
          height: 1040,
        }}
        title="Always Learning, Always Growing"
        description="Never stop learning, always looking for new things to learn. Never let onself be stagnant to a comfort zone"
      />

      <GridItem
        area="md:[grid-area:2/7/3/13] xl:[grid-area:1/8/2/13]"
        icon={<PenTool />}
        image={{
          src: "/21.png",
          alt: "Image",
          width: 1040,
          height: 1040,
        }}
        title="I am also a designer, Graphic Design, Logo, animation and more"
        description="I feel like I have used all of the Adobe Apps"
      />

      <GridItem
        area="md:[grid-area:3/1/4/13] xl:[grid-area:2/8/3/13]"
        icon={<MapPin />}
        image={{
          src: "/anime-mayon-copy.png",
          alt: "Image",
          width: 1040,
          height: 1040,
        }}
        title="Born and raised in the Province of the Most Perfect Coned Volcano"
        description="Albay, Bicol Philippines."
      />
    </ul>
  );
}
