// This file ensures Cloudflare Functions are properly routed

export async function onRequest(context) {
  // Extract path from the URL
  const url = new URL(context.request.url);
  const path = url.pathname;
  
  console.log(`Function handling request for: ${path}`);
  
  // Special handling for the chat API
  if (path.startsWith('/api/chat')) {
    console.log('Handling chat API request in function');
    
    // Handle CORS preflight
    if (context.request.method === 'OPTIONS') {
      return new Response(null, {
        status: 204,
        headers: {
          'Access-Control-Allow-Origin': '*',
          'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
          'Access-Control-Allow-Headers': 'Content-Type, Authorization, X-Requested-With',
          'Access-Control-Max-Age': '86400',
        }
      });
    }
    
    // Enhanced request handling with region tracking
    try {
      // Record current region for diagnostics
      const newHeaders = new Headers(context.request.headers);
      newHeaders.set('X-CF-Region', context.env.CLOUDFLARE_REGION || 'unknown');
      newHeaders.set('X-Handled-By', 'Cloudflare-Function');
      newHeaders.set('X-Edge-Runtime', 'true');
      
      // Create new request with enhanced headers
      const newRequest = new Request(context.request, {
        headers: newHeaders
      });
      
      // Set modified request for next handler
      context.request = newRequest;
      
      // Try to pass to next handler with timeout
      const timeoutPromise = new Promise((_, reject) => {
        setTimeout(() => reject(new Error('Function timeout')), 15000);
      });
      
      return Promise.race([
        context.next(),
        timeoutPromise
      ]);
    } catch (error) {
      console.error('Error in edge function:', error);
      
      try {
        // Try using Cloudflare AI directly as fallback
        if (context.env.AI) {
          console.log('Attempting direct Cloudflare AI fallback');
          
          // Parse the request to get user message
          const requestData = await context.request.json();
          const userMessage = requestData.messages[requestData.messages.length - 1]?.content || '';
          
          const result = await context.env.AI.run('@cf/google/gemma-7b-it', {
            messages: [
              { role: 'system', content: "You are Kirby Cope, a helpful assistant." },
              { role: 'user', content: userMessage }
            ]
          });
          
          return new Response(JSON.stringify({
            role: "assistant",
            content: result.response,
            timestamp: new Date().toISOString(),
            provider: "cloudflare_function_direct"
          }), {
            headers: {
              'Content-Type': 'application/json',
              'Access-Control-Allow-Origin': '*',
              'Cache-Control': 'no-store, no-cache'
            }
          });
        }
      } catch (fallbackError) {
        console.error('Fallback AI also failed:', fallbackError);
      }
      
      return new Response(JSON.stringify({
        role: "assistant",
        error: "Edge function error",
        content: "I'm experiencing technical difficulties with my AI service. Please try again shortly.",
        timestamp: new Date().toISOString()
      }), {
        status: 503,
        headers: {
          'Content-Type': 'application/json',
          'Access-Control-Allow-Origin': '*',
          'Cache-Control': 'no-store, no-cache',
          'Retry-After': '15'
        }
      });
    }
  }
  
  // For all other paths, proceed with normal routing
  return context.next();
}
