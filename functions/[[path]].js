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
    
    // Add debug info to request
    const newRequest = new Request(context.request);
    newRequest.headers.set('X-Handled-By', 'Cloudflare-Function');
    newRequest.headers.set('X-Edge-Runtime', 'true');
    
    try {
      // Return to Next.js API route handler
      return context.next();
    } catch (error) {
      console.error('Error in edge function:', error);
      return new Response(JSON.stringify({
        role: "assistant",
        error: "Edge function error",
        content: "Sorry, there was an issue with the edge function. Please try again shortly.",
        timestamp: new Date().toISOString()
      }), {
        status: 500,
        headers: {
          'Content-Type': 'application/json',
          'Access-Control-Allow-Origin': '*'
        }
      });
    }
  }
  
  // For all other paths, proceed with normal routing
  return context.next();
}
