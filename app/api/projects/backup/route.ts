import { NextResponse } from 'next/server';

// Enable edge runtime for Cloudflare Pages compatibility
export const runtime = 'edge';

export async function POST() {
  const _proc: any = (globalThis as any).process ?? (typeof process !== 'undefined' ? process : undefined);
  const supabaseUrl = (_proc && _proc.env ? _proc.env['NEXT_PUBLIC_SUPABASE_URL'] : undefined) ?? undefined;
  const supabaseKey = (_proc && _proc.env ? _proc.env['SUPABASE_SERVICE_ROLE_KEY'] : undefined) ?? undefined;
  
  if (!supabaseUrl || !supabaseKey) {
    return NextResponse.json({ error: 'Missing Supabase credentials' }, { status: 500 });
  }

  try {
    // Get current projects using direct HTTP call to Supabase REST API
    const projectsResponse = await fetch(`${supabaseUrl}/rest/v1/projects?select=*`, {
      headers: {
        'Authorization': `Bearer ${supabaseKey}`,
        'apikey': supabaseKey,
        'Content-Type': 'application/json',
        'Prefer': 'return=representation'
      }
    });
    
    if (!projectsResponse.ok) {
      throw new Error(`Failed to fetch projects: ${projectsResponse.status}`);
    }
    
    const projects = await projectsResponse.json();
    
    // Create backup with timestamp
    const timestamp = new Date().toISOString();
    const backupData = {
      created_at: timestamp,
      projects_data: projects
    };
    
    // Insert backup using direct HTTP call to Supabase REST API
    const backupResponse = await fetch(`${supabaseUrl}/rest/v1/projects_backups`, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${supabaseKey}`,
        'apikey': supabaseKey,
        'Content-Type': 'application/json',
        'Prefer': 'return=representation'
      },
      body: JSON.stringify(backupData)
    });
    
    if (!backupResponse.ok) {
      throw new Error(`Failed to create backup: ${backupResponse.status}`);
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
  const _proc: any = (globalThis as any).process ?? (typeof process !== 'undefined' ? process : undefined);
  const supabaseUrl = (_proc && _proc.env ? _proc.env['NEXT_PUBLIC_SUPABASE_URL'] : undefined) ?? undefined;
  const supabaseKey = (_proc && _proc.env ? _proc.env['SUPABASE_SERVICE_ROLE_KEY'] : undefined) ?? undefined;
  
  if (!supabaseUrl || !supabaseKey) {
    return NextResponse.json({ error: 'Missing Supabase credentials' }, { status: 500 });
  }

  try {
    // Get backups using direct HTTP call to Supabase REST API
    const backupsResponse = await fetch(`${supabaseUrl}/rest/v1/projects_backups?select=*&order=created_at.desc`, {
      headers: {
        'Authorization': `Bearer ${supabaseKey}`,
        'apikey': supabaseKey,
        'Content-Type': 'application/json'
      }
    });
    
    if (!backupsResponse.ok) {
      throw new Error(`Failed to fetch backups: ${backupsResponse.status}`);
    }
    
    const backups = await backupsResponse.json();
    
    return NextResponse.json({ 
      backups: backups || [],
      message: "Backups retrieved successfully"
    });
  } catch (err) {
    console.error('Error retrieving backups:', err);
    return NextResponse.json({ error: 'Failed to retrieve backups' }, { status: 500 });
  }
}
