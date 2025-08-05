import { NextRequest, NextResponse } from 'next/server';

export const runtime = 'edge';

export async function GET() {
  // Serve the favicon from the public directory
  const faviconUrl = '/favicon.ico';
  return NextResponse.redirect(new URL(faviconUrl, process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:3000'), 301);
}
