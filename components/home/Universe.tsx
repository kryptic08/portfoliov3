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
    <div className="relative inset-0 h-fit w-full bg-gradient-to-b from-[#f5f5f5]/10 via-[#f5f5f5]/10 to-[#581c87] dark:bg-gradient-to-b dark:from-[#040813fa] dark:via-[#040813] dark:to-[#253d6c]">
      <div className="flex flex-col lg:flex-row justify-between w-full pr-4 lg:pr-[15vw]">
        <WavyBlock className="flex flex-col pt-[5vh] lg:pt-[10vh] pb-[5vh] lg:pb-[10vh] justify-start items-center lg:items-start gap-4 lg:gap-6 w-full lg:w-[40%] pl-0 lg:pl-10 text-center lg:text-left">
          {titles.map((title, index) => (
            <WavyBlockItem key={title} index={index}>
              <h2 className="text-[clamp(2.5rem,8vw,50px)] dark:text-white text-black font-bold leading-none tracking-tighter uppercase whitespace-nowrap">
                {title}
              </h2>
            </WavyBlockItem>
          ))}
        </WavyBlock>

        <div className="relative  pt-[2vh] lg:pt-[10vh] w-full lg:w-[45%]">
          <ChatHeads />
        </div>
      </div>

            <div>
              <WhaleVideo />
              </div>

    </div>
  );
};

export default Universe;
