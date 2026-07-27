"use client";
import React from "react";
import dynamic from "next/dynamic";
import { WavyBlock, WavyBlockItem } from "../ui/wavy-text-block";
import WhaleVideo from "../ui/whale";

const ChatHeads = dynamic(() => import("../ui/chatheads"), {
  ssr: false,
  loading: () => null,
});

const titles = [
  "The Best",
  "Frontend",
  "Backend",
  "Designer",
  "Animator",
  "Editor",
  "You Could",
  "Say -- I hope 😬",
];

const Universe = () => {
  return (
    <div className="relative inset-0 h-fit w-full overflow-hidden bg-gradient-to-b from-[#f5f5f5]/10 via-[#f5f5f5]/10 to-[#581c87] dark:bg-gradient-to-b dark:from-[#040813fa] dark:via-[#040813] dark:to-[#253d6c]">
      {/* Background Video */}

      <div className="absolute inset-0 w-full h-full pointer-events-none z-0">
        <WhaleVideo />
      </div>

      {/* Foreground Content */}
      <div className="relative z-10 flex flex-col md:flex-row justify-between items-center md:items-start w-full pr-4 md:pr-8 lg:pr-[15vw]">
        <WavyBlock className="relative z-10 flex flex-col pt-[5vh] lg:pt-[10vh] pb-[5vh] lg:pb-[10vh] justify-start items-center md:items-start gap-4 lg:gap-6 w-full md:w-[45%] lg:w-[40%] pl-0 lg:pl-10 text-center md:text-left">
          {titles.map((title, index) => (
            <WavyBlockItem key={title} index={index}>
              <h2 className="text-[clamp(2.5rem,6vw,50px)] lg:text-[clamp(2.5rem,8vw,50px)] dark:text-white text-black font-bold leading-none tracking-tighter uppercase whitespace-nowrap">
                {title}
              </h2>
            </WavyBlockItem>
          ))}
        </WavyBlock>

        <div className="relative pt-[2vh] lg:pt-[10vh] w-full md:w-[50%] lg:w-[45%] pb-8 lg:pb-0 z-20">
          <ChatHeads />
        </div>
      </div>
    </div>
  );
};

export default Universe;
