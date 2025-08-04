"use client";
import React, { createContext, useContext, useState, ReactNode } from "react";

// Define the shape of the context value
interface LottieContextType {
  theme: "light" | "dark";
  setTheme: (theme: "light" | "dark") => void;
  startLottie: boolean;
  setStartLottie: (start: boolean) => void;
  introComplete: boolean;
  setIntroComplete: (complete: boolean) => void;
  scrollableHeight: number;
  setScrollableHeight: (height: number) => void;
}

// Create the context
const LottieContext = createContext<LottieContextType | undefined>(undefined);

// Provider component
export const LottieProvider = ({ children }: { children: ReactNode }) => {
  const [theme, setTheme] = useState<"light" | "dark">("light");
  const [startLottie, setStartLottie] = useState(false);
  const [introComplete, setIntroComplete] = useState(false);
  const [scrollableHeight, setScrollableHeight] = useState(0);

  return (
    <LottieContext.Provider
      value={{
        theme,
        setTheme,
        startLottie,
        setStartLottie,
        introComplete,
        setIntroComplete,
        scrollableHeight,
        setScrollableHeight,
      }}
    >
      {children}
    </LottieContext.Provider>
  );
};

// Custom hook for consuming context
export const useLottie = () => {
  const context = useContext(LottieContext);
  if (!context) {
    throw new Error("useLottie must be used within a LottieProvider");
  }
  return context;
};

export default LottieProvider;
