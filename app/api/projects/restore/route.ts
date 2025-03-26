import { NextResponse } from "next/server";

// Specify Edge Runtime
export const runtime = 'edge';

export async function POST(request: Request) {
  // In Edge runtime, restoring from backups can't use the filesystem
  return NextResponse.json(
    { 
      error: "Restore operations are not supported in edge runtime. This operation requires Node.js filesystem access.",
      isEdgeRuntime: true 
    },
    { status: 400 }
  );
}
