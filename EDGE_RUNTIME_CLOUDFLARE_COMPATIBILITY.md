# Edge Runtime & Cloudflare Pages Compatibility Guide

## Overview

This document explains the Edge Runtime usage in the portfoliov3 codebase, specifically for Cloudflare Pages deployment, and documents the compatibility issues and solutions implemented.

## Current Error Analysis

### The Issue: `ReferenceError: window is not defined`

The deployment is failing because the Supabase client is trying to access browser globals (`window`) in the Edge Runtime environment on Cloudflare Pages.

**Error Location:** `app/api/projects/backup/route.ts`

**Error Details:**

```
ReferenceError: window is not defined
    at 226 (/opt/buildhome/repo/.next/server/edge-chunks/872.js:6:92155)
    at a (/opt/buildhome/repo/.next/server/edge-chunks/872.js:6:92264)
```

This occurs when the Supabase client (specifically the UAParser dependency) tries to access browser globals that don't exist in Edge Runtime.

## Edge Runtime Usage in the Codebase

### Files Currently Using Edge Runtime:

1. **API Routes:**

   - `app/api/projects/route.ts` - ✅ Working
   - `app/api/projects/edit/route.ts` - ✅ Working
   - `app/api/projects/restore/route.ts` - ✅ Working
   - `app/api/projects/backup/route.ts` - ❌ **FAILING**
   - `app/api/debug-projects/route.ts` - ✅ Working
   - `app/api/upload-to-cdn/route.ts` - ✅ Working
   - `app/api/chat/route.ts` - ✅ Working

2. **Pages:**

   - `app/certificates/[id]/page.tsx` - ✅ Working
   - `app/layout.tsx` - ✅ Working

3. **Utility Files:**
   - `lib/edgeCompatUtils.ts` - Provides Edge Runtime detection and fallbacks

## Why Use Edge Runtime?

### Benefits for Cloudflare Pages:

1. **Improved Performance:** Edge Runtime has lower cold start times
2. **Better Memory Efficiency:** Reduced memory usage compared to Node.js runtime
3. **Global Distribution:** Runs closer to users on Cloudflare's edge network
4. **Cost Optimization:** More efficient resource usage

### Cloudflare Pages Specific Requirements:

- Static site generation with API routes
- Edge-compatible dependencies only
- No Node.js-specific APIs (fs, crypto, etc.)
- Limited to Web API standards

## Current Compatibility Solutions

### 1. Edge Compatibility Utils (`lib/edgeCompatUtils.ts`)

```typescript
export function isEdgeRuntime(): boolean {
  return process.env.NEXT_RUNTIME === "edge";
}

export function getEdgeCompatibilityResponse(operation: string) {
  return {
    success: false,
    error: `${operation} is not available in Edge Runtime. This feature requires Node.js filesystem access.`,
    isEdgeRuntime: true,
  };
}

export async function safelyExecuteInEdge<T>(
  edgeFallback: T,
  nodeOperation: () => Promise<T> | T
): Promise<T> {
  if (isEdgeRuntime()) {
    return edgeFallback;
  }

  try {
    return await nodeOperation();
  } catch (error) {
    console.error("Operation failed:", error);
    return edgeFallback;
  }
}
```

### 2. Next.js Configuration for Edge Runtime

**Current `next.config.js`:**

```javascript
webpack: (config, { webpack }) => {
  // Polyfill browser globals for SSG compatibility
  config.resolve.fallback = {
    ...config.resolve.fallback,
  };

  // Add global polyfills for browser-only libraries during build
  config.plugins.push(
    new webpack.DefinePlugin({
      'typeof window': '"object"',
      'typeof self': '"object"',
      'self': 'globalThis',
    })
  );

  return config;
},
```

### 3. Middleware Configuration

**Current `middleware.ts`:**

```typescript
import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

export function middleware(request: NextRequest) {
  // Log details for debugging API calls
  if (request.nextUrl.pathname.startsWith("/api/")) {
    console.log(`[MIDDLEWARE] ${request.method} ${request.nextUrl.pathname}`);
    console.log(
      "[MIDDLEWARE] Headers:",
      Object.fromEntries(request.headers.entries())
    );
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/api/:path*", "/admin/:path*"],
};
```

## Supabase Compatibility Issues

### Problem with Supabase in Edge Runtime

The Supabase JavaScript client has dependencies that expect browser environments:

- **UAParser:** Tries to access `window` object for browser detection
- **Crypto APIs:** Uses Node.js crypto modules not available in Edge Runtime
- **WebSocket:** Some realtime features may not work in Edge Runtime

### Current Workarounds

1. **Disabled Edge Runtime for Backup Route:**

   ```typescript
   // export const runtime = 'edge'; // Disabled due to Supabase compatibility issues
   ```

2. **Alternative Supabase Initialization:**

   ```typescript
   // For Edge Runtime compatibility, consider using:
   import { createClient } from "@supabase/supabase-js";

   const supabase = createClient(url, key, {
     auth: {
       persistSession: false, // Disable session persistence in Edge Runtime
       autoRefreshToken: false, // Disable auto-refresh in Edge Runtime
     },
   });
   ```

## Solutions and Recommendations

### Immediate Fix for Backup Route

**Option 1: Disable Edge Runtime (Current Solution)**

```typescript
// app/api/projects/backup/route.ts
// export const runtime = 'edge'; // Disabled due to Supabase compatibility issues
```

**Option 2: Use Edge-Compatible Supabase Client**

```typescript
import { createClient } from "@supabase/supabase-js";

export const runtime = "edge";

export async function POST() {
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

  if (!supabaseUrl || !supabaseKey) {
    return NextResponse.json(
      { error: "Missing Supabase credentials" },
      { status: 500 }
    );
  }

  // Edge Runtime compatible configuration
  const supabase = createClient(supabaseUrl, supabaseKey, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
      detectSessionInUrl: false,
    },
    global: {
      headers: {
        "User-Agent": "Edge-Runtime-Client/1.0",
      },
    },
  });

  // Rest of the implementation...
}
```

### Long-term Solutions

1. **Use Supabase Edge Functions:**

   - Move database operations to Supabase Edge Functions
   - Call Edge Functions from your API routes
   - Reduces dependency on client libraries

2. **Custom HTTP Client:**

   - Replace Supabase client with direct HTTP calls to Supabase REST API
   - Use native `fetch` API which is available in Edge Runtime

3. **Conditional Runtime:**
   ```typescript
   // Use Edge Runtime for read operations, Node.js for complex operations
   export const runtime =
     process.env.NODE_ENV === "production" ? "edge" : "nodejs";
   ```

## Environment Variables for Edge Runtime

### Required Environment Variables:

```bash
# Supabase
NEXT_PUBLIC_SUPABASE_URL=your_supabase_url
SUPABASE_SERVICE_ROLE_KEY=your_service_role_key

# AI/Chat
GEMINI_API_KEY=your_gemini_api_key

# Cloudflare (if using Cloudflare AI)
CLOUDFLARE_API_TOKEN=your_cloudflare_token
```

### Edge Runtime Specific Considerations:

- Environment variables must be available at build time
- Some Node.js specific env vars may not be available
- Use `NEXT_PUBLIC_` prefix for client-side variables

## Testing Edge Runtime Locally

### Commands:

```bash
# Test Cloudflare build
npm run test-build

# Or manually
npx @cloudflare/next-on-pages@1

# Test specific API route
curl -X POST http://localhost:3000/api/projects/backup
```

### Debugging:

```typescript
// Add to API routes for debugging
console.log("Runtime:", process.env.NEXT_RUNTIME);
console.log("Environment:", process.env.NODE_ENV);
console.log("Available globals:", Object.keys(globalThis));
```

## Known Limitations

### Edge Runtime Limitations:

1. **No Node.js APIs:** fs, path, crypto (Node.js versions)
2. **Limited NPM Packages:** Many packages expect Node.js environment
3. **Memory Limits:** More restrictive than Node.js runtime
4. **Execution Time:** Limited execution time per request

### Cloudflare Pages Specific:

1. **Build Time:** Longer build times due to Edge Runtime compilation
2. **Bundle Size:** Stricter bundle size limits
3. **Cold Starts:** Though faster than Node.js, still present

## Monitoring and Debugging

### Key Metrics to Monitor:

1. **Cold Start Times:** Edge Runtime should be faster
2. **Memory Usage:** Should be lower than Node.js
3. **Error Rates:** Watch for Edge Runtime specific errors
4. **Response Times:** Should improve with edge deployment

### Common Edge Runtime Errors:

1. `ReferenceError: window is not defined`
2. `Module not found` for Node.js specific modules
3. `TypeError: fs.readFile is not a function`
4. Crypto API compatibility issues

## Future Improvements

### Planned Enhancements:

1. **Full Edge Runtime Migration:** Move all API routes to Edge Runtime
2. **Custom Supabase Client:** Create Edge Runtime specific client
3. **Enhanced Error Handling:** Better fallbacks for Edge Runtime failures
4. **Performance Monitoring:** Implement Edge Runtime specific monitoring

### Migration Strategy:

1. **Phase 1:** Fix immediate compatibility issues (current)
2. **Phase 2:** Migrate read-only operations to Edge Runtime
3. **Phase 3:** Migrate write operations with proper fallbacks
4. **Phase 4:** Full Edge Runtime deployment with monitoring

## Conclusion

The Edge Runtime provides significant benefits for Cloudflare Pages deployment, but requires careful consideration of dependency compatibility. The current hybrid approach allows for gradual migration while maintaining functionality.

**Current Status:** Most API routes are Edge Runtime compatible, with the backup route temporarily using Node.js runtime due to Supabase compatibility issues.

**Next Steps:** Implement edge-compatible Supabase client or move to direct HTTP API calls for full Edge Runtime compatibility.
