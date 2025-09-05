import { ChatGoogleGenerativeAI } from "@langchain/google-genai";
import {
  AIMessage,
  SystemMessage,
  HumanMessage,
} from "@langchain/core/messages";
import { z } from "zod";

const gemini = new ChatGoogleGenerativeAI({
  model: "gemini-2.5-flash",
  apiKey: process.env.GEMINI_API_KEY,
  temperature: 0.7,
});

const interviewSchema = z.object({
  mock_score: z
    .number()
    .describe("The mock score of the interview out of 100."),
  feedback: z
    .string()
    .describe("Overall feedback on the interview performance."),
  clarity: z
    .string()
    .describe("Assessment of the clarity and conciseness of the answers."),
  content_accuracy: z
    .string()
    .describe("Assessment of the factual correctness of the answers."),
  soft_skills: z
    .array(z.string())
    .describe("A list of notable soft skills demonstrated."),
  strengths: z
    .array(z.string())
    .describe("A list of key strengths observed during the interview."),
  weaknesses: z.array(z.string()).describe("A list of areas for improvement."),
  role_fit: z.object({
    level: z
      .string()
      .describe(
        "The assessed level of role fit (e.g., 'High', 'Medium', 'Low')."
      ),
    role_fit_score: z.number().describe("out of 100"),
    reason: z
      .string()
      .describe("A brief explanation for the role fit assessment."),
  }),
});

const structuredGemini = gemini.withStructuredOutput(interviewSchema, {
  includeRaw: true,
});

export async function POST(request: Request) {
  try {
    const {
      messages,
    }: {
      messages: Array<{ role: string; content: string }>;
    } = await request.json();

    console.log("messages: ", messages);

    if (
      !Array.isArray(messages) ||
      !messages.every(
        (m) => typeof m.role === "string" && typeof m.content === "string"
      )
    ) {
      return new Response(
        JSON.stringify({ error: "Invalid or missing messages array." }),
        { status: 400 }
      );
    }

    const finalMessages = messages.map((msg) => {
      switch (msg.role) {
        case "user":
          return new HumanMessage(msg.content);
        case "assistant":
          return new AIMessage(msg.content);
        case "system":
          return new SystemMessage(msg.content);
        default:
          console.warn("Unknown message role:", msg.role);
          return new SystemMessage("");
      }
    });

    const result = await structuredGemini.invoke(finalMessages);

    const parsedResponse = result.parsed;
    const rawResponse = result.raw;

    console.log("completeResponse: ", result);
    return new Response(JSON.stringify({ result: parsedResponse }), {
      status: 200,
    });
  } catch (error: unknown) {
    const message =
      error instanceof Error ? error.message : "An unknown error occurred.";
    console.error("POST /api route error:", error);
    return new Response(JSON.stringify({ error: message }), { status: 500 });
  }
}
