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
        // Forward the request to the API route handler
        const response = await env.ASSETS.fetch(request.clone());
        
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
          content: "Sorry, there was an error processing your request in the worker.",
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
