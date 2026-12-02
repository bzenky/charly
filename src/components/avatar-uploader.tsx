"use client";

import { useEffect, useEffectEvent, useId, useRef, useState, type FormEvent } from "react";
import { fetchGitHubAvatar, parseGitHubUsername } from "@/lib/ascii/github-avatar";
import type { CropShape } from "@/types/ascii";

type AvatarUploaderProps = {
  previewUrl: string | null;
  error: string | null;
  isLoading: boolean;
  onFileSelect: (file: File | null) => void;
  onError: (message: string) => void;
  crop: CropShape;
};

export function AvatarUploader({
  previewUrl,
  error,
  isLoading,
  onFileSelect,
  onError,
  crop,
}: AvatarUploaderProps) {
  const inputId = useId();
  const usernameId = useId();
  const [isDragging, setIsDragging] = useState(false);
  const [username, setUsername] = useState("");
  const [isFetchingAvatar, setIsFetchingAvatar] = useState(false);
  const avatarRequestRef = useRef<AbortController | null>(null);

  useEffect(() => () => avatarRequestRef.current?.abort(), []);

  const handlePaste = useEffectEvent((event: ClipboardEvent) => {
    const clipboard = event.clipboardData;
    const image = Array.from(clipboard?.files ?? []).find((file) => file.type.startsWith("image/"));

    if (!image) {
      return;
    }

    // Let text pastes into fields (like the username box) behave normally.
    const target = event.target;
    const isEditing =
      target instanceof HTMLElement && (target.isContentEditable || target.matches("input, textarea"));

    if (isEditing && clipboard?.types.includes("text/plain")) {
      return;
    }

    event.preventDefault();
    onFileSelect(image);
  });

  useEffect(() => {
    const listener = (event: ClipboardEvent) => handlePaste(event);
    window.addEventListener("paste", listener);
    return () => window.removeEventListener("paste", listener);
  }, []);

  const handleGitHubSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    const login = parseGitHubUsername(username);

    if (!login) {
      onError("Enter a valid GitHub username, like octocat.");
      return;
    }

    avatarRequestRef.current?.abort();
    const controller = new AbortController();
    avatarRequestRef.current = controller;
    setIsFetchingAvatar(true);

    try {
      onFileSelect(await fetchGitHubAvatar(login, controller.signal));
    } catch (error: unknown) {
      if (!controller.signal.aborted) {
        onError(error instanceof Error ? error.message : "Could not load that GitHub avatar.");
      }
    } finally {
      if (avatarRequestRef.current === controller) {
        avatarRequestRef.current = null;
        setIsFetchingAvatar(false);
      }
    }
  };

  return (
    <section className="min-w-0 rounded-3xl border border-slate-800 bg-slate-900/70 p-5 shadow-lg shadow-slate-950/10">
      <div className="mb-4 flex items-start justify-between gap-4">
        <div>
          <h2 className="text-base font-semibold text-white">1. Upload avatar</h2>
          <p className="mt-1 text-sm text-slate-300">
            Supports JPG, PNG, and WebP up to 10 MB.
          </p>
        </div>
        {isLoading || isFetchingAvatar ? (
          <span className="rounded-full bg-slate-800 px-3 py-1 text-xs text-slate-200">
            Loading...
          </span>
        ) : null}
      </div>

      <label
        htmlFor={inputId}
        onDragEnter={() => setIsDragging(true)}
        onDragLeave={() => setIsDragging(false)}
        onDragOver={(event) => {
          event.preventDefault();
          setIsDragging(true);
        }}
        onDrop={(event) => {
          event.preventDefault();
          setIsDragging(false);
          onFileSelect(event.dataTransfer.files?.[0] ?? null);
        }}
        className={`group flex cursor-pointer flex-col items-center justify-center rounded-2xl border border-dashed px-6 py-10 text-center transition ${
          isDragging
            ? "border-cyan-400 bg-cyan-400/10"
            : "border-slate-700 bg-slate-950/40 hover:border-slate-500 hover:bg-slate-950/60"
        }`}
      >
        <span className="text-sm font-medium text-white">
          Drop or paste an image here, or click to browse
        </span>
        <span className="mt-2 text-xs text-slate-400">
          Files stay on your device and are processed locally.
        </span>
      </label>

      <input
        id={inputId}
        type="file"
        accept="image/jpeg,image/png,image/webp"
        className="sr-only"
        onChange={(event) => {
          onFileSelect(event.target.files?.[0] ?? null);
          event.currentTarget.value = "";
        }}
      />

      <form onSubmit={handleGitHubSubmit} className="mt-4">
        <label htmlFor={usernameId} className="mb-2 block text-sm font-medium text-slate-200">
          Or use a GitHub avatar
        </label>
        <div className="flex gap-2">
          <input
            id={usernameId}
            type="text"
            value={username}
            onChange={(event) => {
              setUsername(event.target.value);
            }}
            placeholder="GitHub username"
            autoComplete="off"
            autoCapitalize="none"
            spellCheck={false}
            className="min-w-0 flex-1 rounded-2xl border border-slate-700 bg-slate-950/60 px-3 py-2 text-sm text-slate-100 transition-colors duration-200 placeholder:text-slate-500"
          />
          <button
            type="submit"
            disabled={isFetchingAvatar || !username.trim()}
            className="shrink-0 rounded-2xl bg-cyan-400 px-4 py-2 text-sm font-medium text-slate-950 transition-all duration-200 hover:bg-cyan-300 disabled:cursor-not-allowed disabled:bg-slate-700 disabled:text-slate-300"
          >
            {isFetchingAvatar ? "Loading..." : "Load"}
          </button>
        </div>
        <p className="mt-2 text-xs text-slate-400">
          Downloads the public avatar from GitHub, then processes it in your browser.
        </p>
      </form>

      {error ? (
        <p className="mt-4 rounded-2xl border border-rose-500/30 bg-rose-500/10 px-4 py-3 text-sm text-rose-100" role="alert">
          {error}
        </p>
      ) : null}

      <div className="mt-5 overflow-hidden rounded-2xl border border-slate-800 bg-slate-950/40">
        {previewUrl ? (
          <img
            src={previewUrl}
            alt="Original uploaded avatar preview"
            className={`aspect-square w-full transition-[border-radius] duration-200 ${
              crop === "original" ? "object-contain" : "object-cover"
            } ${crop === "circle" ? "rounded-full" : ""}`}
          />
        ) : (
          <div className="flex aspect-square items-center justify-center px-6 text-center text-sm text-slate-400">
            Upload an avatar to generate a live ASCII preview.
          </div>
        )}
      </div>
    </section>
  );
}
