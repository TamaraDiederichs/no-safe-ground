import { defineTool } from "@lovable.dev/mcp-js";
import { z } from "zod";
import { MEMORY_CATALOG } from "@/lib/memory-archive";

export default defineTool({
  name: "list_memory_objects",
  title: "List memory objects",
  description:
    "List the collectible memory objects (photos, letters, diary pages, drawings) of the memory archive, optionally filtered by act or category.",
  inputSchema: {
    akt: z.enum(["akt1", "akt2", "akt3", "akt4", "akt5"]).optional().describe("Filter by act."),
    category: z
      .enum(["photo", "letter", "diary", "drawing"])
      .optional()
      .describe("Filter by object category."),
  },
  annotations: { readOnlyHint: true, idempotentHint: true, openWorldHint: false },
  handler: ({ akt, category }) => {
    const rows = MEMORY_CATALOG.filter(
      (m) => (!akt || m.akt === akt) && (!category || m.category === category),
    ).map(({ id, akt: a, category: c, title, year, author, short }) => ({
      id,
      akt: a,
      category: c,
      title,
      year,
      author,
      short,
    }));
    return {
      content: [{ type: "text", text: JSON.stringify(rows, null, 2) }],
      structuredContent: { memories: rows, count: rows.length },
    };
  },
});
