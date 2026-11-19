"use client";

import React from "react";
import { SplitTextReveal } from "@/components/ui/SplitTextReveal";

interface TextRevealProps {
  children: React.ReactNode;
  delay?: number;
  duration?: number;
  className?: string;
  threshold?: string;
}

const TextReveal: React.FC<TextRevealProps> = ({
  children,
  delay = 0,
  duration = 0.85,
  className = "",
}) => {
  return (
    <SplitTextReveal
      delay={delay}
      duration={duration}
      className={className}
      mode="lines"
      italicSafe={true}
      trigger="inView"
      once={false}
    >
      {children}
    </SplitTextReveal>
  );
};

export default TextReveal;
