"use client";
import React, { useEffect, useRef, useState } from "react";
import { useScroll } from "framer-motion";
import HeroSection from "./HeroSection";
import Drop from "./Drop";
import Universe from "./Universe";

const HeroDrop = () => {
  const heroDropRef = useRef<HTMLDivElement>(null);
  const { scrollYProgress } = useScroll({
    target: heroDropRef,
    offset: ["start start", "end start"],
  });
  const [showStillImage, setShowStillImage] = useState(true);

  useEffect(() => {
    const unsubscribe = scrollYProgress.on("change", (value) => {
      setShowStillImage(value < 0.28);
    });
    return () => unsubscribe();
  }, [scrollYProgress]);

  return (
    <>
      <div ref={heroDropRef} className="relative ">
        <HeroSection showStillImage={showStillImage} />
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
