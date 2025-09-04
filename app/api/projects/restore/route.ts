import { NextResponse } from 'next/server';

// Enable edge runtime for Cloudflare Pages compatibility
export const runtime = 'edge';

export async function POST(request: Request) {
  
  const _proc: any = (globalThis as any).process ?? (typeof process !== 'undefined' ? process : undefined);
  const supabaseUrl = (_proc && _proc.env ? _proc.env['NEXT_PUBLIC_SUPABASE_URL'] : undefined) ?? undefined;
  const supabaseKey = (_proc && _proc.env ? _proc.env['SUPABASE_SERVICE_ROLE_KEY'] : undefined) ?? undefined;
  
  if (!supabaseUrl || !supabaseKey) {
    return NextResponse.json({ error: 'Missing Supabase credentials' }, { status: 500 });
  }

  try {
    const { backupId } = await request.json();
    
    if (!backupId) {
      return NextResponse.json({ error: 'Backup ID is required' }, { status: 400 });
    }
    
    // Get the backup data using direct HTTP call
    const backupResponse = await fetch(`${supabaseUrl}/rest/v1/projects_backups?id=eq.${backupId}&select=projects_data`, {
      headers: {
        'Authorization': `Bearer ${supabaseKey}`,
        'apikey': supabaseKey,
        'Content-Type': 'application/json'
      }
    });
    
    if (!backupResponse.ok || backupResponse.status === 404) {
      return NextResponse.json(
        { error: 'Backup not found' }, 
        { status: 404 }
      );
    }

    const backupData = await backupResponse.json();
    if (!backupData || backupData.length === 0) {
      return NextResponse.json(
        { error: 'Backup not found' }, 
        { status: 404 }
      );
    }
    
    // Get the projects from the backup
    const projectsToRestore = backupData[0].projects_data;
    
    // Delete all current projects using direct HTTP call
    const deleteResponse = await fetch(`${supabaseUrl}/rest/v1/projects`, {
      method: 'DELETE',
      headers: {
        'Authorization': `Bearer ${supabaseKey}`,
        'apikey': supabaseKey,
        'Content-Type': 'application/json'
      }
    });
    
    if (!deleteResponse.ok) {
      const deleteError = await deleteResponse.json();
      return NextResponse.json({ error: deleteError.message || 'Failed to clear existing projects' }, { status: deleteResponse.status });
    }
    
    // Insert the backup projects using direct HTTP call
    const insertResponse = await fetch(`${supabaseUrl}/rest/v1/projects`, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${supabaseKey}`,
        'apikey': supabaseKey,
        'Content-Type': 'application/json',
        'Prefer': 'return=representation'
      },
      body: JSON.stringify(projectsToRestore)
    });
    
    if (!insertResponse.ok) {
      const insertError = await insertResponse.json();
      return NextResponse.json({ error: insertError.message || 'Failed to restore projects' }, { status: insertResponse.status });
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
