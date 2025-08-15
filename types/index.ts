// src/types/index.ts

// Type for the daily forecast in the GoWeather API
export interface GoWeatherDailyForecast {
  day: string; // e.g., "1"
  temperature: string; // e.g., "29 °C"
  wind: string; // e.g., "8 km/h"
}

// Type for the overall GoWeather API response
export interface GoWeatherResponse {
  temperature: string; // e.g., "+34 °C"
  wind: string; // e.g., "16 km/h"
  description: string; // e.g., "Sunny"
  forecast: GoWeatherDailyForecast[];
}