import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';

// This middleware is guaranteed to run on the Edge Runtime
export function middleware(_request: NextRequest) {
  return NextResponse.next();
}

// Optional: Configure middleware matching
export const config = {
  matcher: [
    // Add paths that should be processed by middleware
    '/api/:path*',
    '/admin/:path*'
  ],
};
