import { GoogleGenerativeAI } from '@google/generative-ai';
import { NextRequest, NextResponse } from 'next/server';
import { getChatPrompt } from './prompt';

// Initialize the Google AI with your API key
// Enhanced environment variable handling for Cloudflare
const getApiKey = () => {
  // For Cloudflare Pages, sometimes env vars need to be accessed differently
  return process.env.GEMINI_API_KEY || 
         (typeof process.env.NEXT_PUBLIC_GEMINI_API_KEY !== 'undefined' ? process.env.NEXT_PUBLIC_GEMINI_API_KEY : '');
};

const genAI = new GoogleGenerativeAI(getApiKey());

// Changed back to 'edge' runtime as required by Cloudflare Pages
export const runtime = 'edge'; 
export const preferredRegion = 'auto';

/**
 * Adds CORS and cache control headers to the response
 */
function addResponseHeaders(response: Response): Response {
  // Add CORS headers to support all browsing contexts including Incognito
  response.headers.set('Access-Control-Allow-Origin', '*');
  response.headers.set('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
  response.headers.set('Access-Control-Allow-Headers', 'Content-Type, Authorization, X-Requested-With');
  response.headers.set('Access-Control-Max-Age', '86400'); // 24 hours
  
  // Enhanced cache control for all browsing contexts including Incognito
  response.headers.set('Cache-Control', 'no-store, no-cache, must-revalidate, proxy-revalidate, private');
  response.headers.set('Pragma', 'no-cache');
  response.headers.set('Expires', '0');
  response.headers.set('Surrogate-Control', 'no-store');
  
  // Add a unique timestamp to prevent browser caching
  response.headers.set('X-Response-Time', Date.now().toString());
  
  return response;
}

// Better Cloudflare environment detection
const isCloudflareEnv = () => {
  return typeof process.env.CF_PAGES !== 'undefined' || 
         typeof process.env.CLOUDFLARE_PAGES !== 'undefined' ||
         typeof process.env.CF_WORKER !== 'undefined';
};

// Enhanced OPTIONS handling for CORS preflight requests
export async function OPTIONS(req: NextRequest) {
  const requestHeaders = req.headers.get('Access-Control-Request-Headers');
  const response = new Response(null, { 
    status: 204,
    headers: {
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
      'Access-Control-Allow-Headers': requestHeaders || 'Content-Type, Authorization, X-Requested-With',
      'Access-Control-Max-Age': '86400', // 24 hours
      'Vary': 'Origin'
    }
  });
  
  return response;
}

// Cloudflare Pages Functions handler for OPTIONS
export function onRequestOptions(context) {
  const requestHeaders = context.request.headers.get('Access-Control-Request-Headers');
  const response = new Response(null, { 
    status: 204,
    headers: {
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
      'Access-Control-Allow-Headers': requestHeaders || 'Content-Type, Authorization, X-Requested-With',
      'Access-Control-Max-Age': '86400', // 24 hours
      'Vary': 'Origin'
    }
  });
  
  return response;
}

// Handle POST requests for Next.js environments
export async function POST(req: NextRequest) {
  return handleRequest(req);
}

// Handle POST requests for Cloudflare Pages
export async function onRequestPost(context) {
  return handleRequest(context.request);
}

// Function to send consistent error responses
function sendErrorResponse(message, status = 500) {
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

// Unified request handler for both environments
async function handleRequest(req) {
  try {
    // Log environment info for debugging in Cloudflare
    if (isCloudflareEnv()) {
      console.log('Running in Cloudflare environment');
    }
    
    // API key validation (critical for Cloudflare)
    const apiKey = getApiKey();
    if (!apiKey) {
      console.error('API key is missing');
      return sendErrorResponse('API key is missing', 500);
    } else {
      console.log('API key available with length:', apiKey.length);
    }
    
    // Create a request ID for tracing across log entries
    const requestId = Math.random().toString(36).substring(2, 15);
    
    // Extract client information for debugging
    const userAgent = req.headers.get('user-agent') || 'unknown';
    const clientIP = req.headers.get('x-forwarded-for') || 
                     req.headers.get('cf-connecting-ip') || 
                     'unknown';
    
    console.log(`[${requestId}] Request from: ${userAgent.substring(0, 50)}... | IP: ${clientIP.toString().split(',')[0]}`);
    
    // Parse request body with enhanced error handling
    let requestData;
    try {
      const contentType = req.headers.get('content-type') || '';
      if (contentType.includes('application/json')) {
        requestData = await req.json();
      } else {
        // Handle form data or other content types
        const text = await req.text();
        try {
          requestData = JSON.parse(text);
        } catch (e) {
          throw new Error('Unsupported content type');
        }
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

    // Enhanced validation for messages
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

    // Get the model
    const model = genAI.getGenerativeModel({ 
      model: 'gemini-1.5-flash',
    });

    // Use only essential messages to reduce payload size
    const recentMessages = messages.slice(-3); // Increased from 2 to 3 for better context
    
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
    recentMessages.forEach((msg) => {
      if (msg && typeof msg.content === 'string') {
        chatMessages.push({
          role: msg.role === 'user' ? 'user' : 'model',
          parts: [{ text: msg.content }]
        });
      }
    });

    // Improved timeout handling with AbortController
    const controller = new AbortController();
    const signal = controller.signal;
    // Increase timeout for Cloudflare edge environment
    const timeoutId = setTimeout(() => controller.abort(), isCloudflareEnv() ? 15000 : 12000);

    try {
      console.log(`[${requestId}] Calling Gemini API with ${chatMessages.length} messages`);
      
      // Generate content with optimized settings for edge environment
      const result = await model.generateContent({
        contents: chatMessages,
        generationConfig: {
          maxOutputTokens: 250, // Reduced from 300 for edge environment
          temperature: 0.7,
        },
      }, { signal });
      
      clearTimeout(timeoutId);
      
      if (!result || !result.response) {
        console.error(`[${requestId}] Empty response from Gemini API`);
        throw new Error('Empty response from AI service');
      }
      
      const text = result.response.text();
      console.log(`[${requestId}] Response generated successfully with length: ${text.length}`);

      // Return successful response with all headers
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
    } catch (genError) {
      clearTimeout(timeoutId);
      console.error(`[${requestId}] Gemini API error:`, genError);
      
      // Check if this is a network-related error
      const errorMsg = genError.message || '';
      if (errorMsg.includes('fetch') || errorMsg.includes('network') || 
          errorMsg.includes('failed') || errorMsg.includes('ECONNRESET')) {
        // Special handling for network issues on Cloudflare
        if (isCloudflareEnv()) {
          return new Response(
            JSON.stringify({
              role: "assistant",
              content: "I'm having trouble connecting to my services right now. This is likely due to network restrictions in the Cloudflare environment. Please try again in a moment.",
              timestamp: new Date().toISOString(),
            }),
            {
              headers: {
                'Content-Type': 'application/json',
                'Access-Control-Allow-Origin': '*',
                'Cache-Control': 'no-store'
              }
            }
          );
        }
      }
      
      throw genError; // Pass to outer catch block for standard error handling
    }
  } catch (error) {
    console.error('Error in chat API:', error);
    
    // Enhanced error handling for different environments
    let errorMessage = error.message || 'An error occurred during the request.';
    let statusCode = 500;
    let userFriendlyMessage = "Sorry, I couldn't process your request. Please try again later.";
    
    // Classify errors with more precise detection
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
    
    // Create error response with enhanced headers
    const errorResponse = new Response(
      JSON.stringify({ 
        role: "assistant",
        error: errorMessage,
        content: userFriendlyMessage,
        timestamp: new Date().toISOString(),
        id: Math.random().toString(36).substring(7) // Add random ID to prevent caching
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

// Handle GET requests that might be used for health checks (Next.js)
export async function GET() {
  return new Response(JSON.stringify({ status: 'ok' }), {
    headers: {
      'Content-Type': 'application/json'
    }
  });
}

// Handle GET requests that might be used for health checks (Cloudflare)
export function onRequestGet() {
  return new Response(JSON.stringify({ status: 'ok' }), {
    headers: {
      'Content-Type': 'application/json'
    }
  });
}

// Handle any other method with a method not allowed response (Cloudflare)
export function onRequest(context) {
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
    }
  });
}
