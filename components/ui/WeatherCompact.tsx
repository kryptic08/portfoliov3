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
} from "lucide-react";

// Lightweight local types
type ForecastItem = {
  day: string;
  temperature: string;
  description?: string;
};

type GoWeatherResponse = {
  temperature?: string;
  description?: string;
  forecast?: ForecastItem[];
};

import GlassSurface from "./glass-surface";
import { useTheme } from "@/context/ThemeProvider";
import { motion, AnimatePresence } from "framer-motion";

interface WeatherCompactProps {
  city: string;
}

const WeatherCompact: React.FC<WeatherCompactProps> = ({ city }) => {
  const { theme } = useTheme();
  const [weather, setWeather] = useState<GoWeatherResponse | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let mounted = true;

    const fetchWeather = async () => {
      try {
        setLoading(true);
        setError(null);

        const response = await fetch(`http://goweather.xyz/weather/${city}`);
        if (!response.ok) {
          throw new Error(`HTTP error! status: ${response.status}`);
        }
        const data: GoWeatherResponse = await response.json();
        if (
          !data.temperature &&
          (!data.forecast || data.forecast.length === 0)
        ) {
          throw new Error(`Weather data for "${city}" is not available.`);
        }
        if (mounted) setWeather(data);
      } catch (err: any) {
        console.error("Failed to fetch weather:", err);
        if (mounted) {
          setWeather(null);
          setError(err?.message || "Unable to load weather");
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

  const getWeatherIcon = (description = "") => {
    const desc = description.toLowerCase();
    if (desc.includes("rain") || desc.includes("shower"))
      return <CloudRain className="h-3 w-3 text-blue-400" />;
    if (desc.includes("snow"))
      return <CloudSnow className="h-3 w-3 text-blue-200" />;
    if (desc.includes("cloud"))
      return <Cloud className="h-3 w-3 text-gray-400" />;
    return <Sun className="h-3 w-3 text-yellow-400" />;
  };

  const getTemperature = (tempString?: string) => {
    if (!tempString) return "N/A";
    return tempString.trim() !== "" ? tempString : "N/A";
  };

  // Theme helpers
  const textPrimary = theme === "light" ? "text-gray-800" : "text-white";
  const textMuted = theme === "light" ? "text-gray-600" : "text-gray-300";
  const subtleBg = theme === "light" ? "bg-white/6" : "bg-black/20";
  const borderColor =
    theme === "light" ? "border-gray-200/40" : "border-gray-700/40";

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0, y: 6 }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0, y: 6 }}
        transition={{ duration: 0.25 }}
        className="w-full max-w-[360px] sm:max-w-[480px]"
      >
        <GlassSurface
          width="full"
          height="auto"
          borderRadius={9999} // Long pill shape
          borderWidth={0.045}
          opacity={0.88}
          blur={10}
          backgroundOpacity={0.06}
          className={`p-3 ${subtleBg} border ${borderColor} flex items-center justify-between gap-2 sm:gap-3`}
        >
          {/* Left: main icon, city, and current temp */}
          <div className="flex flex-row items-center gap-2">
            {loading ? (
              <motion.div
                animate={{ rotate: 360 }}
                transition={{ repeat: Infinity, duration: 1.6, ease: "linear" }}
              >
                <Loader2 className="h-3 w-3 text-indigo-400" />
              </motion.div>
            ) : error ? (
              <AlertCircle className="h-3 w-3 text-red-400" />
            ) : (
              getWeatherIcon(weather?.description || "")
            )}
            <div className="flex flex-row items-left gap-1 min-w-0">
              <MapPin className={`h-3 w-3 ${textMuted}`} />
              <div className="flex-1 min-w-0">
                <div
                  className={`text-base font-semibold truncate ${textPrimary}`}
                >
                  {city}
                </div>
                <div className="flex flex-end items-right gap-1">
                  <Thermometer className={`h-3 w-3 ${textMuted}`} />
                  <div className={`text-lg font-extrabold ${textPrimary}`}>
                    {getTemperature(weather?.temperature)}
                  </div>
                  <div
                    className={`text-xs flex-col truncate hidden sm:block ${textMuted}`}
                  >
                    {weather?.description || "-"}
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Right: forecast in a vertical column (hidden on mobile) */}
          {!loading && !error && weather?.forecast?.length && (
            <div className="hidden sm:flex flex-col items-end gap-1">
              {weather.forecast.slice(0, 2).map((f, i) => (
                <motion.div
                  key={i}
                  initial={{ opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: i * 0.06 }}
                  className="flex items-center gap-1"
                >
                  <div className={`text-xs ${textMuted}`}>D{f.day}</div>
                  <div className={`text-xs font-semibold ${textPrimary}`}>
                    {getTemperature(f.temperature)}
                  </div>
                  {getWeatherIcon(f.description || "")}
                </motion.div>
              ))}
            </div>
          )}
        </GlassSurface>
      </motion.div>
    </AnimatePresence>
  );
};

export default WeatherCompact;
