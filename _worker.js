export default {
  async fetch(request, env, ctx) {
    // Check if the request is for the chat API
    const url = new URL(request.url);
    if (url.pathname.startsWith('/api/chat')) {
      console.log('Handling chat API request in worker');
      
      // Add CORS headers for preflight requests
      if (request.method === 'OPTIONS') {
        return new Response(null, {
          status: 204,
          headers: {
            'Access-Control-Allow-Origin': '*',
            'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
            'Access-Control-Allow-Headers': 'Content-Type, Authorization',
            'Access-Control-Max-Age': '86400',
          }
        });
      }
      
      // Let the API route handle the actual request
      return env.ASSETS.fetch(request);
    }
    
    // For all other requests, proceed normally
    return env.ASSETS.fetch(request);
  }
};
