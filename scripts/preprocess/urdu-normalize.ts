/**
 * Urdu text normalization for consistent embedding and retrieval
 * - Unicode normalization (NFC)
 * - Whitespace collapse
 * - Zero-width character removal (ZWJ, ZWNJ, etc.)
 * - Common character variants
 */

// Zero-width and other invisible characters to remove
const ZERO_WIDTH_REGEX = /[\u200B-\u200D\u2060\uFEFF\u00AD]/g; // ZWSP, ZWNJ, ZWJ, WJ, BOM, soft hyphen

const URDU_VARIANT_MAP: Record<string, string> = {
  // Common Urdu Unicode variants → canonical form
  "\u0671": "\u0627", // Alef wasla
  "\u0670": "\u0649", // Alef khanjariya
  "\u06D6": "\u0647", // Small high tah
  "\u06D7": "\u0647",
  "\u06D8": "\u0647",
  "\u06D9": "\u0647",
  "\u06DA": "\u0647",
  "\u06DB": "\u0647",
  "\u06DC": "\u0647",
  "\u06DF": "\u0647",
  "\u06E0": "\u0647",
  "\u06E1": "\u0647",
  "\u06E2": "\u0647",
  "\u06E3": "\u0647",
  "\u06E4": "\u0647",
  "\u06E7": "\u0647",
  "\u06E8": "\u0647",
  "\u06EA": "\u0647",
  "\u06EB": "\u0647",
  "\u06EC": "\u0647",
  "\u06ED": "\u0647",
  // ZWNJ/ZWJ handling — keep for proper shaping, normalize elsewhere
};

/**
 * Normalize Urdu text for embedding and search
 */
export function normalizeUrdu(text: string): string {
  if (!text || typeof text !== "string") return "";

  let result = text
    .normalize("NFC")                    // Canonical composition
    .replace(ZERO_WIDTH_REGEX, "")       // Remove zero-width characters
    .replace(/\s+/g, " ")                // Collapse whitespace
    .trim();

  // Apply variant mapping
  for (const [variant, canonical] of Object.entries(URDU_VARIANT_MAP)) {
    result = result.split(variant).join(canonical);
  }

  return result;
}

/**
 * Remove zero-width characters from any text (Arabic, Urdu, etc.)
 */
export function stripZeroWidth(text: string): string {
  if (!text || typeof text !== "string") return "";
  return text.replace(ZERO_WIDTH_REGEX, "");
}

/**
 * Build embedding text from arabic + urdu (normalized, zero-width stripped)
 */
export function buildEmbeddingText(arabic: string, urdu: string, tafseer?: string): string {
  const parts: string[] = [];
  if (arabic?.trim()) parts.push(stripZeroWidth(arabic.trim()));
  if (urdu?.trim()) parts.push(normalizeUrdu(urdu));
  if (tafseer?.trim()) parts.push(normalizeUrdu(tafseer));
  return parts.join(" ");
}
