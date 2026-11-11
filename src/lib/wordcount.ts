/**
 * The course word-count rule (used for the 100-word recommendation):
 * trim, then count tokens separated by Unicode whitespace. A hyphenated string
 * counts as one word; "R2.871m" and "don't" each count as one. Empty is zero.
 */
export function countWords(text: string): number {
  const trimmed = text.trim();
  if (trimmed === '') return 0;
  return trimmed.split(/\s+/u).length;
}
