import { defineTool, ToolError } from "@lovable.dev/mcp-js";
import { z } from "zod";
import { MEMORY_CATALOG } from "@/lib/memory-archive";

export default defineTool({
  name: "get_memory_object",
  title: "Get memory object",
  description: "Get the full text of one memory object from the archive.",
  inputSchema: {
    id: z.string().min(1).describe("Memory object id, e.g. 'photo.familie-1936'."),
  },
  annotations: { readOnlyHint: true, idempotentHint: true, openWorldHint: false },
  handler: ({ id }) => {
    const memory = MEMORY_CATALOG.find((m) => m.id === id);
    if (!memory) throw new ToolError(`No memory object with id "${id}".`);
    return {
      content: [{ type: "text", text: JSON.stringify(memory, null, 2) }],
      structuredContent: { memory },
    };
  },
});
