import { defineTool } from "@lovable.dev/mcp-js";
import { CHARACTERS } from "@/lib/chapters";

export default defineTool({
  name: "list_characters",
  title: "List characters",
  description: "List the game's characters with role, biography, fears, hopes and first appearance.",
  inputSchema: {},
  annotations: { readOnlyHint: true, idempotentHint: true, openWorldHint: false },
  handler: () => ({
    content: [{ type: "text", text: JSON.stringify(CHARACTERS, null, 2) }],
    structuredContent: { characters: CHARACTERS },
  }),
});
