import { defineTool } from "@lovable.dev/mcp-js";
import { CHAPTERS } from "@/lib/chapters";

export default defineTool({
  name: "list_chapters",
  title: "List chapters",
  description:
    "List the eight narrative chapters of the serious game 'No Safe Ground' with number, title, year, place, theme and mechanic.",
  inputSchema: {},
  annotations: { readOnlyHint: true, idempotentHint: true, openWorldHint: false },
  handler: () => {
    const rows = CHAPTERS.map((c) => ({
      id: c.id,
      number: c.number,
      title: c.title,
      subtitle: c.subtitle,
      year: c.year,
      place: c.place,
      theme: c.theme,
      mechanic: c.mechanic,
    }));
    return {
      content: [{ type: "text", text: JSON.stringify(rows, null, 2) }],
      structuredContent: { chapters: rows },
    };
  },
});
