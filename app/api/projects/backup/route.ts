import { NextResponse } from "next/server";

// Specify Edge Runtime
export const runtime = 'edge';

export async function POST(request: Request) {
  // In Edge runtime, we'll inform the client to handle backup in localStorage
  return NextResponse.json({
    success: true,
    message: "Backup operation should be performed client-side",
    isEdgeRuntime: true,
    action: "backup"
  });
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
