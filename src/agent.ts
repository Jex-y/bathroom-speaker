import Anthropic from "@anthropic-ai/sdk";
import type { MessageParam } from "@anthropic-ai/sdk/resources/messages.js";
import { toolDefinitions, executeTool } from "./tools/index.js";
import { DJ_SYSTEM_PROMPT } from "./prompt.js";

const anthropic = new Anthropic();

const MAX_HISTORY = 40;

// Conversation history shared across the session
const messages: MessageParam[] = [];

function pruneHistory(): void {
  if (messages.length > MAX_HISTORY) {
    // Keep the most recent messages, drop oldest
    messages.splice(0, messages.length - MAX_HISTORY);
    // Ensure first message is a user message (API requirement)
    while (messages.length > 0 && messages[0].role !== "user") {
      messages.shift();
    }
  }
}

export async function handleMessage(
  userMessage: string,
  slackUserId?: string,
): Promise<string> {
  const content = slackUserId
    ? `[Message from <@${slackUserId}>]: ${userMessage}`
    : userMessage;

  messages.push({ role: "user", content });
  pruneHistory();

  let response = await anthropic.messages.create({
    model: "claude-sonnet-4-6",
    max_tokens: 1024,
    system: DJ_SYSTEM_PROMPT,
    tools: toolDefinitions,
    messages,
  });

  // Tool use loop
  while (response.stop_reason === "tool_use") {
    messages.push({ role: "assistant", content: response.content });

    const toolResults = await Promise.all(
      response.content
        .filter(
          (block): block is Anthropic.ToolUseBlock => block.type === "tool_use",
        )
        .map(async (toolUse) => {
          console.log(
            `  [tool] ${toolUse.name}(${JSON.stringify(toolUse.input)})`,
          );
          const result = await executeTool(
            toolUse.name,
            toolUse.input as Record<string, any>,
          );
          return {
            type: "tool_result" as const,
            tool_use_id: toolUse.id,
            content: result,
          };
        }),
    );

    messages.push({ role: "user", content: toolResults });

    response = await anthropic.messages.create({
      model: "claude-sonnet-4-6",
      max_tokens: 1024,
      system: DJ_SYSTEM_PROMPT,
      tools: toolDefinitions,
      messages,
    });
  }

  // Extract text response
  messages.push({ role: "assistant", content: response.content });

  const text = response.content
    .filter((block): block is Anthropic.TextBlock => block.type === "text")
    .map((block) => block.text)
    .join("\n");

  return text;
}
