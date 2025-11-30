import { NextResponse, NextRequest } from 'next/server';
import { createClient } from '@supabase/supabase-js';
import { createServerClient } from '@supabase/ssr';
import { cookies } from 'next/headers';

// Enable edge runtime for Cloudflare Pages compatibility
export const runtime = 'edge';

// Revalidate every 6 days (518400 seconds) to keep Supabase awake
// This ensures the API is called at least once before the 7-day sleep threshold
export const revalidate = 518400;

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL ?? '';
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? '';

// Helper to redact values for logs
function redact(value: string | undefined | null) {
    if (!value) return '<<missing>>';
    if (value.length <= 8) return '*'.repeat(value.length);
    return `${value.slice(0, 4)}...${value.slice(-4)}`;
}

// This public client is used for the public GET endpoint.
const publicSupabase = createClient(supabaseUrl, supabaseAnonKey);

if (process.env.NODE_ENV !== 'production') {
    console.debug('Public Supabase client initialized (redacted):', {
        url: redact(supabaseUrl),
        anonKey: redact(supabaseAnonKey),
    });
}

// This function cleans and standardizes project data.
function processProjectData(project: any) {
    const processedProject = { ...project };
    
    if (processedProject.live_demo && !processedProject.liveDemo) {
      processedProject.liveDemo = processedProject.live_demo;
    } else if (processedProject.liveDemo && !processedProject.live_demo) {
      processedProject.live_demo = processedProject.liveDemo;
    }
    
    if (typeof processedProject.tags === 'string') {
        try {
            const parsed = JSON.parse(processedProject.tags);
            processedProject.tags = Array.isArray(parsed) ? parsed : [];
        } catch (e) {
            processedProject.tags = [];
        }
    } else if (!Array.isArray(processedProject.tags)) {
        processedProject.tags = [];
    }
    
    if (typeof processedProject.technologies === 'string') {
        try {
            const parsed = JSON.parse(processedProject.technologies);
            processedProject.technologies = Array.isArray(parsed) ? parsed : [];
        } catch(e) {
            processedProject.technologies = [];
        }
    } else if (!Array.isArray(processedProject.technologies)) {
        processedProject.technologies = [];
    }
    
    return processedProject;
}

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const heartbeat = searchParams.get('heartbeat');
  const tag = searchParams.get('tag');
  const featured = searchParams.get('featured');

  // Heartbeat endpoint - lightweight ping to keep Supabase awake
  if (heartbeat === 'true') {
    try {
      // Simple query to wake up the database
      const { count, error } = await publicSupabase
        .from('projects')
        .select('*', { count: 'exact', head: true });

      if (error) {
        console.error('Heartbeat error:', error);
        return NextResponse.json(
          { status: 'error', message: error.message, timestamp: new Date().toISOString() },
          { status: 500 }
        );
      }

      return NextResponse.json({
        status: 'alive',
        message: 'Supabase connection healthy',
        projectCount: count,
        timestamp: new Date().toISOString(),
      });
    } catch (error: any) {
      return NextResponse.json(
        { status: 'error', message: error.message, timestamp: new Date().toISOString() },
        { status: 500 }
      );
    }
  }

  try {
    let query = publicSupabase.from('projects').select('*');

    if (tag) {
      query = query.contains('tags', [tag]);
    }

    if (featured === 'true') {
      query = query.eq('featured', true);
    }

    query = query.order('created_at', { ascending: false });

    const { data, error } = await query;

    if (error) {
      console.error('Supabase GET error:', error);
      throw new Error(error.message);
    }

    const processedData = data.map(processProjectData);
    return NextResponse.json(processedData);
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
    const cookieStore = cookies();
    const supabase = createServerClient(supabaseUrl, supabaseAnonKey, {
        cookies: { get: (name: string) => cookieStore.get(name)?.value },
    });

    try {
        const { data: { session } } = await supabase.auth.getSession();
        if (!session) {
            return NextResponse.json({ error: 'Not authenticated' }, { status: 401 });
        }

        const { data: adminData, error: adminError } = await supabase
            .from('admin_users')
            .select('id')
            .eq('user_id', session.user.id)
            .single();

        if (adminError || !adminData) {
            return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
        }

        const project = await request.json();
        
        const { data, error } = await supabase
            .from('projects')
            .insert([project])
            .select()
            .single();

        if (error) {
            console.error('Supabase POST error:', error);
            return NextResponse.json({ error: error.message }, { status: 500 });
        }

        return NextResponse.json(data, { status: 201 });
    } catch (error: any) {
        return NextResponse.json({ error: error.message }, { status: 500 });
    }
}