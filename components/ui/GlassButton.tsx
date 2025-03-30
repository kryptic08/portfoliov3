import React, { memo } from "react";
import { LucideIcon } from "lucide-react";
import clsx from "clsx";
import { useTheme } from "@/context/ThemeProvider";

export interface GlassButtonProps {
  text: string;
  onClick?: () => void;
  className?: string;
  size?: "sm" | "md" | "lg";
  startIcon?: LucideIcon;
  endIcon?: LucideIcon;
  iconPosition?: "start" | "end";
  variant?: "primary" | "secondary" | "accent";
  fullWidth?: boolean;
  disabled?: boolean;
}

const GlassButton: React.FC<GlassButtonProps> = ({
  text,
  onClick,
  className,
  size = "md",
  startIcon: StartIcon,
  endIcon: EndIcon,
  iconPosition = "start",
  variant = "primary",
  fullWidth = false,
  disabled = false,
}) => {
  const { theme } = useTheme();
  const isDark = theme === "dark";

  // Size values for icons
  const iconSize = size === "sm" ? 14 : size === "md" ? 16 : 20;

  const sizeClasses = {
    sm: "text-xs px-3 py-1.5 rounded-md",
    md: "text-sm px-4 py-2 rounded-lg",
    lg: "text-base px-6 py-3 rounded-xl",
  };

  // Background styles with enhanced glass effect
  const variantClasses = {
    primary: isDark
      ? "bg-white/10 hover:bg-white/15 text-white border border-white/20 hover:border-white/40"
      : "bg-black/15 hover:bg-black/20 text-white border border-white/30 hover:border-white/50",
    secondary: isDark
      ? "bg-black/10 hover:bg-black/15 text-white border border-gray-700/30 hover:border-gray-600/50"
      : "bg-gray-500/15 hover:bg-gray-500/20 text-white border border-gray-400/30 hover:border-gray-400/50",
    accent: isDark
      ? "bg-purple-900/20 hover:bg-purple-900/30 text-white border border-purple-500/30 hover:border-purple-400/50"
      : "bg-purple-700/25 hover:bg-purple-700/35 text-white border border-purple-400/40 hover:border-purple-300/60",
  };

  return (
    <button
      onClick={onClick}
      disabled={disabled}
      className={clsx(
        "relative transition-all duration-300 backdrop-blur-lg",
        "flex items-center justify-center gap-2",
        "shadow-lg hover:shadow-xl active:scale-95",
        "disabled:opacity-50 disabled:cursor-not-allowed disabled:active:scale-100",
        sizeClasses[size],
        variantClasses[variant],
        fullWidth ? "w-full" : "",
        className
      )}
    >
      {/* Simple shine effect */}
      <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/40 to-transparent skew-x-[15deg] animate-shine opacity-80 overflow-hidden rounded-[inherit]" />

      {/* Content with higher z-index */}
      <div className="relative z-10 flex items-center justify-center gap-2">
        {StartIcon && iconPosition === "start" && <StartIcon size={iconSize} />}
        <span>{text}</span>
        {EndIcon && iconPosition === "end" && <EndIcon size={iconSize} />}
      </div>
    </button>
  );
};

export default memo(GlassButton);
