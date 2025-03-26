import { NextResponse } from "next/server";

// Specify Edge Runtime
export const runtime = 'edge';

export async function POST(request: Request) {
  // In Edge runtime, inform client to use local backups
  return NextResponse.json({
    success: true,
    message: "Restore should be performed from client-side storage",
    isEdgeRuntime: true,
    action: "restore"
  });
}
