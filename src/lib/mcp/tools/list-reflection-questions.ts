import { defineTool } from "@lovable.dev/mcp-js";
import { REFLECTION_QUESTIONS } from "@/lib/chapters";

export default defineTool({
  name: "list_reflection_questions",
  title: "List reflection questions",
  description:
    "List the open reflection questions used in the game's reflection mode for educational follow-up.",
  inputSchema: {},
  annotations: { readOnlyHint: true, idempotentHint: true, openWorldHint: false },
  handler: () => ({
    content: [{ type: "text", text: REFLECTION_QUESTIONS.map((q, i) => `${i + 1}. ${q}`).join("\n") }],
    structuredContent: { questions: REFLECTION_QUESTIONS },
  }),
});
