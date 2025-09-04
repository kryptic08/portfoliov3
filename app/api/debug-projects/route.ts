import { NextRequest, NextResponse } from "next/server";
import { isEdgeRuntime, getEdgeCompatibilityResponse } from '@/lib/edgeCompatUtils';
import { createClient } from '@/lib/supabase-server';

// Enable edge runtime for Cloudflare Pages compatibility
export const runtime = 'edge';

/**
 * Supabase authentication middleware
 */
async function validateAuth(request: NextRequest): Promise<boolean> {
  try {
    const authHeader = request.headers.get("Authorization");
    if (!authHeader || !authHeader.startsWith("Bearer ")) {
      return false;
    }

    const token = authHeader.split(" ")[1];
    if (!token) return false;

    // Create Supabase client and verify the token
    const supabase = createClient();
    const { data: { user }, error } = await supabase.auth.getUser(token);

    if (error || !user) {
      return false;
    }

    // Check if user is admin
    const { data: adminUser } = await supabase
      .from('admin_users')
      .select('id')
      .eq('user_id', user.id)
      .single();

    return !!adminUser;
  } catch (error) {
    console.error('Auth validation error:', error);
    return false;
  }
}

/**
 * GET handler for project debugging
 */
export async function GET(request: NextRequest) {
  // Require authentication for this endpoint
  if (!validateAuth(request)) {
    return NextResponse.json(
      { error: "Unauthorized access" },
      { status: 401 }
    );
  }

  // Create Supabase client
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  
  if (!supabaseUrl || !supabaseKey) {
    return NextResponse.json({ 
      error: 'Missing Supabase credentials' 
    }, { status: 500 });
  }

  try {
    // Fetch projects using direct HTTP call to Supabase REST API
    const response = await fetch(`${supabaseUrl}/rest/v1/projects?select=*&order=order.asc`, {
      headers: {
        'Authorization': `Bearer ${supabaseKey}`,
        'apikey': supabaseKey,
        'Content-Type': 'application/json'
      }
    });

    if (!response.ok) {
      const errorData = await response.json();
      return NextResponse.json({ error: errorData.message || 'Failed to fetch projects' }, { status: response.status });
    }

    const data = await response.json();

    return NextResponse.json({ 
      projects: data,
      runtime: isEdgeRuntime() ? 'edge' : 'nodejs'
    });
  } catch (err) {
    console.error('Error fetching projects:', err);
    return NextResponse.json({ 
      error: 'Failed to fetch projects' 
    }, { status: 500 });
  }
}
