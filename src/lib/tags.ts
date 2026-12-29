export const MAX_TAGS = 10;
export const MAX_TAG_LENGTH = 30;

/** Lowercases, splits on commas, and drops blanks and repeats. */
export function normalizeTags(tags: string[]): string[] {
  const cleaned = tags
    .flatMap((tag) => tag.split(","))
    .map((tag) => tag.trim().replace(/\s+/g, " ").toLowerCase())
    .filter(Boolean);
  return [...new Set(cleaned)];
}
