"use client";
import React from "react";
import { StickyCard002 } from "../ui/scroll-image";
import FlowingMenu from "../FloatingMenu";

const demoItems = [
  { link: '#', text: 'Bicol', image: '/anime-mayon-copy.png' },
  { link: '#', text: 'Programmer', image: '/21.png' },
  { link: '#', text: 'Designer', image: 'blue-home-desktop.png' },
  { link: '#', text: 'Motion Design', image: 'https://picsum.photos/600/400?random=4' }
];

const AboutSection = () => {
  return (
    <div className="relative h-fit w-full z-20 bg-gray-950">
     <FlowingMenu
     items={demoItems}
     speed={15}
     textColor="#ffffff"
     bgColor="#030712"
     marqueeBgColor="#ffffff"
     marqueeTextColor="#120F17"
     borderColor="#ffffff"
     
     />



    </div>
  );
};

export default AboutSection;
