"use client";
import React from "react";
import { StickyCard002 } from "../ui/scroll-image";

const AboutSection = () => {
  return (
    <div className="relative h-fit w-full z-20 bg-gray-950">
      <StickyCard002
        cards={[
          {
            id: 1,
            video: "/wallpaper-parie.mp4",
          },
          {
            id: 2,
            image: "/anime-mayon-copy.png",
          },
          {
            id: 3,
            video: "https://video.kirbycope.com/videos/1756921513036_WTW.mp4",
          },
          {
            id: 4,
            video: "https://video.kirbycope.com/videos/TBR.mp4",
          },
          {
            id: 5,
            video: "https://video.kirbycope.com/videos/25s.mp4",
          },
        ]}
      />
    </div>
  );
};

export default AboutSection;
