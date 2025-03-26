import { NextResponse } from "next/server";

// Specify Edge Runtime
export const runtime = 'edge';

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
