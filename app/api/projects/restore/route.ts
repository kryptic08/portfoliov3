import { NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';
import { isEdgeRuntime, getEdgeCompatibilityResponse } from '@/lib/edgeCompatUtils';

// Temporarily disable edge runtime due to Supabase compatibility issues
export const runtime = 'edge';

export async function POST(request: Request) {
  // If we're in the Edge Runtime, return an appropriate error
  if (isEdgeRuntime()) {
    return NextResponse.json(
      getEdgeCompatibilityResponse('Database restore'),
      { status: 400 }
    );
  }
  
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  
  if (!supabaseUrl || !supabaseKey) {
    return NextResponse.json({ error: 'Missing Supabase credentials' }, { status: 500 });
  }

  try {
    const { backupId } = await request.json();
    
    if (!backupId) {
      return NextResponse.json({ error: 'Backup ID is required' }, { status: 400 });
    }
    
    const supabase = createClient(supabaseUrl, supabaseKey);
    
    // Get the backup data
    const { data: backupData, error: fetchError } = await supabase
      .from('projects_backups')
      .select('projects_data')
      .eq('id', backupId)
      .single();
    
    if (fetchError || !backupData) {
      return NextResponse.json(
        { error: fetchError?.message || 'Backup not found' }, 
        { status: fetchError ? 500 : 404 }
      );
    }
    
    // Get the projects from the backup
    const projectsToRestore = backupData.projects_data;
    
    // Delete all current projects
    const { error: deleteError } = await supabase
      .from('projects')
      .delete()
      .neq('id', 0); // Using a dummy condition to delete all
    
    if (deleteError) {
      return NextResponse.json({ error: deleteError.message }, { status: 500 });
    }
    
    // Insert the backup projects
    const { error: insertError } = await supabase
      .from('projects')
      .insert(projectsToRestore);
    
    if (insertError) {
      return NextResponse.json({ error: insertError.message }, { status: 500 });
    }
    
    return NextResponse.json({ 
      success: true, 
      message: 'Projects restored successfully' 
    });
  } catch (err) {
    console.error('Error restoring backup:', err);
    return NextResponse.json({ error: 'Failed to restore backup' }, { status: 500 });
  }
}
