"use client";
import React, { useEffect, useState, useRef, useCallback } from "react";
import { motion } from "framer-motion";
import { cn } from "@/lib/utils";
import { Palette, Code, Film } from "lucide-react";
import { useTheme } from "@/context/ThemeProvider";

export type NavCategory = {
  id: string;
  label: string;
  icon: React.ReactNode;
  onLongPressStart?: () => void;
  onLongPressEnd?: () => void;
  onLongPressProgress?: (progress: number) => void; // Add this property
  longPressActive?: boolean;
  longPressProgress?: number;
};

interface NavBarProps {
  categories: NavCategory[];
  selectedCategory: string;
  onCategoryChange: (categoryId: string) => void;
  orientation?: "horizontal" | "vertical";
  className?: string;
  collapsed?: boolean;
}

export default function NavBar({
  categories,
  selectedCategory,
  onCategoryChange,
  orientation = "horizontal",
  className,
  collapsed = false,
}: NavBarProps) {
  return (
    <div
      className={cn(
        "flex",
        orientation === "horizontal"
          ? "flex-row items-center space-x-1"
          : "flex-col space-y-1",
        className
      )}
    >
      {categories.map((category) => (
        <NavButton
          key={category.id}
          category={category}
          isActive={selectedCategory === category.id}
          onClick={() => onCategoryChange(category.id)}
          orientation={orientation}
          collapsed={collapsed}
        />
      ))}
    </div>
  );
}

interface NavButtonProps {
  category: NavCategory;
  isActive: boolean;
  onClick: () => void;
  orientation?: "horizontal" | "vertical";
  collapsed?: boolean;
}

function NavButton({
  category,
  isActive,
  onClick,
  orientation = "horizontal",
  collapsed = false,
}: NavButtonProps) {
  const { theme } = useTheme();
  const isDark = theme === "dark";
  const [isPressed, setIsPressed] = useState(false);
  const pressTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  const pressStartTimeRef = useRef<number>(0);
  const lastClickTimeRef = useRef<number>(0);

  // Clear existing timeouts to avoid memory leaks
  const clearPressTimeout = useCallback(() => {
    if (pressTimeoutRef.current) {
      clearInterval(pressTimeoutRef.current);
      pressTimeoutRef.current = null;
    }
  }, []);

  // Handle press start with both mouse and touch events
  const startPress = useCallback(
    (e: React.MouseEvent | React.TouchEvent) => {
      // Prevent default only for touch events to avoid issues with scrolling
      if (e.type === "touchstart") {
        e.preventDefault();
      }

      setIsPressed(true);
      pressStartTimeRef.current = Date.now();

      clearPressTimeout();
      pressTimeoutRef.current = setInterval(() => {
        const elapsedTime = Date.now() - pressStartTimeRef.current;

        if (elapsedTime >= 5000) {
          setIsPressed(false);
          clearPressTimeout();
          // Call the long press handler to show login form
          category.onLongPressStart?.();
        } else {
          // Update progress through the parent component
          if (category.onLongPressProgress) {
            category.onLongPressProgress(
              Math.min((elapsedTime / 5000) * 100, 100)
            );
          }
        }
      }, 50); // Update every 50ms for smoother progress
    },
    [category, clearPressTimeout]
  );

  // Handle press end
  const endPress = useCallback(() => {
    clearPressTimeout();
    category.onLongPressEnd?.();
  }, [category, clearPressTimeout]);

  // Clean up on unmount
  useEffect(() => {
    return () => {
      clearPressTimeout();
    };
  }, [clearPressTimeout]);

  // Handle click with debounce to avoid double triggers
  const handleClick = (e: React.MouseEvent) => {
    const now = Date.now();
    if (now - lastClickTimeRef.current < 300) {
      return; // Debounce clicks
    }
    lastClickTimeRef.current = now;

    if (!isPressed || Date.now() - pressStartTimeRef.current < 500) {
      onClick();
      setIsPressed(false);
    }
  };

  return (
    <button
      onMouseDown={startPress}
      onMouseUp={endPress}
      onMouseLeave={endPress}
      onTouchStart={startPress}
      onTouchEnd={() => {
        endPress();
        handleClick({} as React.MouseEvent);
      }}
      onTouchCancel={endPress}
      onClick={handleClick}
      className={cn(
        "relative py-2 text-xs font-inter-tight font-bold uppercase tracking-[0.12em] transition-all duration-200 rounded-[8px] cursor-pointer",
        "focus:outline-none focus-visible:ring-2 focus-visible:ring-[#001427] dark:focus-visible:ring-white",
        orientation === "vertical" ? "w-full justify-start" : "flex-shrink-0",
        collapsed ? "px-2.5 justify-center" : "px-4",
        isActive
          ? isDark
            ? "bg-white text-[#001427] border border-transparent"
            : "bg-[#001427] text-white border border-transparent"
          : isDark
          ? "bg-[#001427] text-[#B8C7D6] hover:bg-[#0B2640] hover:text-white border border-white/10 hover:border-white/30"
          : "bg-[#F0F4F8] text-[#001427] hover:bg-[#E4ECF4] border border-[#001427]/10 hover:border-[#001427]/30",
        isPressed && "scale-[0.97]",
        category.longPressActive &&
          (isDark ? "ring-2 ring-white" : "ring-2 ring-[#001427]")
      )}
    >
      {/* Button content */}
      <div
        className={cn(
          "relative z-10 flex items-center",
          orientation === "vertical"
            ? collapsed
              ? "justify-center"
              : "justify-start w-full"
            : "",
          collapsed && "justify-center"
        )}
      >
        <span
          className={cn(
            collapsed ? "mr-0" : "mr-2",
            isActive
              ? isDark
                ? "text-[#001427]"
                : "text-white"
              : isDark
              ? "text-[#8FA3B8]"
              : "text-[#4A5E75]"
          )}
        >
          {category.icon}
        </span>
        {!collapsed && category.label}
      </div>

      {/* Progress indicator */}
      {isPressed && (
        <motion.div
          initial={{ width: 0 }}
          animate={{ width: `${category.longPressProgress || 0}%` }}
          className="absolute bottom-0 left-0 h-1 rounded-b-[8px] bg-[#001427] dark:bg-white"
          transition={{ duration: 0.1 }}
        />
      )}

      {/* Active state animation */}
      {isActive && (
        <motion.div
          layoutId={`activeNavBubble-${orientation}`}
          className={cn(
            "absolute inset-0 rounded-[8px]",
            isDark ? "bg-white" : "bg-[#001427]"
          )}
          style={{ zIndex: 0 }}
          transition={{ type: "spring", duration: 0.55 }}
        />
      )}
    </button>
  );
}
