import { NextRequest } from 'next/server';
import { getChatPrompt } from './prompt';

// Enable edge runtime for Cloudflare Pages / Vercel Edge compatibility
export const runtime = 'edge';

// Try multiple edge regions in order of proximity to Philippines
export const preferredRegion = ['sin1', 'hkg1', 'syd1', 'iad1'];

// Active Google Gemini models in priority order for automatic failover cycling
export const ACTIVE_GEMINI_MODELS = [
  'gemini-2.5-flash',
  'gemini-3.5-flash-lite',
  'gemini-flash-latest',
  'gemini-flash-lite-latest',
  'gemini-3.5-flash',
  'gemini-3.8-flash',
  'gemini-2.5-pro',
  'gemini-pro-latest',
];

// Enhanced API key retrieval supporting multiple deployment platforms
const getApiKey = () => {
  return (
    process.env.GEMINI_API_KEY ||
    (typeof process.env.NEXT_PUBLIC_GEMINI_API_KEY !== 'undefined'
      ? process.env.NEXT_PUBLIC_GEMINI_API_KEY
      : '')
  );
};

// Better Cloudflare environment detection
const isCloudflareEnv = () => {
  return (
    typeof process.env.CF_PAGES !== 'undefined' ||
    typeof process.env.CLOUDFLARE_PAGES !== 'undefined' ||
    typeof process.env.CF_WORKER !== 'undefined'
  );
};

interface GeminiResult {
  text: string;
  modelUsed: string;
}

/**
 * Cycles through active Gemini models when one returns high demand (503),
 * rate limits (429), not found (404), or empty response.
 */
async function generateWithActiveGeminiCycle(
  contents: Array<{ role: string; parts: Array<{ text: string }> }>,
  systemPrompt: string,
  apiKey: string,
  requestId: string
): Promise<GeminiResult> {
  let lastError: Error | null = null;

  for (const model of ACTIVE_GEMINI_MODELS) {
    try {
      console.log(`[${requestId}] [Gemini Cycle] Trying model: ${model}`);
      const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${apiKey}`;

      const payload = {
        contents,
        systemInstruction: {
          parts: [{ text: systemPrompt }],
        },
        generationConfig: {
          maxOutputTokens: 400,
          temperature: 0.7,
        },
      };

      const controller = new AbortController();
      const timeoutMs = isCloudflareEnv() ? 12000 : 9000;
      const timeoutId = setTimeout(() => controller.abort(), timeoutMs);

      const response = await fetch(url, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(payload),
        signal: controller.signal,
      });

      clearTimeout(timeoutId);

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        const errorMsg =
          errorData?.error?.message || `HTTP ${response.status} ${response.statusText}`;
        console.warn(
          `[${requestId}] [Gemini Cycle] Model '${model}' failed with status ${response.status}: ${errorMsg}. Cycling to next active model...`
        );
        lastError = new Error(`Model ${model} failed (${response.status}): ${errorMsg}`);
        continue;
      }

      const data = await response.json();
      const replyText = data.candidates?.[0]?.content?.parts?.[0]?.text;

      if (!replyText || typeof replyText !== 'string' || replyText.trim() === '') {
        console.warn(
          `[${requestId}] [Gemini Cycle] Model '${model}' returned empty candidate. Cycling to next active model...`
        );
        lastError = new Error(`Model ${model} returned empty content`);
        continue;
      }

      console.log(`[${requestId}] [Gemini Cycle] Success with model: ${model}`);
      return {
        text: replyText.trim(),
        modelUsed: model,
      };
    } catch (err: any) {
      console.warn(
        `[${requestId}] [Gemini Cycle] Error on model '${model}': ${err.message}. Cycling to next active model...`
      );
      lastError = err;
    }
  }

  // Optional: Cloudflare Workers AI fallback if credentials exist
  const cfToken = process.env.CLOUDFLARE_API_TOKEN;
  const cfAccountId = process.env.CLOUDFLARE_ACCOUNT_ID;
  if (cfToken && cfAccountId && cfAccountId !== 'YOUR_ACCOUNT_ID') {
    try {
      console.log(`[${requestId}] Trying Cloudflare Workers AI fallback...`);
      const lastUserText =
        contents.findLast((msg) => msg.role === 'user')?.parts[0]?.text || '';
      const cfRes = await fetch(
        `https://api.cloudflare.com/client/v4/accounts/${cfAccountId}/ai/run/@cf/google/gemma-7b-it`,
        {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${cfToken}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            messages: [
              { role: 'system', content: systemPrompt },
              { role: 'user', content: lastUserText },
            ],
          }),
        }
      );

      if (cfRes.ok) {
        const cfResult = await cfRes.json();
        const cfResponse = cfResult?.result?.response;
        if (cfResponse) {
          return {
            text: cfResponse,
            modelUsed: 'cloudflare-gemma-7b-it',
          };
        }
      }
    } catch (cfErr: any) {
      console.error(`[${requestId}] Cloudflare AI fallback failed:`, cfErr.message);
    }
  }

  throw new Error(
    `All active Gemini models failed to generate content. Last error: ${lastError?.message}`
  );
}

/**
 * Adds CORS and cache control headers to the response
 */
function addResponseHeaders(response: Response): Response {
  response.headers.set('Access-Control-Allow-Origin', '*');
  response.headers.set('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
  response.headers.set(
    'Access-Control-Allow-Headers',
    'Content-Type, Authorization, X-Requested-With'
  );
  response.headers.set('Access-Control-Max-Age', '86400');
  response.headers.set(
    'Cache-Control',
    'no-store, no-cache, must-revalidate, proxy-revalidate, private'
  );
  response.headers.set('Pragma', 'no-cache');
  response.headers.set('Expires', '0');
  response.headers.set('X-Response-Time', Date.now().toString());

  return response;
}

// OPTIONS handling for CORS preflights
export async function OPTIONS() {
  return addResponseHeaders(new Response(null, { status: 204 }));
}

// Next.js POST handler
export async function POST(req: NextRequest) {
  return handleRequest(req);
}

// Main request handler
async function handleRequest(req: NextRequest | Request) {
  const requestId = Math.random().toString(36).substring(2, 9);

  try {
    const apiKey = getApiKey();
    if (!apiKey) {
      console.error(`[${requestId}] GEMINI_API_KEY is not configured`);
      return addResponseHeaders(
        new Response(
          JSON.stringify({
            role: 'assistant',
            error: 'Missing GEMINI_API_KEY',
            content: "Sorry, I couldn't connect to my AI brain right now. Please try again soon!",
            timestamp: new Date().toISOString(),
          }),
          { status: 500, headers: { 'Content-Type': 'application/json' } }
        )
      );
    }

    let requestData: any = {};
    try {
      requestData = await req.json();
    } catch {
      return addResponseHeaders(
        new Response(
          JSON.stringify({
            role: 'assistant',
            error: 'Invalid JSON request format',
            content: "Sorry, I couldn't read that message properly. Please try again!",
            timestamp: new Date().toISOString(),
          }),
          { status: 400, headers: { 'Content-Type': 'application/json' } }
        )
      );
    }

    const { messages, needsResearch, theme, themeChanged } = requestData;

    // Handle research simulation message
    if (needsResearch) {
      return addResponseHeaders(
        new Response(
          JSON.stringify({
            role: 'assistant',
            content: 'Let me look it up on google real quick...',
            isResearching: true,
            timestamp: new Date().toISOString(),
          }),
          { headers: { 'Content-Type': 'application/json' } }
        )
      );
    }

    if (!messages || !Array.isArray(messages) || messages.length === 0) {
      return addResponseHeaders(
        new Response(
          JSON.stringify({
            role: 'assistant',
            error: 'No messages provided',
            content: 'Yo! Send me a message and let’s talk!',
            timestamp: new Date().toISOString(),
          }),
          { status: 400, headers: { 'Content-Type': 'application/json' } }
        )
      );
    }

    const validatedTheme = theme === 'light' ? 'light' : 'dark';
    const systemPrompt = getChatPrompt(validatedTheme);

    // Keep up to 6 recent messages for good context while staying fast
    const recentMessages = messages.slice(-6);

    const formattedContents: Array<{ role: string; parts: Array<{ text: string }> }> = [];

    recentMessages.forEach((msg: any) => {
      if (msg && typeof msg.content === 'string' && msg.content.trim()) {
        formattedContents.push({
          role: msg.role === 'assistant' || msg.role === 'model' ? 'model' : 'user',
          parts: [{ text: msg.content.trim() }],
        });
      }
    });

    if (themeChanged) {
      formattedContents.push({
        role: 'user',
        parts: [{ text: `[System Note: User switched to ${validatedTheme} theme mode]` }],
      });
    }

    // Ensure contents start with a 'user' turn for Gemini API compliance
    const firstUserIdx = formattedContents.findIndex((m) => m.role === 'user');
    const validContents =
      firstUserIdx !== -1 ? formattedContents.slice(firstUserIdx) : formattedContents;

    if (validContents.length === 0) {
      validContents.push({
        role: 'user',
        parts: [{ text: 'Hello!' }],
      });
    }

    // Generate response using active Gemini model failover cycling
    const result = await generateWithActiveGeminiCycle(
      validContents,
      systemPrompt,
      apiKey,
      requestId
    );

    return addResponseHeaders(
      new Response(
        JSON.stringify({
          role: 'assistant',
          content: result.text,
          modelUsed: result.modelUsed,
          timestamp: new Date().toISOString(),
        }),
        { status: 200, headers: { 'Content-Type': 'application/json' } }
      )
    );
  } catch (error: any) {
    console.error(`[${requestId}] Chat API error:`, error.message);

    return addResponseHeaders(
      new Response(
        JSON.stringify({
          role: 'assistant',
          content:
            "My fault gang, nagka-issue saglit sa AI engine. Subukan mo ulit maya-maya o magtanong ulit!",
          error: error?.message || 'Chat generation failed',
          timestamp: new Date().toISOString(),
        }),
        { status: 200, headers: { 'Content-Type': 'application/json' } }
      )
    );
  }
}

// Health check endpoints
export async function GET() {
  return addResponseHeaders(
    new Response(JSON.stringify({ status: 'ok', activeModels: ACTIVE_GEMINI_MODELS }), {
      headers: { 'Content-Type': 'application/json' },
    })
  );
}
