"use client";

export type CopyFeedback = { tone: "success" | "error"; message: string };

type MarkdownSnippetProps = {
  snippet: string;
  disabled: boolean;
  textDisabled: boolean;
  copyFeedback: CopyFeedback | null;
  onCopy: () => void | Promise<void>;
  onCopyText: () => void | Promise<void>;
};

export function MarkdownSnippet({
  snippet,
  disabled,
  textDisabled,
  copyFeedback,
  onCopy,
  onCopyText,
}: MarkdownSnippetProps) {
  return (
    <section
      aria-disabled={disabled}
      className={`min-w-0 rounded-3xl border p-5 shadow-lg shadow-slate-950/10 transition ${
        disabled
          ? "border-slate-800/70 bg-slate-900/40 opacity-60"
          : "border-slate-800 bg-slate-900/70"
      } transition-colors duration-200`}
    >
      <div className="mb-4 flex items-start justify-between gap-3">
        <div>
          <h2 className="text-base font-semibold text-white">5. Markdown snippet</h2>
          <p className="mt-1 text-sm text-slate-300">
            Copy this after exporting and adding the file to your repository.
          </p>
        </div>
        <button
          type="button"
          onClick={() => {
            void onCopy();
          }}
          disabled={disabled}
          className="rounded-2xl border border-slate-700 bg-slate-950/50 px-3 py-2 text-sm font-medium text-slate-100 transition-all duration-200 hover:border-slate-500 hover:bg-slate-950 disabled:cursor-not-allowed disabled:border-slate-800 disabled:text-slate-400"
        >
          Copy
        </button>
      </div>

      <pre className="max-w-full overflow-x-auto rounded-2xl border border-slate-800 bg-slate-950/70 p-4 text-sm text-cyan-100 transition-colors duration-200">
        <code>
          {disabled
            ? "Upload an image to generate a Markdown snippet."
            : snippet}
        </code>
      </pre>

      <div
        aria-hidden={!disabled}
        className={`overflow-hidden transition-all duration-300 ease-out ${
          disabled
            ? "mt-3 max-h-16 translate-y-0 opacity-100"
            : "max-h-0 -translate-y-1 opacity-0"
        }`}
      >
        <p className="text-sm text-slate-400">
          Export a file first, then copy the generated Markdown.
        </p>
      </div>

      <div className="mt-4 flex flex-col gap-3 rounded-2xl border border-slate-800 bg-slate-950/40 p-4 sm:flex-row sm:items-center sm:justify-between">
        <p className="text-sm text-slate-300">
          No image file? Paste the art as a text code block instead. Colors are dropped.
        </p>
        <button
          type="button"
          onClick={() => {
            void onCopyText();
          }}
          disabled={textDisabled}
          className="shrink-0 rounded-2xl border border-slate-700 bg-slate-950/50 px-3 py-2 text-sm font-medium text-slate-100 transition-all duration-200 hover:border-slate-500 hover:bg-slate-950 disabled:cursor-not-allowed disabled:border-slate-800 disabled:text-slate-400"
        >
          Copy as text
        </button>
      </div>

      <p
        role="status"
        className={`text-sm ${copyFeedback ? "mt-3" : ""} ${
          copyFeedback?.tone === "error" ? "text-rose-300" : "text-emerald-300"
        }`}
      >
        {copyFeedback?.message}
      </p>
    </section>
  );
}
