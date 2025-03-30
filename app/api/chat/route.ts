import { GoogleGenerativeAI } from '@google/generative-ai';
import { NextRequest, NextResponse } from 'next/server';
import { getChatPrompt } from './prompt';

// Initialize the Google AI with your API key
const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY || '');

// Add back the Edge runtime declaration - it's required for Cloudflare Pages
export const runtime = 'edge';

export async function POST(req: NextRequest) {
  try {
    const { messages, needsResearch, theme, themeChanged } = await req.json();

    if (!messages || !Array.isArray(messages)) {
      return NextResponse.json(
        { error: 'Invalid request. Messages array is required.' },
        { status: 400 }
      );
    }
    
    // Validate and normalize theme
    const validatedTheme = theme === 'light' ? 'light' : 'dark';
    
    // Simplified logging for Cloudflare compatibility
    console.log(`Chat request: ${messages.length} messages, theme: ${validatedTheme}`);
    
    // Handle research simulation if needed
    if (needsResearch) {
      return NextResponse.json({ 
        role: "assistant", 
        content: "Let me look it up on google real quick...",
        isResearching: true
      });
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

    // Generate content with optimized settings for Cloudflare
    const result = await model.generateContent({
      contents: chatMessages,
      generationConfig: {
        maxOutputTokens: 300,  // Reduced token count for Cloudflare
        temperature: 0.7,
      },
    });
    
    const text = result.response.text();

    // Simplified logging
    console.log('Response generated');

    // Return response
    return NextResponse.json({ 
      role: "assistant", 
      content: text 
    });
  } catch (error: any) {
    console.error('Error in chat API:', error);
    
    // Handle specific Cloudflare errors
    let errorMessage = error.message || 'An error occurred during the request.';
    let statusCode = 500;
    
    // Check for common Cloudflare timeouts
    if (errorMessage.includes('timeout') || error.name === 'TimeoutError') {
      errorMessage = 'The request timed out. Please try a shorter message.';
      statusCode = 408;
    }
    
    return NextResponse.json(
      { 
        role: "assistant",
        error: errorMessage,
        content: "Sorry, I couldn't process your request due to Cloudflare limitations. Please try a shorter message." 
      },
      { status: statusCode }
    );
  }
}
