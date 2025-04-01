export default {
  async fetch(request, env, ctx) {
    const url = new URL(request.url);
    
    // Debug logging
    console.log(`Worker handling request for: ${url.pathname}`);
    
    // Special handling for the chat API
    if (url.pathname.startsWith('/api/chat')) {
      console.log('Handling chat API request in worker');
      
      // Add CORS headers for preflight requests
      if (request.method === 'OPTIONS') {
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
      
      try {
        // Check if this request already failed multiple times
        const failureCount = parseInt(request.headers.get('X-API-Failure-Count') || '0');
        
        if (failureCount >= 2) {
          console.log('Multiple failures detected, bypassing Next.js handler and using direct Cloudflare AI');
          
          // Parse the request body to get the user's message
          const body = await request.json();
          const userMessage = body.messages[body.messages.length - 1]?.content || '';
          
          // Use Cloudflare AI directly in the worker
          const AI = await (env.AI || import('@cloudflare/ai'));
          const response = await AI.run('@cf/google/gemma-7b-it', {
            messages: [
              { role: 'system', content: "You are Kirby Cope, a helpful assistant." },
              { role: 'user', content: userMessage }
            ]
          });
          
          return new Response(
            JSON.stringify({
              role: "assistant",
              content: response.response,
              timestamp: new Date().toISOString(),
              provider: "cloudflare_direct"
            }),
            {
              headers: {
                'Content-Type': 'application/json',
                'Access-Control-Allow-Origin': '*',
                'Cache-Control': 'no-store, no-cache'
              }
            }
          );
        }
        
        // Clone the request and try the normal Next.js API route
        const apiRequest = new Request(request.clone());
        const response = await env.ASSETS.fetch(apiRequest).catch(err => {
          console.error('Fetch error in worker:', err);
          
          // Increment the failure count header for the next attempt
          const headers = new Headers(request.headers);
          headers.set('X-API-Failure-Count', (failureCount + 1).toString());
          
          // Create a new request with the updated headers and retry
          const retryRequest = new Request(request, { headers });
          
          // Return to retry with Cloudflare direct AI on next call
          if (failureCount < 2) {
            return env.ASSETS.fetch(retryRequest);
          }
          
          return new Response(JSON.stringify({
            role: "assistant",
            error: "Edge runtime error",
            content: "I'm having technical difficulties. Please try again in a moment.",
            timestamp: new Date().toISOString()
          }), {
            status: 500,
            headers: {
              'Content-Type': 'application/json',
              'Access-Control-Allow-Origin': '*',
              'Cache-Control': 'no-store'
            }
          });
        });
        
        // Add CORS headers to the response
        const newResponse = new Response(response.body, response);
        newResponse.headers.set('Access-Control-Allow-Origin', '*');
        newResponse.headers.set('Cache-Control', 'no-store, no-cache');
        
        return newResponse;
      } catch (error) {
        console.error('Worker error handling API request:', error);
        
        // Return a friendly error response
        return new Response(JSON.stringify({
          role: "assistant",
          error: "Worker error",
          content: "Sorry, there was an error processing your request. I'll be back online shortly.",
          timestamp: new Date().toISOString()
        }), {
          status: 500,
          headers: {
            'Content-Type': 'application/json',
            'Access-Control-Allow-Origin': '*',
            'Cache-Control': 'no-store'
          }
        });
      }
    }
    
    // For all other requests, proceed normally
    return env.ASSETS.fetch(request);
  }
};
