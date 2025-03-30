import React, { memo } from "react";
import { LucideIcon } from "lucide-react";
import clsx from "clsx";
import { useTheme } from "@/context/ThemeProvider";

export type AnimationType = "rotate" | "oscillate" | "bounce" | "none";

export interface GlassIconProps {
  icon: LucideIcon;
  size?: number;
  className?: string;
  animation?: AnimationType;
  animationDuration?: number;
  variant?: "primary" | "secondary" | "accent";
  onClick?: () => void;
  disabled?: boolean;
  strokeWidth?: number;
}

const GlassIcon: React.FC<GlassIconProps> = ({
  icon: Icon,
  size = 24,
  className,
  animation = "none",
  animationDuration = 3,
  variant = "primary",
  onClick,
  disabled = false,
  strokeWidth = 1.5,
}) => {
  const { theme } = useTheme();
  const isDark = theme === "dark";

  // Animation classes
  const animationClasses = {
    rotate: `animate-spin`,
    oscillate: `animate-oscillate`,
    bounce: `animate-bounce`,
    none: "",
  };

  // Animation duration - custom style to control speed
  const durationStyle = {
    animationDuration: `${animationDuration}s`,
  };

  // Variant classes for the glass effect colors
  const variantColors = {
    primary: isDark
      ? { stroke: "rgba(255, 255, 255, 0.8)", fill: "rgba(255, 255, 255, 0.2)" }
      : { stroke: "rgba(255, 255, 255, 0.9)", fill: "rgba(0, 0, 0, 0.5)" },
    secondary: isDark
      ? { stroke: "rgba(180, 180, 180, 0.8)", fill: "rgba(100, 100, 100, 0.2)" }
      : { stroke: "rgba(120, 120, 120, 0.9)", fill: "rgba(80, 80, 80, 0.5)" },
    accent: isDark
      ? { stroke: "rgba(216, 180, 254, 0.9)", fill: "rgba(147, 51, 234, 0.3)" }
      : { stroke: "rgba(216, 180, 254, 0.9)", fill: "rgba(147, 51, 234, 0.5)" },
  };

  const selectedColor = variantColors[variant];

  return (
    <div
      className={clsx(
        "relative",
        "inline-flex items-center justify-center",
        animation !== "none" && animationClasses[animation],
        onClick && !disabled
          ? "cursor-pointer hover:scale-105 transition-transform duration-300"
          : "",
        disabled ? "opacity-50 cursor-not-allowed" : "",
        className
      )}
      onClick={!disabled ? onClick : undefined}
      style={animation !== "none" ? durationStyle : undefined}
    >
      {/* Apply filter to create glass effect */}
      <div className="absolute inset-0 blur-[2px] z-0 opacity-80">
        <Icon size={size * 1.1} color={selectedColor.fill} strokeWidth={0.5} />
      </div>

      {/* Main icon */}
      <div className="relative z-10">
        <Icon
          size={size}
          color={selectedColor.stroke}
          strokeWidth={strokeWidth}
          className="drop-shadow-md"
          style={{
            filter: `drop-shadow(0 0 2px ${selectedColor.stroke})`,
          }}
        />
      </div>
    </div>
  );
};

export default memo(GlassIcon);
