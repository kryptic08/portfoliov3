import { NextResponse } from 'next/server';

export const runtime = 'edge';

export async function GET(
  request: Request,
  { params }: { params: { city: string } }
) {
  const city = params.city;
  if (!city) {
    return NextResponse.json({ error: 'City is required' }, { status: 400 });
  }

  try {
    // goweather.xyz does not support https, so we call it via http from the server.
    const response = await fetch(`http://goweather.xyz/weather/${encodeURIComponent(city)}`, {
      headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/58.0.3029.110 Safari/537.36'
      }
    });

    if (!response.ok) {
      let errorBody = 'Failed to fetch weather data.';
      try {
        errorBody = await response.text();
      } catch (e) {
        // ignore
      }
      console.error(`goweather API error for city "${city}": ${response.status} ${response.statusText}`, errorBody);
      return NextResponse.json({ error: `Weather service returned an error: ${response.status}` }, { status: response.status });
    }

    const data = await response.json();

    if (!data.temperature && !data.wind && !data.description) {
        return NextResponse.json({ error: `Weather data for "${city}" is not available.` }, { status: 404 });
    }

    return NextResponse.json(data);
  } catch (error: any) {
    console.error('Error fetching weather:', error);
    return NextResponse.json({ error: 'Internal server error while fetching weather.' }, { status: 500 });
  }
}
