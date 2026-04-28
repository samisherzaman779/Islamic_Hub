/**
 * ExplanationAgent — Optional Urdu simplifier / enrichment
 * Currently pass-through. Can add:
 * - Urdu simplification for complex terms
 * - Footnote expansion
 * - Multiple translation variants
 */

import type { ScholarResponse } from "@/types/chat";

export async function runExplanationAgent(response: ScholarResponse): Promise<ScholarResponse> {
  // Pass-through for now. Extend for Urdu simplification, footnotes, etc.
  return response;
}
