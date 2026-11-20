"use client";

import React, { createContext, useContext, useEffect, useRef, useState } from "react";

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
  const hasAppliedInitialRef = useRef(false);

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

    const isUserToggle = hasAppliedInitialRef.current;
    hasAppliedInitialRef.current = true;

    if (isUserToggle) {
      setIsTransitioning(true);
      document.documentElement.classList.add("theme-changing");
    }

    document.documentElement.setAttribute("data-theme", theme);
    document.documentElement.classList.remove("light", "dark");
    document.documentElement.classList.add(theme);
    localStorage.setItem("theme", theme);

    // Force re-application of unified #001427 / cloud-white background color
    if (theme === "light") {
      document.documentElement.style.backgroundColor = "#F4F7FA";
      document.documentElement.style.color = "#001427";
      document.body.style.backgroundColor = "#F4F7FA";
      document.body.style.color = "#001427";
    } else {
      document.documentElement.style.backgroundColor = "#001427";
      document.documentElement.style.color = "#F5F7FA";
      document.body.style.backgroundColor = "#001427";
      document.body.style.color = "#F5F7FA";
    }

    if (!isUserToggle) return;

    const cleanup = setTimeout(() => {
      document.documentElement.classList.remove("theme-changing");
      setIsTransitioning(false);
    }, 300);

    return () => {
      clearTimeout(cleanup);
      document.documentElement.classList.remove("theme-changing");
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
