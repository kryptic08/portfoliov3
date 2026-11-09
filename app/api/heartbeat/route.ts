import { NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';

// Enable edge runtime for Cloudflare Pages compatibility
export const runtime = 'edge';

// Revalidate every 6 days to ensure regular pings
export const revalidate = 518400;

function getSupabase() {
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

  if (!supabaseUrl || !supabaseAnonKey) {
    return null;
  }

  return createClient(supabaseUrl, supabaseAnonKey);
}

/**
 * Heartbeat endpoint to keep Supabase database awake
 * 
 * Supabase free tier pauses databases after 7 days of inactivity.
 * Call this endpoint at least once every 6 days to prevent sleeping.
 * 
 * Usage:
 * - GET /api/heartbeat
 * - Set up a cron job (e.g., cron-job.org, UptimeRobot, GitHub Actions)
 *   to ping this endpoint every 6 days
 * 
 * Example cron schedule: "0 0 1,7,13,19,25 * *" (every 6 days at midnight)
 */
export async function GET() {
  const startTime = Date.now();

  const supabase = getSupabase();
  if (!supabase) {
    return NextResponse.json(
      {
        status: 'skipped',
        message: 'Supabase credentials not configured',
        timestamp: new Date().toISOString(),
      },
      { status: 200 }
    );
  }

  try {
    // Perform a lightweight query to wake up the database
    const { count, error } = await supabase
      .from('projects')
      .select('*', { count: 'exact', head: true });

    const responseTime = Date.now() - startTime;

    if (error) {
      console.error('[Heartbeat] Supabase error:', error.message);
      return NextResponse.json(
        {
          status: 'error',
          message: 'Database connection failed',
          error: error.message,
          timestamp: new Date().toISOString(),
          responseTimeMs: responseTime,
        },
        { status: 500 }
      );
    }

    console.log(`[Heartbeat] Success - ${count} projects, ${responseTime}ms`);

    return NextResponse.json({
      status: 'healthy',
      message: 'Supabase connection alive',
      database: {
        connected: true,
        projectCount: count,
      },
      timestamp: new Date().toISOString(),
      responseTimeMs: responseTime,
      nextHeartbeat: new Date(Date.now() + 518400 * 1000).toISOString(),
    });
  } catch (error: any) {
    const responseTime = Date.now() - startTime;
    console.error('[Heartbeat] Exception:', error.message);

    return NextResponse.json(
      {
        status: 'error',
        message: 'Heartbeat check failed',
        error: error.message,
        timestamp: new Date().toISOString(),
        responseTimeMs: responseTime,
      },
      { status: 500 }
    );
  }
}

// HEAD request for minimal bandwidth heartbeat checks
export async function HEAD() {
  try {
    const supabase = getSupabase();
    if (!supabase) {
      return new Response(null, { status: 200 });
    }

    const { error } = await supabase
      .from('projects')
      .select('id', { count: 'exact', head: true });

    if (error) {
      return new Response(null, { status: 500 });
    }

    return new Response(null, {
      status: 200,
      headers: {
        'X-Heartbeat-Status': 'healthy',
        'X-Timestamp': new Date().toISOString(),
      },
    });
  } catch {
    return new Response(null, { status: 500 });
  }
}
