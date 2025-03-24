"use client";
import React from "react";
import { motion } from "framer-motion";
import { cn } from "@/lib/utils";
import { Palette, Code, Film } from "lucide-react";

export type NavCategory = {
  id: string;
  label: string;
  icon: React.ReactNode;
};

interface NavBarProps {
  categories: NavCategory[];
  selectedCategory: string;
  onCategoryChange: (categoryId: string) => void;
  orientation?: "vertical" | "horizontal";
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
        "flex gap-2 py-3",
        orientation === "vertical" ? "flex-col" : "flex-wrap justify-center",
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
          collapsed={collapsed && orientation === "vertical"}
        />
      ))}
    </div>
  );
}

interface NavButtonProps {
  category: NavCategory;
  isActive: boolean;
  onClick: () => void;
  orientation?: "vertical" | "horizontal";
  collapsed?: boolean;
}

function NavButton({
  category,
  isActive,
  onClick,
  orientation = "horizontal",
  collapsed = false,
}: NavButtonProps) {
  return (
    <button
      onClick={onClick}
      className={cn(
        "relative px-4 py-2 rounded-full text-sm font-medium transition-all duration-200",
        "focus:outline-none focus:ring-2 focus:ring-white/20",
        orientation === "vertical" ? "w-full justify-start" : "flex-shrink-0",
        collapsed && "px-2 justify-center",
        isActive
          ? "bg-white text-gray-900 shadow-lg"
          : "bg-gray-900 text-gray-300 hover:bg-gray-950"
      )}
    >
      <div
        className={cn(
          "flex items-center",
          orientation === "vertical" ? "justify-start w-full" : "",
          collapsed && "justify-center"
        )}
      >
        <span className={collapsed ? "mr-0" : "mr-3"}>{category.icon}</span>
        {!collapsed && category.label}
      </div>
      {isActive && (
        <motion.div
          layoutId={`activeNavBubble-${orientation}`}
          className="absolute inset-0 bg-white rounded-full"
          style={{ zIndex: -1 }}
          transition={{ type: "spring", duration: 0.6 }}
        />
      )}
    </button>
  );
}
