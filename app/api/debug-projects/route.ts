import { NextRequest, NextResponse } from "next/server";
import { createClient } from '@supabase/supabase-js';
import { isEdgeRuntime, getEdgeCompatibilityResponse } from '@/lib/edgeCompatUtils';
import { AUTH_CREDENTIALS } from "@/lib/constants";

// Temporarily disable edge runtime due to Supabase compatibility issues
export const runtime = 'edge';

/**
 * Basic authentication middleware
 */
function validateAuth(request: NextRequest): boolean {
  const authHeader = request.headers.get("Authorization");
  if (!authHeader) return false;

  const base64Credentials = authHeader.split(" ")[1];
  if (!base64Credentials) return false;

  const credentials = atob(base64Credentials);
  const [username, password] = credentials.split(":");

  return (
    username === AUTH_CREDENTIALS.username &&
    password === AUTH_CREDENTIALS.password
  );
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

  const supabase = createClient(supabaseUrl, supabaseKey);
  
  try {
    const { data, error } = await supabase
      .from('projects')
      .select('*')
      .order('order', { ascending: true });

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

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
