import { NextResponse } from 'next/server';

export const runtime = 'edge';

// In-memory cache for development environment
const weatherCache = new Map<string, { data: any; timestamp: number }>();
const CACHE_DURATION_MS = 10 * 60 * 1000; // 10 minutes

export async function GET(
  request: Request,
  { params }: { params: { city: string } }
) {
  const city = params.city;
  if (!city) {
    return NextResponse.json({ error: 'City is required' }, { status: 400 });
  }

  // --- Caching logic for development ---
  if (process.env.NODE_ENV === 'development') {
    const cachedEntry = weatherCache.get(city);
    if (cachedEntry && (Date.now() - cachedEntry.timestamp < CACHE_DURATION_MS)) {
      console.log(`[Weather Cache] HIT for "${city}"`);
      return NextResponse.json(cachedEntry.data);
    }
    console.log(`[Weather Cache] MISS for "${city}"`);
  }
  // --- End of caching logic ---

  try {
    const response = await fetch(`https://wttr.in/${encodeURIComponent(city)}?format=j1`);

    if (!response.ok) {
      let errorBody = 'Failed to fetch weather data.';
      try {
        errorBody = await response.text();
      } catch (e) {
        // ignore
      }
      console.error(`wttr.in API error for city "${city}": ${response.status} ${response.statusText}`, errorBody);
      return NextResponse.json({ error: `Weather service returned an error: ${response.status}` }, { status: response.status });
    }

    const wttrData = await response.json();

    if (!wttrData || !wttrData.current_condition || wttrData.current_condition.length === 0) {
        return NextResponse.json({ error: `Weather data for "${city}" is not available.` }, { status: 404 });
    }

    const current = wttrData.current_condition[0];
    const forecast = wttrData.weather.slice(0, 2).map((dayData: any) => ({
        day: dayData.date,
        temperature: `${dayData.maxtempC}°C / ${dayData.mintempC}°C`,
        wind: `${dayData.hourly[0]?.windspeedKmph || 'N/A'} km/h`,
    }));

    const formattedData = {
        temperature: `${current.temp_C}°C`,
        wind: `${current.windspeedKmph} km/h`,
        description: current.weatherDesc[0]?.value || 'N/A',
        forecast: forecast,
    };

    // If in development, store the new data in the cache
    if (process.env.NODE_ENV === 'development') {
      weatherCache.set(city, { data: formattedData, timestamp: Date.now() });
    }

    return NextResponse.json(formattedData);
  } catch (error: any) {
    console.error('Error fetching weather:', error);
    return NextResponse.json({ error: 'Internal server error while fetching weather.' }, { status: 500 });
  }
}
