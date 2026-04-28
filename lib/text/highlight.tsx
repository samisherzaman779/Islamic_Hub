import { Fragment, type ReactNode } from "react";

/**
 * Highlights occurrences of terms in plain text (translations). Case-insensitive.
 */
export function highlightTermsInText(
  text: string,
  terms: string[] | undefined
): ReactNode {
  if (!text || !terms?.length) return text;
  const esc = [...new Set(terms.map((t) => t.trim()).filter((t) => t.length >= 2))]
    .map((t) => t.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"));
  if (!esc.length) return text;
  const re = new RegExp(`(${esc.join("|")})`, "gi");
  const nodes: ReactNode[] = [];
  let last = 0;
  let m: RegExpExecArray | null;
  const r = new RegExp(re.source, "gi");
  while ((m = r.exec(text)) !== null) {
    if (m.index > last) nodes.push(text.slice(last, m.index));
    nodes.push(
      <mark
        key={`${m.index}-${m[0]}`}
        className="rounded bg-amber-200/60 px-0.5 dark:bg-amber-500/25"
      >
        {m[0]}
      </mark>
    );
    last = m.index + m[0].length;
  }
  if (last < text.length) nodes.push(text.slice(last));
  return nodes.length ? <Fragment>{nodes}</Fragment> : text;
}
