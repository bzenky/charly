export const DEFAULT_IMAGE_FOLDER = "./assets";

export function createMarkdownSnippet(fileName: string, folder = DEFAULT_IMAGE_FOLDER): string {
  const normalizedFolder = folder.trim().replace(/\/+$/, "");
  const path = normalizedFolder ? `${normalizedFolder}/${fileName}` : fileName;

  return `![Charly ASCII Avatar](${encodeURI(path)})`;
}
