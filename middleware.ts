import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';

// This middleware is guaranteed to run on the Edge Runtime
export function middleware(request: NextRequest) {
  // Log details for debugging API calls
  if (request.nextUrl.pathname.startsWith('/api/')) {
    console.log(`[MIDDLEWARE] ${request.method} ${request.nextUrl.pathname}`);
    console.log('[MIDDLEWARE] Headers:', Object.fromEntries(request.headers.entries()));
  }
  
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
