import React, { useEffect, CSSProperties } from "react";
import { IconType } from "react-icons";
import { useTheme } from "@/context/ThemeProvider";

interface GlassNotificationProps {
  text: string;
  icon?: IconType;
  duration?: number;
  onClose?: () => void;
  position?:
    | "top-right"
    | "top-left"
    | "bottom-right"
    | "bottom-left"
    | "center-right"
    | "center-left";
  style?: CSSProperties;
}

export const GlassNotification: React.FC<GlassNotificationProps> = ({
  text,
  icon: Icon,
  duration = 1000,
  onClose,
  position = "top-right",
  style,
}) => {
  const { theme } = useTheme();

  useEffect(() => {
    if (duration && onClose) {
      const timer = setTimeout(onClose, duration);
      return () => clearTimeout(timer);
    }
  }, [duration, onClose]);

  // Map position prop to actual CSS classes
  const positionClasses = {
    "top-right": "top-5 right-5",
    "top-left": "top-5 left-5",
    "bottom-right": "bottom-5 right-5",
    "bottom-left": "bottom-5 left-5",
    "center-right": "top-1/2 -translate-y-1/2 right-5",
    "center-left": "top-1/2 -translate-y-1/2 left-5",
  };

  return (
    <div
      className={`
        fixed ${positionClasses[position]} 
        p-4 sm:p-6
        rounded-xl
        ${
          theme === "light"
            ? "bg-white/10 border-white/20 text-purple-900"
            : "bg-black/10 border-white/10 text-white"
        }
        backdrop-blur-md
        border
        shadow-lg
        flex items-center gap-3
        z-[1000]
        max-w-[90vw]
        animate-rubberBand
        transition-colors duration-300
      `}
      style={style}
    >
      {Icon && (
        <div className="text-xl flex items-center">
          <Icon />
        </div>
      )}
      <p className="text-sm sm:text-base font-medium">{text}</p>
    </div>
  );
};
