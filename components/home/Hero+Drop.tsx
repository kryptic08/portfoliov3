"use client";
import React from "react";
import HeroSection from "./HeroSection";
import Drop from "./Drop";
import Universe from "./Universe";

const HeroDrop = () => {
  return (
    <>
      <div className="relative ">
        <HeroSection />
        <img
          src="/Sky/Transi.webp"
          alt="skytrans"
          className="absolute left-0 w-full object-cover pointer-events-none z-50 scale-150 sm:scale-125 md:scale-100 translate-y-[-100px] sm:translate-y-[-250px] md:translate-y-[-400px] lg:translate-y-[-495px]"
        />
        <Drop />
      </div>
      <div className="relative">
        <Universe />
      </div>
    </>
  );
};

export default HeroDrop;
