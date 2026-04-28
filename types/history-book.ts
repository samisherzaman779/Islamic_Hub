/**
 * Tareekh al-Khulafa — book manifest (table of contents + node metadata).
 * Content text still lives in {@link RawHistoryEntry} unless PDF bodies are added later.
 */

export type BookNodeKind = "part" | "chapter" | "section" | "front_matter";

/** What to render for this node; maps to fields on RawHistoryEntry when sourceEntryId is set. */
export type BookNodeSegment = "front" | "summary" | "timeline" | "section" | "group";

export interface BookNode {
  id: string;
  parentId: string | null;
  /** Sibling order (ascending) within the same parent */
  order: number;
  /** Navigation label (English) */
  title: string;
  /** Optional Urdu label for RTL TOC */
  titleUrdu?: string;
  kind: BookNodeKind;
  /** When set, body comes from this {@link import("./schema").RawHistoryEntry} id */
  sourceEntryId?: string;
  /** How to read from the entry; `section` uses sectionIndex on RawHistoryEntry.sections */
  segment: BookNodeSegment;
  sectionIndex?: number;
  /** Optional future deep link to a facsimile page (1-based) */
  sourcePage?: number;
  /** Optional public archive / verify URL fragment */
  archivePageUrl?: string;
  /** false = TOC / grouping only; use first descendant for “read here” */
  isReadable?: boolean;
  /** When `segment` is `front` and `sourceEntryId` is absent */
  staticUrdu?: string;
  staticEn?: string;
}

export interface BookManifest {
  version: number;
  bookId: string;
  title: string;
  titleUrdu?: string;
  sourceNote?: string;
  /** Footer disclaimer (Urdu) — shown when header toggle is اردو */
  sourceNoteUrdu?: string;
  nodes: BookNode[];
}
