import { GoogleGenerativeAI } from '@google/generative-ai';
import { NextRequest, NextResponse } from 'next/server';
import { getChatPrompt } from './prompt';

// Initialize the Google AI with your API key
const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY || '');

// Add this line to specify Edge Runtime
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
    
    // Debug logging with theme information
    console.log(`Processing chat request with ${messages.length} messages`);
    console.log(`Current theme: ${validatedTheme} (original value: ${theme})`);
    
    // Handle research simulation if needed
    if (needsResearch) {
      return NextResponse.json({ 
        role: "assistant", 
        content: "Let me look it up on google real quick...",
        isResearching: true
      });
    }

    // Get the model (Using Gemini 1.5 Flash for better handling of context length)
    const model = genAI.getGenerativeModel({ model: 'gemini-1.5-flash' });

    // Only use the last 3 messages to reduce context length
    const recentMessages = messages.slice(-3);
    
    // Create a comprehensive prompt with portfolio context and pass validated theme
    let prompt = `${getChatPrompt(validatedTheme)}`;
    
    // Add a theme change notice if applicable
    if (themeChanged) {
      prompt += `\n\nIMPORTANT: The user just switched to ${validatedTheme} mode. Adjust your personality accordingly and briefly acknowledge the theme change in your next response.`;
    }
    
    prompt += `\n\nNow respond to this conversation:\n\n`;
    
    // Add only the most recent messages
    recentMessages.forEach((msg) => {
      prompt += `${msg.role === 'user' ? 'User' : 'Assistant'}: ${msg.content}\n\n`;
    });

    // Generate content with reduced context
    const result = await model.generateContent({
      contents: [{ role: 'user', parts: [{ text: prompt }] }],
      generationConfig: {
        maxOutputTokens: 500,
        temperature: 0.7,
      },
    });
    
    const text = result.response.text();

    // Special debug logging for Batman detection
    if (text.includes("I AM BATMAN")) {
      console.log("BATMAN RESPONSE DETECTED IN API RESPONSE!");
    }

    // Log a snippet of the response for debugging
    console.log('Response generated successfully');

    // Return response with role property included
    return NextResponse.json({ 
      role: "assistant", 
      content: text 
    });
  } catch (error: any) {
    console.error('Error in chat API:', error);
    
    // Get the specific error message
    const errorMessage = error.message || 'An error occurred during the request.';
    console.error('Error message:', errorMessage);
    
    return NextResponse.json(
      { 
        role: "assistant",
        error: errorMessage,
        content: "Sorry, I'm having trouble responding right now." 
      },
      { status: 500 }
    );
  }
}
