import {
  AIMessage,
  SystemMessage,
  HumanMessage,
} from "@langchain/core/messages";
import { ChatMistralAI } from "@langchain/mistralai";
import { NextRequest } from "next/server";

// Initialize Mistral client
const mistral = new ChatMistralAI({
  model: "mistral-small-2506",
  apiKey: process.env.MISTRAL_API_KEY,
  temperature: 0.7,
});

// Validate environment
if (!process.env.MISTRAL_API_KEY) {
  console.error("Missing MISTRAL_API_KEY environment variable");
}

interface Message {
  role: string;
  content: string;
}

// Input validation
function validateMessages(messages: any): messages is Message[] {
  return (
    Array.isArray(messages) &&
    messages.length > 0 &&
    messages.every(
      (m) =>
        typeof m === "object" &&
        typeof m.role === "string" &&
        typeof m.content === "string" &&
        m.content.trim().length > 0 &&
        ["user", "assistant", "system"].includes(m.role)
    )
  );
}

// Rate limiting check (basic implementation)
const requestCounts = new Map<string, { count: number; resetTime: number }>();
const RATE_LIMIT = 30; // requests per minute
const RATE_WINDOW = 60 * 1000; // 1 minute

function checkRateLimit(ip: string): boolean {
  const now = Date.now();
  const record = requestCounts.get(ip);

  if (!record || now > record.resetTime) {
    requestCounts.set(ip, { count: 1, resetTime: now + RATE_WINDOW });
    return true;
  }

  if (record.count >= RATE_LIMIT) {
    return false;
  }

  record.count++;
  return true;
}

export async function POST(request: NextRequest) {
  try {
    // Basic rate limiting
    const ip =
      request.headers.get("x-forwarded-for") ||
      request.headers.get("x-real-ip") ||
      "unknown";
    if (!checkRateLimit(ip)) {
      return new Response(
        JSON.stringify({
          error: "Rate limit exceeded. Please try again later.",
        }),
        { status: 429, headers: { "Content-Type": "application/json" } }
      );
    }

    // Parse and validate request body
    let body;
    try {
      body = await request.json();
    } catch {
      return new Response(
        JSON.stringify({ error: "Invalid JSON in request body" }),
        { status: 400, headers: { "Content-Type": "application/json" } }
      );
    }

    const { messages } = body;

    if (!validateMessages(messages)) {
      return new Response(
        JSON.stringify({
          error:
            "Invalid messages format. Expected array of objects with role and content.",
        }),
        { status: 400, headers: { "Content-Type": "application/json" } }
      );
    }

    // Validate message count (prevent excessive context)
    if (messages.length > 20) {
      return new Response(
        JSON.stringify({ error: "Too many messages. Maximum 20 allowed." }),
        { status: 400, headers: { "Content-Type": "application/json" } }
      );
    }

    // Convert to LangChain message format
    const finalMessages = messages.map((msg: Message) => {
      const content = msg.content.trim();
      switch (msg.role) {
        case "user":
          return new HumanMessage(content);
        case "assistant":
          return new AIMessage(content);
        case "system":
          return new SystemMessage(content);
        default:
          throw new Error(`Unknown message role: ${msg.role}`);
      }
    });

    // Call Mistral API
    const result = await mistral.invoke(finalMessages);

    if (!result?.content) {
      throw new Error("Empty response from AI model");
    }

    return new Response(JSON.stringify({ result: result.content }), {
      status: 200,
      headers: {
        "Content-Type": "application/json",
        "Cache-Control": "no-cache",
      },
    });
  } catch (error: unknown) {
    console.error("POST /api/interview error:", error);

    const message =
      error instanceof Error ? error.message : "An unknown error occurred";
    const isRateLimitError = message.includes("rate limit");
    const status = isRateLimitError ? 429 : 500;

    return new Response(
      JSON.stringify({
        error:
          status === 500 ? "Internal server error. Please try again." : message,
      }),
      {
        status,
        headers: { "Content-Type": "application/json" },
      }
    );
  }
}
