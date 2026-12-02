import { describe, expect, it } from "vitest";
import { renderAsciiToSvg } from "@/lib/ascii/render-svg";
import type { AsciiResult, AsciiSettings } from "@/types/ascii";

const result: AsciiResult = {
  columns: 2,
  rows: 1,
  cells: [
    [
      { character: "<", red: 255, green: 255, blue: 255, alpha: 255 },
      { character: "&", red: 0, green: 255, blue: 255, alpha: 128 },
    ],
  ],
  sourceWidth: 2,
  sourceHeight: 1,
  characterAspectRatio: 0.55,
};

const settings: AsciiSettings = {
  columns: 2,
  characterSet: "@# ",
  outputMode: "color",
  foregroundColor: "#ffffff",
  backgroundColor: "#000000",
  brightness: 0,
  contrast: 0,
  invert: false,
  transparentBackground: false,
  crop: "original",
};

describe("renderAsciiToSvg", () => {
  it("creates standalone svg output and escapes text content", () => {
    const svg = renderAsciiToSvg(result, settings, { fontSize: 16, padding: 8 });

    expect(svg).toContain("<?xml version=\"1.0\" encoding=\"UTF-8\"?>");
    expect(svg).toContain("<svg ");
    expect(svg).toContain("&lt;");
    expect(svg).toContain("&amp;");
    expect(svg).toContain("<rect width=\"100%\" height=\"100%\" fill=\"#000000\" />");
  });

  it("keeps partial transparency as fill-opacity", () => {
    const svg = renderAsciiToSvg(result, settings, { fontSize: 16, padding: 8 });

    expect(svg).toContain('fill="#00ffff" fill-opacity="0.5"');
  });

  it("merges same-colored neighbours into one positioned run per row", () => {
    const white = { red: 255, green: 255, blue: 255, alpha: 255 };
    const svg = renderAsciiToSvg(
      {
        ...result,
        columns: 4,
        cells: [
          [
            { ...white, character: "a" },
            { ...white, character: "b" },
            { ...white, character: " " },
            { ...white, character: "c" },
          ],
        ],
      },
      settings,
      { fontSize: 10, padding: 0 },
    );

    expect(svg.match(/<text /g)).toHaveLength(1);
    expect(svg).toContain('<tspan x="0 6.2" fill="#ffffff">ab</tspan>');
    expect(svg).toContain('<tspan x="18.6" fill="#ffffff">c</tspan>');
  });

  it("omits the background rectangle for transparent exports", () => {
    const svg = renderAsciiToSvg(result, {
      ...settings,
      transparentBackground: true,
    });

    expect(svg).not.toContain("<rect width=\"100%\" height=\"100%\"");
  });
});
