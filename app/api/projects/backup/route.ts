import { NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';
import { isEdgeRuntime, getEdgeCompatibilityResponse } from '@/lib/edgeCompatUtils';

// Temporarily disable edge runtime due to Supabase compatibility issues
export const runtime = 'edge';

export async function POST() {
  // If we're in the Edge Runtime, return an appropriate error
  if (isEdgeRuntime()) {
    return NextResponse.json(
      getEdgeCompatibilityResponse('Database backup'), 
      { status: 400 }
    );
  }
  
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  
  if (!supabaseUrl || !supabaseKey) {
    return NextResponse.json({ error: 'Missing Supabase credentials' }, { status: 500 });
  }

  const supabase = createClient(supabaseUrl, supabaseKey);
  
  try {
    // Get current projects
    const { data: projects, error: fetchError } = await supabase
      .from('projects')
      .select('*');
    
    if (fetchError) {
      return NextResponse.json({ error: fetchError.message }, { status: 500 });
    }
    
    // Create backup with timestamp
    const timestamp = new Date().toISOString();
    const backupData = {
      created_at: timestamp,
      projects_data: projects
    };
    
    const { error: backupError } = await supabase
      .from('projects_backups')
      .insert(backupData);
    
    if (backupError) {
      return NextResponse.json({ error: backupError.message }, { status: 500 });
    }
    
    return NextResponse.json({ 
      success: true, 
      message: 'Backup created successfully',
      timestamp
    });
  } catch (err) {
    console.error('Error creating backup:', err);
    return NextResponse.json({ error: 'Failed to create backup' }, { status: 500 });
  }
}

export async function GET() {
  // In Edge runtime, return empty array and indicate client-side storage should be used
  return NextResponse.json({ 
    backups: [],
    message: "Backups should be retrieved from client storage",
    isEdgeRuntime: true,
    action: "getBackups"
  });
}
