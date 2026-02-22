import Anthropic from "@anthropic-ai/sdk";
import { buildSystemPrompt } from "@/lib/prompts";
import { getReinforcement, shouldReinforce } from "@/lib/ruleReinforcement";
import { Mode } from "@/lib/types";

const anthropic = new Anthropic({
  apiKey: process.env.ANTHROPIC_API_KEY,
});

export async function POST(request: Request) {
  try {
    if (!process.env.ANTHROPIC_API_KEY || process.env.ANTHROPIC_API_KEY === "your-key-here") {
      return new Response(
        JSON.stringify({ error: "Code Guardian isn't connected yet. Add your API key to get started." }),
        { status: 500, headers: { "Content-Type": "application/json" } }
      );
    }

    const body = await request.json();
    const { mode, messages, fileName, additionalContext } = body;

    if (!mode || !messages || !Array.isArray(messages)) {
      return new Response(
        JSON.stringify({ error: "Something went wrong. Try again, or start a new conversation." }),
        { status: 400, headers: { "Content-Type": "application/json" } }
      );
    }

    const systemPrompt = buildSystemPrompt(mode);

    // Build messages for the API
    const apiMessages = messages.map(
      (msg: { role: string; content: string | unknown[] }, index: number) => {
        let content = msg.content;

        // For the first user message, prepend fileName and additionalContext
        if (index === 0 && msg.role === "user") {
          let prefix = "";
          if (fileName) prefix += `File: ${fileName}\n`;
          if (additionalContext) prefix += `Additional context: ${additionalContext}\n`;

          if (prefix) {
            if (typeof content === "string") {
              content = prefix + "\n" + content;
            } else if (Array.isArray(content)) {
              // Prepend text block to content array
              content = [{ type: "text", text: prefix }, ...content];
            }
          }
        }

        return { role: msg.role, content };
      }
    );

    // Rule reinforcement after 5th user message
    const userMessageCount = messages.filter((m: { role: string }) => m.role === "user").length;
    if (shouldReinforce(userMessageCount)) {
      const lastIndex = apiMessages.length - 1;
      if (apiMessages[lastIndex] && apiMessages[lastIndex].role === "user") {
        const reminder = getReinforcement(mode as Mode);
        const lastContent = apiMessages[lastIndex].content;

        if (typeof lastContent === "string") {
          apiMessages[lastIndex].content = lastContent + reminder;
        } else if (Array.isArray(lastContent)) {
          apiMessages[lastIndex].content = [
            ...lastContent,
            { type: "text", text: reminder },
          ];
        }
      }
    }

    // Stream from Claude
    const stream = await anthropic.messages.stream({
      model: "claude-sonnet-4-20250514",
      max_tokens: 8192,
      system: systemPrompt,
      messages: apiMessages as Anthropic.MessageParam[],
    });

    // Return as a readable stream
    const encoder = new TextEncoder();
    const readableStream = new ReadableStream({
      async start(controller) {
        try {
          for await (const event of stream) {
            if (
              event.type === "content_block_delta" &&
              event.delta.type === "text_delta"
            ) {
              controller.enqueue(encoder.encode(event.delta.text));
            }
          }
          controller.close();
        } catch (err) {
          controller.error(err);
        }
      },
    });

    return new Response(readableStream, {
      headers: {
        "Content-Type": "text/plain; charset=utf-8",
        "Transfer-Encoding": "chunked",
      },
    });
  } catch (error: unknown) {
    console.error("Chat API error:", error);

    const err = error as { status?: number; message?: string };

    if (err.status === 429) {
      return new Response(
        JSON.stringify({ error: "Whoa, slow down! Wait a few seconds and try again." }),
        { status: 429, headers: { "Content-Type": "application/json" } }
      );
    }

    if (err.status === 401) {
      return new Response(
        JSON.stringify({ error: "Code Guardian isn't connected yet. Check your API key." }),
        { status: 401, headers: { "Content-Type": "application/json" } }
      );
    }

    return new Response(
      JSON.stringify({ error: "Something went wrong. Try again, or start a new conversation." }),
      { status: 500, headers: { "Content-Type": "application/json" } }
    );
  }
}
