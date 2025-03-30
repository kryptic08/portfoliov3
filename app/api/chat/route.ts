import { GoogleGenerativeAI } from '@google/generative-ai';
import { NextRequest, NextResponse } from 'next/server';
import { getChatPrompt } from './prompt';

// Initialize the Google AI with your API key
const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY || '');

// Required for Cloudflare Pages - keep this
export const runtime = 'edge';

/**
 * Adds CORS and cache control headers to the response
 */
function addResponseHeaders(response: NextResponse): NextResponse {
  // Add CORS headers to support all browsing contexts
  response.headers.set('Access-Control-Allow-Origin', '*');
  response.headers.set('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
  response.headers.set('Access-Control-Allow-Headers', 'Content-Type, Authorization');
  
  // Add cache control headers to prevent caching issues
  response.headers.set('Cache-Control', 'no-store, no-cache, must-revalidate, proxy-revalidate');
  response.headers.set('Pragma', 'no-cache');
  response.headers.set('Expires', '0');
  response.headers.set('Surrogate-Control', 'no-store');
  
  return response;
}

// Handle OPTIONS requests for CORS preflight
export async function OPTIONS() {
  const response = new NextResponse(null, { status: 204 });
  return addResponseHeaders(response);
}

export async function POST(req: NextRequest) {
  try {
    // Extract client information for debugging
    const userAgent = req.headers.get('user-agent') || 'unknown';
    const clientIP = req.headers.get('x-forwarded-for') || req.headers.get('cf-connecting-ip') || 'unknown';
    
    console.log(`Request from: ${userAgent.substring(0, 50)}... | IP: ${clientIP.split(',')[0]}`);
    
    // Parse request body with error handling
    let requestData;
    try {
      requestData = await req.json();
    } catch (parseError) {
      console.error('Error parsing request JSON:', parseError);
      const errorResponse = NextResponse.json(
        { 
          role: "assistant", 
          error: "Invalid JSON in request body",
          content: "Sorry, I couldn't understand your request. Please try again." 
        },
        { status: 400 }
      );
      return addResponseHeaders(errorResponse);
    }
    
    const { messages, needsResearch, theme, themeChanged } = requestData;

    // Validate messages array
    if (!messages || !Array.isArray(messages)) {
      const errorResponse = NextResponse.json(
        { 
          role: "assistant", 
          error: "Invalid request. Messages array is required.",
          content: "Sorry, something went wrong. Please try again." 
        },
        { status: 400 }
      );
      return addResponseHeaders(errorResponse);
    }
    
    // Validate and normalize theme
    const validatedTheme = theme === 'light' ? 'light' : 'dark';
    
    // Simplified logging for Cloudflare compatibility
    console.log(`Chat request: ${messages.length} messages, theme: ${validatedTheme}`);
    
    // Handle research simulation if needed
    if (needsResearch) {
      const researchResponse = NextResponse.json({ 
        role: "assistant", 
        content: "Let me look it up on google real quick...",
        isResearching: true
      });
      return addResponseHeaders(researchResponse);
    }

    // Get the full prompt from prompt.ts with current theme
    const promptTemplate = getChatPrompt(validatedTheme);

    // Get the model - but don't use systemInstruction since we'll handle the prompt differently
    const model = genAI.getGenerativeModel({ 
      model: 'gemini-1.5-flash',
    });

    // Use fewer messages to reduce payload size for Cloudflare
    const recentMessages = messages.slice(-2);
    
    // Prepare the conversation with the prompt as the first system message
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
      chatMessages.push({
        role: msg.role === 'user' ? 'user' : 'model',
        parts: [{ text: msg.content }]
      });
    });

    // Set a timeout promise to avoid hanging requests
    const timeoutPromise = new Promise((_, reject) => 
      setTimeout(() => reject(new Error('Request timed out')), 15000)
    );

    // Generate content with optimized settings for Cloudflare
    const generatePromise = model.generateContent({
      contents: chatMessages,
      generationConfig: {
        maxOutputTokens: 300,  // Reduced token count for Cloudflare
        temperature: 0.7,
      },
    });
    
    // Race the generation against the timeout
    const result = await Promise.race([generatePromise, timeoutPromise]) as any;
    const text = result.response.text();

    // Simplified logging
    console.log('Response generated successfully');

    // Return response with all required headers
    const successResponse = NextResponse.json({ 
      role: "assistant", 
      content: text,
      timestamp: new Date().toISOString() // Add timestamp to prevent browser caching
    });
    
    return addResponseHeaders(successResponse);
  } catch (error: any) {
    console.error('Error in chat API:', error);
    
    // Improved error handling and classification
    let errorMessage = error.message || 'An error occurred during the request.';
    let statusCode = 500;
    let userFriendlyMessage = "Sorry, I couldn't process your request. Please try again later.";
    
    // Classify errors for better user feedback
    if (errorMessage.includes('timeout') || error.name === 'TimeoutError' || error.name === 'AbortError') {
      errorMessage = 'The request timed out. Please try a shorter message.';
      statusCode = 408;
      userFriendlyMessage = "The response took too long. Please try a shorter message or try again later.";
    } else if (errorMessage.includes('fetch') || errorMessage.includes('network')) {
      statusCode = 503;
      userFriendlyMessage = "There seems to be a network issue. Please check your connection and try again.";
    } else if (errorMessage.includes('rate') || errorMessage.includes('quota')) {
      statusCode = 429;
      userFriendlyMessage = "I've been chatting too much lately. Please try again in a minute.";
    }
    
    // Create error response with custom headers
    const errorResponse = NextResponse.json(
      { 
        role: "assistant",
        error: errorMessage,
        content: userFriendlyMessage,
        timestamp: new Date().toISOString() // Add timestamp to prevent browser caching
      },
      { status: statusCode }
    );
    
    return addResponseHeaders(errorResponse);
  }
}
