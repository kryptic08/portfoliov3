import { NextResponse } from "next/server";

// Specify Edge Runtime
export const runtime = 'edge';

export async function PUT(request: Request) {
  // In Edge runtime, project editing with filesystem cannot be performed
  return NextResponse.json(
    { 
      error: "Project editing is not supported in edge runtime. This operation requires Node.js filesystem access.",
      isEdgeRuntime: true 
    },
    { status: 400 }
  );
}
