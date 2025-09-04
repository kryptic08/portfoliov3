import { NextRequest, NextResponse } from "next/server";
import { isEdgeRuntime } from '@/lib/edgeCompatUtils';
import { createClient } from '@/lib/supabase-server';

// Enable edge runtime for Cloudflare Pages compatibility
export const runtime = 'edge';

// Helper to redact sensitive values
function redact(value: string | undefined | null) {
  if (!value) return '<<missing>>';
  if (value.length <= 8) return '*'.repeat(value.length);
  return `${value.slice(0, 4)}...${value.slice(-4)}`;
}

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
    // Avoid printing potentially sensitive tokens
    console.error('Auth validation error (redacted)');
    return false;
  }
}

/**
 * GET handler for project debugging
 * Returns a redacted debug payload so the client UI can show presence/absence
 * of env values without exposing raw secrets.
 */
export async function GET(request: NextRequest) {
  // Require authentication for this endpoint
  if (!(await validateAuth(request))) {
    return NextResponse.json(
      { error: "Unauthorized access" },
      { status: 401 }
    );
  }

  // Only expose redacted environment information
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL ?? null;
  const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? null;
  const supabaseServiceKeyPresent = !!process.env.SUPABASE_SERVICE_ROLE_KEY;

  const payload = {
    timestamp: new Date().toISOString(),
    environment: {
      supabaseUrl: !!supabaseUrl,
      supabaseKey: supabaseServiceKeyPresent,
      supabaseUrlMasked: supabaseUrl ? redact(supabaseUrl) : null,
      supabaseAnonKeyMasked: supabaseAnonKey ? redact(supabaseAnonKey) : null,
    },
    connection: {
      status: 'unknown',
      message: '',
      count: null,
    },
    getProjectsFunction: {
      status: 'unknown',
      count: 0,
      error: null,
      sampleTitles: [],
    },
    directQuery: {
      status: 'unknown',
      message: '',
      count: 0,
      error: null,
    },
    runtime: isEdgeRuntime() ? 'edge' : 'nodejs'
  };

  return NextResponse.json(payload);
}
