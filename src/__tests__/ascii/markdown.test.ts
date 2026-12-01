import { describe, expect, it } from "vitest";
import { createMarkdownSnippet } from "@/lib/ascii/markdown";

describe("createMarkdownSnippet", () => {
  it("defaults to the ./assets folder", () => {
    expect(createMarkdownSnippet("me.svg")).toBe("![Charly ASCII Avatar](./assets/me.svg)");
  });

  it("uses a custom folder and ignores trailing slashes", () => {
    expect(createMarkdownSnippet("me.svg", " docs/img/ ")).toBe(
      "![Charly ASCII Avatar](docs/img/me.svg)",
    );
  });

  it("points at the repository root when the folder is empty", () => {
    expect(createMarkdownSnippet("me.svg", "")).toBe("![Charly ASCII Avatar](me.svg)");
  });

  it("encodes spaces so the link stays valid", () => {
    expect(createMarkdownSnippet("me.svg", "my images")).toBe(
      "![Charly ASCII Avatar](my%20images/me.svg)",
    );
  });
});
