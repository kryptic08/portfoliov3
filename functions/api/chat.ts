import { getChatPrompt } from '../../app/api/chat/prompt';

// Define the environment interface for Cloudflare Pages
interface Env {
  GEMINI_API_KEY: string;
  AI?: any; // Cloudflare AI binding
}

// Define the context interface for Cloudflare Pages Functions
interface Context {
  request: Request;
  env: Env;
  params: any;
  waitUntil: (promise: Promise<any>) => void;
  passThroughOnException: () => void;
}

// Enhanced environment variable handling for Cloudflare Pages
const getApiKey = (env: Env): string => {
  return env.GEMINI_API_KEY || '';
};

// Initialize Google Generative AI
const initializeGemini = async (apiKey: string) => {
  try {
    // Dynamic import to avoid issues with static builds
    const { GoogleGenerativeAI } = await import('@google/generative-ai');
    return new GoogleGenerativeAI(apiKey);
  } catch (error) {
    console.error('Failed to initialize Gemini:', error);
    throw error;
  }
};

// Implements exponential backoff retry logic for API calls
async function retryWithBackoff(fn: () => Promise<any>, maxRetries = 2): Promise<any> {
  let retries = 0;
  while (retries <= maxRetries) {
    try {
      return await fn();
    } catch (error) {
      if (retries === maxRetries) throw error;
      
      // Exponential backoff with jitter
      const delay = Math.min(1000 * Math.pow(2, retries) + Math.random() * 500, 3000);
      console.log(`Retry ${retries + 1} after ${delay}ms due to:`, error);
      await new Promise(resolve => setTimeout(resolve, delay));
      retries++;
    }
  }
}

// Fallback to Cloudflare AI when Gemini fails
async function generateWithFallback(chatMessages: any[], env: Env): Promise<any> {
  const apiKey = getApiKey(env);
  
  if (!apiKey) {
    throw new Error('GEMINI_API_KEY is not configured');
  }

  // First try Google Gemini with retries
  try {
    return await retryWithBackoff(async () => {
      const genAI = await initializeGemini(apiKey);
      const model = genAI.getGenerativeModel({ 
        model: 'gemini-1.5-flash',
      });
      
      const result = await model.generateContent({
        contents: chatMessages,
        generationConfig: {
          maxOutputTokens: 250,
          temperature: 0.7,
        },
      });
      
      return result;
    });
  } catch (geminiError) {
    console.error('Gemini API failed, trying Cloudflare AI fallback:', geminiError);
    
    // Fallback to Cloudflare AI if available
    if (env.AI) {
      try {
        // Convert the format for Cloudflare AI
        const lastUserMessage = chatMessages.findLast((msg: any) => msg.role === 'user')?.parts[0]?.text || '';
        const systemMessage = chatMessages[0]?.parts[0]?.text || '';
        
        const result = await env.AI.run('@cf/google/gemma-7b-it', {
          messages: [
            { role: 'system', content: systemMessage },
            { role: 'user', content: lastUserMessage }
          ]
        });
        
        // Format the response to match Gemini's structure
        return {
          response: {
            text: () => result.response
          }
        };
      } catch (cloudflareError) {
        console.error('Cloudflare AI fallback also failed:', cloudflareError);
        throw new Error('Both primary and fallback AI services failed');
      }
    }
    
    throw geminiError;
  }
}

// Function to send consistent error responses
function sendErrorResponse(message: string, status = 500): Response {
  console.error('API Error:', message);
  return new Response(
    JSON.stringify({
      role: "assistant",
      error: typeof message === 'string' ? message : 'An unknown error occurred',
      content: "Sorry, I couldn't process your request. Please try again later.",
      timestamp: new Date().toISOString()
    }),
    { 
      status: status,
      headers: {
        'Content-Type': 'application/json',
        'Access-Control-Allow-Origin': '*',
        'Cache-Control': 'no-store, no-cache'
      }
    }
  );
}

// Add response headers for CORS and caching
function addResponseHeaders(response: Response): Response {
  response.headers.set('Access-Control-Allow-Origin', '*');
  response.headers.set('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
  response.headers.set('Access-Control-Allow-Headers', 'Content-Type, Authorization, X-Requested-With');
  response.headers.set('Access-Control-Max-Age', '86400');
  response.headers.set('Cache-Control', 'no-store, no-cache, must-revalidate, proxy-revalidate, private');
  response.headers.set('Pragma', 'no-cache');
  response.headers.set('Expires', '0');
  response.headers.set('X-Response-Time', Date.now().toString());
  
  return response;
}

// Handle OPTIONS requests for CORS
export async function onRequestOptions(context: Context): Promise<Response> {
  const requestHeaders = context.request.headers.get('Access-Control-Request-Headers');
  const response = new Response(null, { 
    status: 204,
    headers: {
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
      'Access-Control-Allow-Headers': requestHeaders || 'Content-Type, Authorization, X-Requested-With',
      'Access-Control-Max-Age': '86400',
      'Vary': 'Origin'
    }
  });
  
  return response;
}

// Handle POST requests
export async function onRequestPost(context: Context): Promise<Response> {
  try {
    const { request, env } = context;
    
    // Create a request ID for tracing
    const requestId = Math.random().toString(36).substring(2, 15);
    
    // Log environment info for debugging
    console.log(`[${requestId}] Running in Cloudflare Pages environment`);
    
    // API key validation
    const apiKey = getApiKey(env);
    if (!apiKey) {
      console.error(`[${requestId}] API key is missing`);
      return sendErrorResponse('API key is missing', 500);
    }
    
    console.log(`[${requestId}] API key available with length: ${apiKey.length}`);
    
    // Extract client information for debugging
    const userAgent = request.headers.get('user-agent') || 'unknown';
    const clientIP = request.headers.get('cf-connecting-ip') || 
                     request.headers.get('x-forwarded-for') || 
                     'unknown';
    
    console.log(`[${requestId}] Request from: ${userAgent.substring(0, 50)}... | IP: ${clientIP.toString().split(',')[0]}`);
    
    // Parse request body
    let requestData: any;
    try {
      const contentType = request.headers.get('content-type') || '';
      if (contentType.includes('application/json')) {
        requestData = await request.json();
      } else {
        const text = await request.text();
        requestData = JSON.parse(text);
      }
    } catch (parseError) {
      console.error(`[${requestId}] Error parsing request:`, parseError);
      const errorResponse = new Response(
        JSON.stringify({ 
          role: "assistant", 
          error: "Invalid request format",
          content: "Sorry, I couldn't understand your request. Please try again.",
          timestamp: new Date().toISOString()
        }),
        { 
          status: 400,
          headers: {
            'Content-Type': 'application/json'
          }
        }
      );
      return addResponseHeaders(errorResponse);
    }
    
    const { messages, needsResearch, theme, themeChanged } = requestData;

    // Validate messages
    if (!messages || !Array.isArray(messages) || messages.length === 0) {
      console.error(`[${requestId}] Invalid messages format`);
      const errorResponse = new Response(
        JSON.stringify({ 
          role: "assistant", 
          error: "Invalid request format",
          content: "Sorry, something went wrong. Please refresh and try again.",
          timestamp: new Date().toISOString()
        }),
        { 
          status: 400,
          headers: {
            'Content-Type': 'application/json'
          }
        }
      );
      return addResponseHeaders(errorResponse);
    }
    
    // Validate and normalize theme
    const validatedTheme = theme === 'light' ? 'light' : 'dark';
    
    console.log(`[${requestId}] Chat request: ${messages.length} messages, theme: ${validatedTheme}`);
    
    // Handle research simulation if needed
    if (needsResearch) {
      const researchResponse = new Response(
        JSON.stringify({ 
          role: "assistant", 
          content: "Let me look it up on google real quick...",
          isResearching: true,
          timestamp: new Date().toISOString()
        }),
        {
          headers: {
            'Content-Type': 'application/json'
          }
        }
      );
      return addResponseHeaders(researchResponse);
    }

    // Get the full prompt with current theme
    const promptTemplate = getChatPrompt(validatedTheme);

    // Use only essential messages to reduce payload size
    const recentMessages = messages.slice(-3);
    
    // Prepare conversation with system prompt
    let chatMessages = [
      {
        role: 'user',
        parts: [{ text: promptTemplate }]
      },
      {
        role: 'model',
        parts: [{ text: "I understand! I'll act as Kirby Cope and follow these guidelines when responding." }]
      }
    ];
    
    // Add theme change notification if needed
    if (themeChanged) {
      chatMessages.push({
        role: 'user',
        parts: [{ text: `I just switched to ${validatedTheme} mode. Please adjust accordingly.` }]
      });
    }
    
    // Convert the messages to the format expected by Gemini
    recentMessages.forEach((msg: any) => {
      if (msg && typeof msg.content === 'string') {
        chatMessages.push({
          role: msg.role === 'user' ? 'user' : 'model',
          parts: [{ text: msg.content }]
        });
      }
    });

    // Generate response with timeout
    const controller = new AbortController();
    const signal = controller.signal;
    const timeoutId = setTimeout(() => controller.abort(), 18000); // 18 seconds

    try {
      console.log(`[${requestId}] Calling AI service with ${chatMessages.length} messages`);
      
      const result = await generateWithFallback(chatMessages, env);
      
      clearTimeout(timeoutId);
      
      if (!result || !result.response) {
        console.error(`[${requestId}] Empty response from AI service`);
        throw new Error('Empty response from AI service');
      }
      
      const text = result.response.text();
      console.log(`[${requestId}] Response generated successfully with length: ${text.length}`);

      // Return successful response
      const successResponse = new Response(
        JSON.stringify({ 
          role: "assistant", 
          content: text,
          timestamp: new Date().toISOString()
        }),
        {
          headers: {
            'Content-Type': 'application/json'
          }
        }
      );
      
      return addResponseHeaders(successResponse);
      
    } catch (genError: any) {
      clearTimeout(timeoutId);
      console.error(`[${requestId}] AI service error:`, genError);
      
      const errorMsg = genError.message || '';
      
      if (errorMsg.includes('Both primary and fallback AI services failed')) {
        return new Response(
          JSON.stringify({
            role: "assistant",
            content: "I am unable to respond, I am currently having issue in my end, Its not you, its me!😔",
            timestamp: new Date().toISOString(),
            error: "all_services_failed"
          }),
          {
            status: 503,
            headers: {
              'Content-Type': 'application/json',
              'Access-Control-Allow-Origin': '*',
              'Cache-Control': 'no-store',
              'Retry-After': '30'
            }
          }
        );
      }
      
      throw genError;
    }
    
  } catch (error: any) {
    console.error('Error in chat API:', error);
    
    let errorMessage = error.message || 'An error occurred during the request.';
    let statusCode = 500;
    let userFriendlyMessage = "My fault gang, I couldn't process your request. Please try again later.";
    
    // Classify errors
    if (error.name === 'AbortError' || errorMessage.includes('timeout') || errorMessage.includes('abort')) {
      errorMessage = 'The request timed out.';
      statusCode = 408;
      userFriendlyMessage = "The response took too long. Please try a shorter message or try again later.";
    } else if (errorMessage.includes('fetch') || errorMessage.includes('network') || errorMessage.includes('connection')) {
      statusCode = 503;
      userFriendlyMessage = "There seems to be a connection issue. It's not you, it's me! Please try again later.";
    } else if (errorMessage.includes('rate') || errorMessage.includes('quota') || errorMessage.includes('limit')) {
      statusCode = 429;
      userFriendlyMessage = "I've been chatting too much lately. Please try again in a minute.";
    } else if (errorMessage.includes('permission') || errorMessage.includes('blocked') || errorMessage.includes('access')) {
      statusCode = 403;
      userFriendlyMessage = "Your browser might be blocking the request. Try disabling privacy extensions or try a different browser.";
    }
    
    const errorResponse = new Response(
      JSON.stringify({ 
        role: "assistant",
        error: errorMessage,
        content: userFriendlyMessage,
        timestamp: new Date().toISOString(),
        id: Math.random().toString(36).substring(7)
      }),
      { 
        status: statusCode,
        headers: {
          'Content-Type': 'application/json'
        }
      }
    );
    
    return addResponseHeaders(errorResponse);
  }
}

// Handle GET requests for health checks
export async function onRequestGet(context: Context): Promise<Response> {
  return new Response(JSON.stringify({ 
    status: 'ok',
    timestamp: new Date().toISOString(),
    service: 'chat-api'
  }), {
    headers: {
      'Content-Type': 'application/json',
      'Access-Control-Allow-Origin': '*'
    }
  });
}

// Handle any other method
export async function onRequest(context: Context): Promise<Response> {
  const method = context.request.method;
  
  if (method === 'OPTIONS') {
    return onRequestOptions(context);
  } else if (method === 'POST') {
    return onRequestPost(context);
  } else if (method === 'GET') {
    return onRequestGet(context);
  }
  
  return new Response('Method Not Allowed', {
    status: 405,
    headers: {
      'Allow': 'GET, POST, OPTIONS',
      'Access-Control-Allow-Origin': '*'
    }
  });
}
