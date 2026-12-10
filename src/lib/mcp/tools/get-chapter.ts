import { defineTool, ToolError } from "@lovable.dev/mcp-js";
import { z } from "zod";
import { CHAPTERS } from "@/lib/chapters";

export default defineTool({
  name: "get_chapter",
  title: "Get chapter",
  description:
    "Get one chapter in full: historical context plus every narrative beat, dialogue line and decision with its choices.",
  inputSchema: {
    id: z.string().min(1).describe("Chapter id, e.g. 'ch1'. Use list_chapters to discover ids."),
  },
  annotations: { readOnlyHint: true, idempotentHint: true, openWorldHint: false },
  handler: ({ id }) => {
    const chapter = CHAPTERS.find((c) => c.id === id);
    if (!chapter) throw new ToolError(`No chapter with id "${id}".`);
    const payload = {
      ...chapter,
      beats: chapter.beats.map((b) => ({
        id: b.id,
        kind: b.kind,
        speaker: b.speaker,
        text: b.text,
        envDetail: b.envDetail,
        memoryId: b.memoryId,
        choices: b.choices?.map((c) => ({
          id: c.id,
          label: c.label,
          reflection: c.reflection,
          echoesIn: c.echoesIn,
        })),
      })),
    };
    return {
      content: [{ type: "text", text: JSON.stringify(payload, null, 2) }],
      structuredContent: { chapter: payload },
    };
  },
});
