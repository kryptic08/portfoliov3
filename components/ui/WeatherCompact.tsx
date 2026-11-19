"use client";

import React, { useState, useEffect } from "react";
import {
  Cloud,
  Sun,
  CloudRain,
  CloudSnow,
  MapPin,
  Thermometer,
  Loader2,
  AlertCircle,
  Wind,
} from "lucide-react";
import { cn } from "@/lib/utils";
// Recreate the same slide spring used in navbar-menu-glass
const slideSpring = { type: "spring", stiffness: 400, damping: 32, mass: 1 };
import { useTheme } from "@/context/ThemeProvider";
import { motion, AnimatePresence } from "framer-motion";

// Types match the new API route response
type ForecastItem = {
  day: string;
  temperature: string;
  wind: string;
};

type WeatherData = {
  temperature: string;
  wind: string;
  description: string;
  forecast: ForecastItem[];
  isFromCache?: boolean;
};

interface WeatherCompactProps {
  city: string;
}

const WeatherCompact: React.FC<WeatherCompactProps> = ({ city }) => {
  const { theme } = useTheme();
  const [weather, setWeather] = useState<WeatherData | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let mounted = true;
    const fetchWeather = async () => {
      try {
        setLoading(true);
        setError(null);
        const response = await fetch(`/api/weather/${city}`);
        if (!response.ok) {
          const errorData = await response.json().catch(() => ({
            error: "failed to get the weather data, look outside.",
          }));
          throw new Error(
            errorData.error || "failed to get the weather data, look outside.",
          );
        }
        const data: WeatherData = await response.json();
        if (mounted) setWeather(data);
      } catch (err: any) {
        console.error("Failed to fetch weather:", err);
        if (mounted) {
          setWeather(null);
          setError(
            err?.message || "failed to get the weather data, look outside.",
          );
        }
      } finally {
        if (mounted) setLoading(false);
      }
    };
    const timer = setTimeout(fetchWeather, 2500);
    return () => {
      mounted = false;
      clearTimeout(timer);
    };
  }, [city]);

  const getWeatherIcon = (description = "", size = "h-8 w-8") => {
    const desc = description.toLowerCase();
    if (desc.includes("rain") || desc.includes("shower"))
      return <CloudRain className={`${size} text-blue-400`} />;
    if (desc.includes("snow"))
      return <CloudSnow className={`${size} text-blue-200`} />;
    if (desc.includes("cloud") || desc.includes("partly cloudy"))
      return <Cloud className={`${size} text-gray-400`} />;
    return <Sun className={`${size} text-yellow-400`} />;
  };

  const getTemperature = (tempString?: string) => {
    if (!tempString || !tempString.trim() || tempString.includes("N/A")) {
      return "N/A";
    }
    return tempString;
  };

  const formatDate = (dateString: string) => {
    const [year, month, day] = dateString.split("-");
    return `${year.substring(2)}-${month}-${day}`;
  };

  const textPrimary = theme === "light" ? "text-[#001427]" : "text-[#F5F7FA]";
  const textMuted = theme === "light" ? "text-[#4A5E75]" : "text-[#8FA3B8]";
  const chassisClass =
    theme === "light"
      ? "bg-white/95 backdrop-blur-xl border border-[#001427]/10"
      : "bg-[#061D33]/90 backdrop-blur-xl border border-white/10";

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0, y: 10 }}
        transition={{ duration: 0.3 }}
        className="w-full max-w-[460px] sm:max-w-[min(32rem,calc(100vw-3rem))] font-inter-tight font-semibold" // Longer, with new font
      >
        <motion.div
          layout
          transition={slideSpring}
          className={cn(
            "relative flex items-center justify-between gap-3 w-full rounded-full transition-all duration-300 mx-auto pointer-events-auto min-h-[58px] sm:h-[64px] px-4 py-2 sm:px-6 sm:py-0",
            chassisClass,
          )}
        >
          {/* Main weather info */}
          <div className="flex min-w-0 flex-grow items-center gap-2">
            <div className="flex-shrink-0">
              {loading ? (
                <motion.div
                  animate={{ rotate: 360 }}
                  transition={{
                    repeat: Infinity,
                    duration: 1.5,
                    ease: "linear",
                  }}
                >
                  <Loader2 className={`h-6 w-6 sm:h-7 sm:w-7 ${textMuted}`} />
                </motion.div>
              ) : error ? (
                <AlertCircle className="h-6 w-6 sm:h-7 sm:w-7 text-red-400" />
              ) : (
                getWeatherIcon(weather?.description, "h-6 w-6 sm:h-7 sm:w-7")
              )}
            </div>
            <MapPin className={`h-4 w-4 sm:h-5 sm:w-5 flex-shrink-0 ${textMuted}`} />
            <div className="flex min-w-0 flex-col">
              {" "}
              {/* This div will contain city, temp, and credits */}
              <div className="flex flex-wrap items-baseline gap-x-1.5 gap-y-0.5">
                <div className={`text-base sm:text-lg font-semibold italic ${textPrimary}`}>
                  {city}
                </div>
                {!loading && !error && (
                  <span
                    className={`text-base sm:text-lg font-semibold pr-1.5 sm:pr-3 ${textPrimary}`}
                  >
                    {getTemperature(weather?.temperature)}
                  </span>
                )}
                <span className={`text-xs truncate max-w-[96px] min-[400px]:max-w-[130px] sm:max-w-[175px] ${textMuted}`}>
                  {getTemperature(weather?.description)}
                </span>
              </div>
              <div className={`text-[9px] ${textMuted} -mt-0.5`}>
                {" "}
                {/* Credits moved here */}
                Weather Api by{" "}
                <a
                  href="https://wttr.in"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="underline"
                >
                  wttr.in
                </a>
              </div>
            </div>
          </div>

          {/* Separator and Forecast */}
          {!loading &&
            !error &&
            weather?.forecast &&
            weather.forecast.length > 0 && (
              <>
                <div
                  className={cn(
                    "hidden sm:block h-8 border-l pl-2",
                    theme === "light" ? "border-[#001427]/15" : "border-white/15",
                  )}
                ></div>
                <div className="hidden sm:flex justify-start text-left flex-col gap-2">
                  {weather.forecast.slice(0, 2).map((f, i) => (
                    <motion.div
                      key={i}
                      initial={{ opacity: 0, x: 10 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{ delay: 0.2 + i * 0.1 }}
                      className="flex items-center justify-end gap-1"
                    >
                      <span
                        className={`text-[10px] text-left font-medium ${textMuted}`}
                      >
                        {formatDate(f.day)}
                      </span>
                      <div className="flex items-center gap-1">
                        <Thermometer className={`h-3 w-3 ${textMuted}`} />
                        <span className={`text-xs ${textPrimary}`}>
                          {getTemperature(f.temperature)}
                        </span>
                      </div>
                    </motion.div>
                  ))}
                </div>
              </>
            )}
        </motion.div>
      </motion.div>
    </AnimatePresence>
  );
};

export default WeatherCompact;
