"use client";

import { useMemo } from "react";

function escapeRe(s: string): string {
  return s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

/**
 * Light highlight for key terms in Urdu/English body text.
 */
export function KeywordHighlight({
  text,
  terms,
  className,
}: {
  text: string;
  terms: string[];
  className?: string;
}) {
  const pattern = useMemo(() => {
    const uniq = [...new Set(terms.map((t) => t.trim()).filter((t) => t.length > 1))].slice(0, 12);
    if (uniq.length === 0) return null;
    try {
      return new RegExp(`(${uniq.map(escapeRe).join("|")})`, "gi");
    } catch {
      return null;
    }
  }, [terms]);

  if (!pattern) return <span className={className}>{text}</span>;

  const parts = text.split(pattern);
  return (
    <span className={className}>
      {parts.map((p, i) => {
        const isHit = i % 2 === 1;
        return isHit ? (
          <mark
            key={i}
            className="rounded-sm bg-primary/20 px-0.5 text-foreground dark:bg-primary/25"
          >
            {p}
          </mark>
        ) : (
          <span key={i}>{p}</span>
        );
      })}
    </span>
  );
}
