"use client";

import React from "react";
import { GlowingEffect } from "@/components/ui/glowing-effect";
import { Sparkles, MapPin, Cpu, Pin, PenTool } from "lucide-react";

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
  return (
    <li className={`min-h-[12rem] sm:min-h-[14rem] list-none ${area}`}>
      <div className="relative h-full rounded-xl border p-1.5 sm:rounded-2.5xl sm:p-2 md:rounded-3xl md:p-3">
        <GlowingEffect
          blur={0}
          borderWidth={3}
          spread={60}
          glow={true}
          disabled={false}
          proximity={80}
          inactiveZone={0.01}
          icon={icon}
          image={image}
        />
        <div className="relative flex h-full flex-col justify-between gap-3 sm:gap-6 overflow-hidden rounded-lg sm:rounded-xl border-0.75 p-4 sm:p-6 dark:shadow-[0px_0px_27px_0px_#2D2D2D] md:p-6 z-20">
          <div className="relative flex flex-1 flex-col justify-between gap-2 sm:gap-3">
            <div className="space-y-2 sm:space-y-3">
              <h3 className="pt-0.5 text-lg/[1.2rem] sm:text-xl/[1.375rem] font-semibold -tracking-4 md:text-2xl/[1.875rem] text-balance text-white">
                {title}
              </h3>
              <h2
                className="[&_b]:md:font-semibold [&_strong]:md:font-semibold text-xs/[1rem] sm:text-sm/[1.125rem] 
              md:text-base/[1.375rem] text-white"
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
        icon={<Sparkles className="h-4 w-4 text-white" />}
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
        icon={<Cpu className="h-4 w-4 text-white" />}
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
        icon={<Pin className="h-4 w-4 text-white" />}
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
        icon={<PenTool className="h-4 w-4 text-white" />}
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
        icon={<MapPin className="h-4 w-4 text-white" />}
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
