"use client";

import React, { createContext, useContext, useEffect, useState } from "react";

type Theme = "light" | "dark";

interface ThemeContextType {
  theme: Theme;
  toggleTheme: () => void;
  setTheme: (theme: Theme) => void;
}

const ThemeContext = createContext<ThemeContextType | undefined>(undefined);

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const [theme, setTheme] = useState<Theme>("dark");
  const [mounted, setMounted] = useState(false);
  const [isTransitioning, setIsTransitioning] = useState(false);

  // Initialize theme from localStorage and system preference on mount
  useEffect(() => {
    setMounted(true);

    const storedTheme = localStorage.getItem("theme") as Theme | null;

    if (storedTheme) {
      setTheme(storedTheme);
    } else {
      // Check system preference
      const systemPrefersDark = window.matchMedia(
        "(prefers-color-scheme: dark)"
      ).matches;
      setTheme(systemPrefersDark ? "dark" : "light");
    }
  }, []);

  // Update data-theme attribute and localStorage when theme changes
  useEffect(() => {
    if (!mounted) return;

    // Set transitioning state
    setIsTransitioning(true);

    // Add a style element for a fast cross-fade transition
    const styleEl = document.createElement("style");
    styleEl.textContent = `
      body, html {
        transition: background-color 0.25s ease-in-out, color 0.25s ease-in-out;
      }
      
      * {
        transition: background-color 0.25s ease-in-out, 
                    color 0.25s ease-in-out, 
                    border-color 0.25s ease-in-out, 
                    box-shadow 0.25s ease-in-out,
                    fill 0.25s ease-in-out,
                    stroke 0.25s ease-in-out !important;
      }
    `;
    document.head.appendChild(styleEl);

    // Apply theme changes directly - the CSS transitions will handle the fading
    document.documentElement.setAttribute("data-theme", theme);
    document.documentElement.classList.remove("light", "dark");
    document.documentElement.classList.add(theme);
    localStorage.setItem("theme", theme);

    // Force re-application of background color
    if (theme === "light") {
      document.body.classList.add("bg-gray-50");
      document.body.classList.remove("bg-gray-950");
    } else {
      document.body.classList.add("bg-gray-950");
      document.body.classList.remove("bg-gray-50");
    }

    // Clean up the transition styles after the transition completes
    const cleanup = setTimeout(() => {
      document.head.removeChild(styleEl);
      setIsTransitioning(false);
    }, 300); // Reduced cleanup time to match faster transition

    return () => {
      clearTimeout(cleanup);
      if (document.head.contains(styleEl)) {
        document.head.removeChild(styleEl);
      }
    };
  }, [theme, mounted]);

  const toggleTheme = () => {
    // Prevent multiple rapid toggles during transition
    if (!isTransitioning) {
      setTheme(theme === "dark" ? "light" : "dark");
    }
  };

  // Provide a default value for server-side rendering
  const value = {
    theme,
    toggleTheme,
    setTheme,
  };

  return (
    <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>
  );
}

// Custom hook to use the theme context
export function useTheme() {
  const context = useContext(ThemeContext);

  // During server-side rendering, provide a default context
  if (context === undefined && typeof window === "undefined") {
    return { theme: "dark", toggleTheme: () => {}, setTheme: () => {} };
  }

  if (context === undefined) {
    throw new Error("useTheme must be used within a ThemeProvider");
  }

  return context;
}
