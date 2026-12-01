import { describe, expect, it } from "vitest";
import { asciiToText, createTextSnippet } from "@/lib/ascii/text";
import type { AsciiResult } from "@/types/ascii";

function resultFromRows(rows: string[]): AsciiResult {
  return {
    columns: rows[0].length,
    rows: rows.length,
    cells: rows.map((row) =>
      [...row].map((character) => ({ character, red: 0, green: 0, blue: 0, alpha: 255 })),
    ),
    sourceWidth: 1,
    sourceHeight: 1,
    characterAspectRatio: 0.5,
  };
}

describe("ascii text export", () => {
  it("joins rows and trims trailing spaces", () => {
    expect(asciiToText(resultFromRows([" @@ ", "@  @"]))).toBe(" @@\n@  @");
  });

  it("drops blank edge rows and the shared left indent", () => {
    expect(asciiToText(resultFromRows(["     ", "  @  ", "     ", "   @@", "     "]))).toBe(
      "@\n\n @@",
    );
  });

  it("returns an empty string when every cell is blank", () => {
    expect(asciiToText(resultFromRows(["  ", "  "]))).toBe("");
  });

  it("fences text in a markdown code block", () => {
    expect(createTextSnippet("@@")).toBe("```text\n@@\n```");
  });

  it("uses a longer fence when the art contains backtick runs", () => {
    expect(createTextSnippet("a```b")).toBe("````text\na```b\n````");
  });
});
