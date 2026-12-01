"use client";

import { useEffect, useState } from "react";
import { loadImageFromFile } from "@/lib/ascii/load-image";

type ImageLoadState = {
  image: HTMLImageElement | null;
  isLoading: boolean;
  error: string | null;
};

const IDLE: ImageLoadState = { image: null, isLoading: false, error: null };

/** Decodes `file` into an image and exposes an object URL for showing the original. */
export function useLoadedImage(file: File | null) {
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [state, setState] = useState<ImageLoadState>(IDLE);

  useEffect(() => {
    if (!file) {
      setPreviewUrl(null);
      return;
    }

    const objectUrl = URL.createObjectURL(file);
    setPreviewUrl(objectUrl);

    return () => {
      URL.revokeObjectURL(objectUrl);
    };
  }, [file]);

  useEffect(() => {
    if (!file) {
      setState(IDLE);
      return;
    }

    let cancelled = false;

    // Keep showing the previous image until the new one decodes.
    setState((current) => ({ ...current, isLoading: true, error: null }));

    loadImageFromFile(file).then(
      (image) => {
        if (!cancelled) {
          setState({ image, isLoading: false, error: null });
        }
      },
      (error: unknown) => {
        if (!cancelled) {
          setState({
            image: null,
            isLoading: false,
            error: error instanceof Error ? error.message : "The selected image could not be loaded.",
          });
        }
      },
    );

    return () => {
      cancelled = true;
    };
  }, [file]);

  return { ...state, previewUrl };
}
