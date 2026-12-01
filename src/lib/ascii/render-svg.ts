import {
  ASCII_FONT_FAMILY,
  CELL_WIDTH_FACTOR,
  DEFAULT_LINE_HEIGHT,
  DEFAULT_PADDING,
} from "@/lib/ascii/render-constants";
import type { AsciiCell, AsciiResult, AsciiSettings } from "@/types/ascii";

export type SvgRenderOptions = {
  fontSize?: number;
  lineHeight?: number;
  padding?: number;
};

export function escapeXml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/\"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

function formatNumber(value: number): string {
  return String(Math.round(value * 100) / 100);
}

function toHex(cell: AsciiCell): string {
  return `#${[cell.red, cell.green, cell.blue]
    .map((channel) => channel.toString(16).padStart(2, "0"))
    .join("")}`;
}

function fillAttributes(cell: AsciiCell): string {
  const fill = `fill="${toHex(cell)}"`;

  if (cell.alpha >= 255) {
    return fill;
  }

  return `${fill} fill-opacity="${formatNumber(Math.max(0, cell.alpha) / 255)}"`;
}

/**
 * Renders one `<text>` per row. Consecutive visible cells that share a color
 * become a single `<tspan>` whose `x` list pins every glyph to its grid column,
 * so alignment never depends on the viewer's font metrics.
 */
export function renderAsciiToSvg(
  result: AsciiResult,
  settings: AsciiSettings,
  options: SvgRenderOptions = {},
): string {
  const fontSize = options.fontSize ?? 16;
  const lineHeight = options.lineHeight ?? DEFAULT_LINE_HEIGHT;
  const padding = options.padding ?? DEFAULT_PADDING;
  const cellWidth = fontSize * CELL_WIDTH_FACTOR;
  const lineHeightPx = fontSize * lineHeight;
  const width = Math.ceil(result.columns * cellWidth + padding * 2);
  const height = Math.ceil(result.rows * lineHeightPx + padding * 2);
  const rowElements: string[] = [];

  for (let rowIndex = 0; rowIndex < result.rows; rowIndex += 1) {
    const row = result.cells[rowIndex] ?? [];
    const spans: string[] = [];
    let runFill = "";
    let runX: string[] = [];
    let runText = "";

    const flushRun = () => {
      if (runText) {
        spans.push(`<tspan x="${runX.join(" ")}" ${runFill}>${escapeXml(runText)}</tspan>`);
      }

      runFill = "";
      runX = [];
      runText = "";
    };

    for (let columnIndex = 0; columnIndex < result.columns; columnIndex += 1) {
      const cell = row[columnIndex];

      if (!cell || cell.character === " ") {
        flushRun();
        continue;
      }

      const fill = fillAttributes(cell);

      if (fill !== runFill) {
        flushRun();
        runFill = fill;
      }

      runX.push(formatNumber(padding + columnIndex * cellWidth));
      runText += cell.character;
    }

    flushRun();

    if (spans.length > 0) {
      const y = formatNumber(padding + rowIndex * lineHeightPx + fontSize);
      rowElements.push(`<text y="${y}">${spans.join("")}</text>`);
    }
  }

  const background = settings.transparentBackground
    ? ""
    : `<rect width="100%" height="100%" fill="${escapeXml(settings.backgroundColor)}" />`;

  return [
    `<?xml version="1.0" encoding="UTF-8"?>`,
    `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}" role="img" aria-label="Charly ASCII avatar" font-family="${escapeXml(ASCII_FONT_FAMILY)}" font-size="${formatNumber(fontSize)}">`,
    background,
    ...rowElements,
    `</svg>`,
  ]
    .filter(Boolean)
    .join("\n");
}
