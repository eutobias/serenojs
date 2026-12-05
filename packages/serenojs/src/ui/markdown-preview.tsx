"use client";

import { useDeferredValue, useEffect, useState } from "react";

export type MarkdownPreviewProps = {
  value: string;
  className?: string;
};

/**
 * Client-only Markdown preview. `marked` and `dompurify` are loaded lazily so
 * server rendering never touches the DOM, and the generated HTML is sanitized
 * before it reaches the page.
 */
export const MarkdownPreview = ({
  value,
  className = "serenojs-markdown",
}: MarkdownPreviewProps) => {
  const [html, setHtml] = useState("");
  const deferredValue = useDeferredValue(value);

  useEffect(() => {
    let cancelled = false;
    void (async () => {
      try {
        const [{ marked }, { default: DOMPurify }] = await Promise.all([
          import("marked"),
          import("dompurify"),
        ]);
        const raw = await marked.parse(deferredValue);
        if (!cancelled) setHtml(DOMPurify.sanitize(raw));
      } catch {
        if (!cancelled) setHtml("");
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [deferredValue]);

  return <div className={className} dangerouslySetInnerHTML={{ __html: html }} />;
};
