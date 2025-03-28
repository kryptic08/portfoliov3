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
        "relative py-2 text-sm font-medium transition-all duration-200 rounded-lg",
        "focus:outline-none focus:ring-2",
        isDark ? "focus:ring-white/20" : "focus:ring-blue-500/30",
        orientation === "vertical" ? "w-full justify-start" : "flex-shrink-0",
        collapsed ? "px-2 justify-center" : "px-4",
        isActive
          ? isDark
            ? "bg-white text-gray-900 shadow-lg"
            : "bg-white text-gray-900 shadow-sm border border-gray-200"
          : isDark
          ? "bg-gray-900 text-gray-300 hover:bg-gray-950"
          : "bg-gray-100 text-gray-700 hover:bg-gray-200 border border-gray-200/50",
        isPressed &&
          (isDark ? "scale-[0.98] bg-gray-800" : "scale-[0.98] bg-gray-200"),
        category.longPressActive &&
          (isDark ? "bg-blue-900/20" : "bg-blue-100 border-blue-300")
      )}
    >
      {/* Button content */}
      <div
        className={cn(
          "flex items-center",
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
            collapsed ? "mr-0" : "mr-3",
            isDark ? "text-gray-300" : "text-gray-700",
            isActive && "text-gray-900"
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
          className={cn(
            "absolute bottom-0 left-0 h-1 rounded-lg",
            isDark ? "bg-blue-600" : "bg-blue-500"
          )}
          transition={{ duration: 0.1 }}
        />
      )}

      {/* Active state animation */}
      {isActive && (
        <motion.div
          layoutId={`activeNavBubble-${orientation}`}
          className={cn(
            "absolute inset-0 rounded-lg",
            isDark ? "bg-white" : "bg-white border border-gray-300/30"
          )}
          style={{ zIndex: -1 }}
          transition={{ type: "spring", duration: 0.6 }}
        />
      )}
    </button>
  );
}
