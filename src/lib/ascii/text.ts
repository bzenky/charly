import type { AsciiResult } from "@/types/ascii";

/** Plain-text art with blank edge rows and the shared left indent removed. */
export function asciiToText(result: AsciiResult): string {
  const lines = result.cells.map((row) =>
    row.map((cell) => cell.character).join("").trimEnd(),
  );
  const first = lines.findIndex((line) => line.length > 0);

  if (first === -1) {
    return "";
  }

  const last = lines.findLastIndex((line) => line.length > 0);
  const kept = lines.slice(first, last + 1);
  const indent = Math.min(
    ...kept.filter((line) => line.length > 0).map((line) => line.search(/\S/)),
  );

  return kept.map((line) => line.slice(indent)).join("\n");
}

/** Wraps text in a fenced block that is longer than any backtick run inside it. */
export function createTextSnippet(text: string): string {
  const longestBacktickRun = Math.max(0, ...(text.match(/`+/g) ?? []).map((run) => run.length));
  const fence = "`".repeat(Math.max(3, longestBacktickRun + 1));

  return `${fence}text\n${text}\n${fence}`;
}
