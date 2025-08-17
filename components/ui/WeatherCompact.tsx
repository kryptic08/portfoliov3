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
import GlassSurface from "./glass-surface";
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
            errorData.error || "failed to get the weather data, look outside."
          );
        }
        const data: WeatherData = await response.json();
        if (mounted) setWeather(data);
      } catch (err: any) {
        console.error("Failed to fetch weather:", err);
        if (mounted) {
          setWeather(null);
          setError(
            err?.message || "failed to get the weather data, look outside."
          );
        }
      } finally {
        if (mounted) setLoading(false);
      }
    };
    fetchWeather();
    return () => {
      mounted = false;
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

  const textPrimary = theme === "light" ? "text-gray-800" : "text-white";
  const textMuted = theme === "light" ? "text-gray-600" : "text-gray-400";
  const subtleBg = theme === "light" ? "bg-black/20" : "bg-black/20";
  const borderColor =
    theme === "light" ? "border-gray-700/40" : "border-gray-700/40";

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0, y: 10 }}
        transition={{ duration: 0.3 }}
        className="w-full max-w-lg font-inter-tight font-semibold" // Longer, with new font
      >
        <GlassSurface
          width="full"
          height="full"
          borderRadius={40} // Pill shape
          borderWidth={1}
          opacity={0.88}
          blur={12}
          backgroundOpacity={0.1}
          blueOffset={1}
          redOffset={1}
          greenOffset={1}
          className={`p-2 border ${borderColor} ${subtleBg} flex items-center justify-between gap-4`}
        >
          {/* Main weather info */}
          <div className="flex flex-grow items-center gap-1">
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
                  <Loader2 className={`h-7 w-7 ${textMuted}`} />
                </motion.div>
              ) : error ? (
                <AlertCircle className="h-7 w-7 text-red-400" />
              ) : (
                getWeatherIcon(weather?.description, "h-7 w-7")
              )}
            </div>
            <MapPin className={`h-5 w-5 ${textMuted}`} />
            <div className="flex flex-col">
              {" "}
              {/* This div will contain city, temp, and credits */}
              <div className="flex items-baseline gap-1">
                <div className={`text-xl text-yellow-500 font-bold italic`}>
                  {city}
                  <span className={`font-light text-lg ${textMuted}`}> |</span>
                </div>
                {!loading && !error && (
                  <span className={`text-xl font-bold pr-10 ${textPrimary}`}>
                    {getTemperature(weather?.temperature)}
                  </span>
                )}
                <span className={`text-xs ${textMuted}`}>
                  {" "}
                  {getTemperature(weather?.description)}
                </span>
              </div>
              <div className={`text-[9px] ${textMuted} -mt-1`}>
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
                <div className="h-8 border-l pl-2 border-white/20"></div>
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
        </GlassSurface>
      </motion.div>
    </AnimatePresence>
  );
};

export default WeatherCompact;
