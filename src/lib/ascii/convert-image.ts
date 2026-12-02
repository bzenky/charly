import type { AsciiResult, AsciiSettings, CropShape } from "@/types/ascii";
import { CHARACTER_ASPECT_RATIO } from "@/lib/ascii/render-constants";

export type RgbColor = {
  red: number;
  green: number;
  blue: number;
};

export function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

export function calculateBrightness(
  red: number,
  green: number,
  blue: number,
): number {
  return 0.2126 * red + 0.7152 * green + 0.0722 * blue;
}

export function isDarkColor(color: RgbColor): boolean {
  return calculateBrightness(color.red, color.green, color.blue) < 128;
}

export function adjustChannel(
  value: number,
  brightness: number,
  contrast: number,
): number {
  const contrastFactor = (contrast + 100) / 100;
  const contrasted = ((value / 255 - 0.5) * contrastFactor + 0.5) * 255;
  const brightened = contrasted + (brightness / 100) * 255;

  return clamp(Math.round(brightened), 0, 255);
}

export function parseHexColor(color: string): RgbColor {
  const normalized = color.trim().replace(/^#/, "");

  if (/^[0-9a-fA-F]{3}$/.test(normalized)) {
    return {
      red: Number.parseInt(normalized[0] + normalized[0], 16),
      green: Number.parseInt(normalized[1] + normalized[1], 16),
      blue: Number.parseInt(normalized[2] + normalized[2], 16),
    };
  }

  if (/^[0-9a-fA-F]{6}$/.test(normalized)) {
    return {
      red: Number.parseInt(normalized.slice(0, 2), 16),
      green: Number.parseInt(normalized.slice(2, 4), 16),
      blue: Number.parseInt(normalized.slice(4, 6), 16),
    };
  }

  return { red: 0, green: 0, blue: 0 };
}

export function compositeRgba(
  foreground: RgbColor,
  alpha: number,
  background: RgbColor,
): RgbColor {
  const normalizedAlpha = clamp(alpha / 255, 0, 1);

  return {
    red: Math.round(
      foreground.red * normalizedAlpha + background.red * (1 - normalizedAlpha),
    ),
    green: Math.round(
      foreground.green * normalizedAlpha + background.green * (1 - normalizedAlpha),
    ),
    blue: Math.round(
      foreground.blue * normalizedAlpha + background.blue * (1 - normalizedAlpha),
    ),
  };
}

export function calculateRows(
  columns: number,
  imageWidth: number,
  imageHeight: number,
  characterAspectRatio = CHARACTER_ASPECT_RATIO,
): number {
  if (columns <= 0 || imageWidth <= 0 || imageHeight <= 0) {
    return 1;
  }

  return Math.max(
    1,
    Math.round(columns * (imageHeight / imageWidth) * characterAspectRatio),
  );
}

export function getCharacter(
  brightness: number,
  characters: string,
  invert: boolean,
): string {
  const normalizedCharacters = characters.length > 0 ? characters : " ";
  const normalizedBrightness = clamp(brightness / 255, 0, 1);
  const value = invert ? 1 - normalizedBrightness : normalizedBrightness;
  const index = Math.min(
    normalizedCharacters.length - 1,
    Math.floor(value * normalizedCharacters.length),
  );

  return normalizedCharacters[index] ?? " ";
}

export type SourceRect = { x: number; y: number; width: number; height: number };

/** The part of the image to convert: everything, or a centered square for square and circle crops. */
export function getSourceRect(width: number, height: number, crop: CropShape): SourceRect {
  if (crop === "original") {
    return { x: 0, y: 0, width, height };
  }

  const side = Math.min(width, height);
  return { x: (width - side) / 2, y: (height - side) / 2, width: side, height: side };
}

/**
 * Fraction of a grid cell inside the ellipse inscribed in the grid, sampled
 * `samples`² times so edge cells fade instead of stair-stepping. Rows are
 * aspect-corrected, so the ellipse renders as a circle.
 */
export function circleCoverage(
  column: number,
  row: number,
  columns: number,
  rows: number,
  samples = 4,
): number {
  let inside = 0;

  for (let sampleY = 0; sampleY < samples; sampleY += 1) {
    for (let sampleX = 0; sampleX < samples; sampleX += 1) {
      const x = ((column + (sampleX + 0.5) / samples) / columns) * 2 - 1;
      const y = ((row + (sampleY + 0.5) / samples) / rows) * 2 - 1;

      if (x * x + y * y <= 1) {
        inside += 1;
      }
    }
  }

  return inside / (samples * samples);
}

export function convertImageToAscii(
  image: HTMLImageElement,
  settings: AsciiSettings,
): AsciiResult {
  const columns = clamp(Math.round(settings.columns), 20, 120);
  const source = getSourceRect(
    image.naturalWidth || image.width,
    image.naturalHeight || image.height,
    settings.crop,
  );
  const rows = calculateRows(columns, source.width, source.height);
  const canvas = document.createElement("canvas");
  const context = canvas.getContext("2d", { willReadFrequently: true });

  if (!context) {
    throw new Error("Canvas is not available in this browser.");
  }

  canvas.width = columns;
  canvas.height = rows;
  context.clearRect(0, 0, columns, rows);
  context.drawImage(image, source.x, source.y, source.width, source.height, 0, 0, columns, rows);

  const imageData = context.getImageData(0, 0, columns, rows);
  const cells = [] as AsciiResult["cells"];
  const backgroundColor = parseHexColor(settings.backgroundColor);
  const foregroundColor = parseHexColor(settings.foregroundColor);
  const brightnessBackground = settings.transparentBackground
    ? { red: 255, green: 255, blue: 255 }
    : backgroundColor;
  const characters = settings.characterSet || " ";
  // Dense characters read as "bright" on a dark background, so flip the ramp there.
  const invert =
    settings.invert !== (!settings.transparentBackground && isDarkColor(backgroundColor));

  for (let rowIndex = 0; rowIndex < rows; rowIndex += 1) {
    const row = [] as AsciiResult["cells"][number];

    for (let columnIndex = 0; columnIndex < columns; columnIndex += 1) {
      const pixelIndex = (rowIndex * columns + columnIndex) * 4;
      const mask =
        settings.crop === "circle" ? circleCoverage(columnIndex, rowIndex, columns, rows) : 1;
      const sourceAlpha = Math.round(imageData.data[pixelIndex + 3] * mask);
      const sampledColor = {
        red: adjustChannel(
          imageData.data[pixelIndex],
          settings.brightness,
          settings.contrast,
        ),
        green: adjustChannel(
          imageData.data[pixelIndex + 1],
          settings.brightness,
          settings.contrast,
        ),
        blue: adjustChannel(
          imageData.data[pixelIndex + 2],
          settings.brightness,
          settings.contrast,
        ),
      };
      const brightnessSample = compositeRgba(
        sampledColor,
        sourceAlpha,
        brightnessBackground,
      );
      const brightness = calculateBrightness(
        brightnessSample.red,
        brightnessSample.green,
        brightnessSample.blue,
      );
      const character =
        sourceAlpha < 12 ? " " : getCharacter(brightness, characters, invert);
      const displayColor =
        settings.outputMode === "monochrome" ? foregroundColor : sampledColor;
      const finalColor = settings.transparentBackground
        ? displayColor
        : compositeRgba(displayColor, sourceAlpha, backgroundColor);
      const finalAlpha = settings.transparentBackground ? sourceAlpha : 255;

      row.push({
        character,
        red: finalColor.red,
        green: finalColor.green,
        blue: finalColor.blue,
        alpha: finalAlpha,
      });
    }

    cells.push(row);
  }

  return {
    columns,
    rows,
    cells,
    sourceWidth: source.width,
    sourceHeight: source.height,
    characterAspectRatio: CHARACTER_ASPECT_RATIO,
  };
}
