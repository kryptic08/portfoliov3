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

  const cachedEntry = weatherCache.get(city);
  if (cachedEntry && (Date.now() - cachedEntry.timestamp < CACHE_DURATION_MS)) {
    return NextResponse.json(cachedEntry.data, {
      headers: {
        'Cache-Control': 'public, s-maxage=600, stale-while-revalidate=1800',
      },
    });
  }

  try {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 4500);
    let response: Response;
    try {
      response = await fetch(
        `https://wttr.in/${encodeURIComponent(city)}?format=j1`,
        { signal: controller.signal }
      );
    } finally {
      clearTimeout(timeoutId);
    }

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

    weatherCache.set(city, { data: formattedData, timestamp: Date.now() });

    return NextResponse.json(formattedData, {
      headers: {
        'Cache-Control': 'public, s-maxage=600, stale-while-revalidate=1800',
      },
    });
  } catch (error: any) {
    console.error('Error fetching weather:', error);
    return NextResponse.json({ error: 'Internal server error while fetching weather.' }, { status: 500 });
  }
}
