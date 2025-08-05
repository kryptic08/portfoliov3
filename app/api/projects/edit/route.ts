import { NextResponse } from 'next/server';

// Temporarily disable edge runtime due to Supabase compatibility issues
// export const runtime = 'edge';

export async function PUT(request: Request) {
  try {
    // Parse the request body
    const data = await request.json();
    const { originalTitle, updatedProject } = data;
    
    if (!originalTitle || !updatedProject) {
      return NextResponse.json({ 
        error: "Missing required data: originalTitle and updatedProject",
      }, { status: 400 });
    }

    // For Edge runtime, return a response that instructs the client to update storage locally
    return NextResponse.json({
      success: true,
      message: "Project updated successfully in client-side mode",
      originalTitle, 
      updatedProject,
      isEdgeRuntime: true,
      action: "edit"
    });
  } catch (error) {
    console.error("Error processing edit request:", error);
    return NextResponse.json({ 
      error: "Failed to process edit request", 
      isEdgeRuntime: true 
    }, { status: 500 });
  }
}

export async function POST(request: Request) {
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  
  if (!supabaseUrl || !supabaseKey) {
    return NextResponse.json({ error: 'Missing Supabase credentials' }, { status: 500 });
  }

  try {
    const data = await request.json();
    const { id, ...updateData } = data;
    
    if (!id) {
      return NextResponse.json({ error: 'Project ID is required' }, { status: 400 });
    }
    
    // Update the project using direct HTTP call to Supabase REST API
    const response = await fetch(`${supabaseUrl}/rest/v1/projects?id=eq.${id}`, {
      method: 'PATCH',
      headers: {
        'Authorization': `Bearer ${supabaseKey}`,
        'apikey': supabaseKey,
        'Content-Type': 'application/json',
        'Prefer': 'return=representation'
      },
      body: JSON.stringify(updateData)
    });
    
    if (!response.ok) {
      const errorData = await response.json();
      console.error('Error updating project:', errorData);
      return NextResponse.json({ error: errorData.message || 'Failed to update project' }, { status: response.status });
    }
    
    return NextResponse.json({ success: true, message: 'Project updated successfully' });
  } catch (err) {
    console.error('Error in edit API:', err);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
