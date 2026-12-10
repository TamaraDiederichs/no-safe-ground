import { defineMcp } from "@lovable.dev/mcp-js";
import listChapters from "./tools/list-chapters";
import getChapter from "./tools/get-chapter";
import listCharacters from "./tools/list-characters";
import listMemoryObjects from "./tools/list-memory-objects";
import getMemoryObject from "./tools/get-memory-object";
import listReflectionQuestions from "./tools/list-reflection-questions";

export default defineMcp({
  name: "no-safe-ground",
  title: "NO SAFE GROUND",
  version: "0.1.0",
  instructions:
    "Read-only tools for the serious game 'No Safe Ground' — a narrative game about persecution, survival and remembrance. Browse the eight-chapter story (list_chapters, get_chapter), its characters (list_characters), the collectible memory archive (list_memory_objects, get_memory_object) and the reflection questions used for educational follow-up.",
  tools: [
    listChapters,
    getChapter,
    listCharacters,
    listMemoryObjects,
    getMemoryObject,
    listReflectionQuestions,
  ],
});
