// Extract keywords from user message for codebase search
export function extractKeywords(message: string): string[] {
  // Remove common stop words and code-irrelevant words
  const stopWords = new Set([
    "the",
    "a",
    "an",
    "is",
    "are",
    "was",
    "were",
    "be",
    "been",
    "being",
    "have",
    "has",
    "had",
    "do",
    "does",
    "did",
    "will",
    "would",
    "could",
    "should",
    "may",
    "might",
    "can",
    "shall",
    "to",
    "of",
    "in",
    "for",
    "on",
    "with",
    "at",
    "by",
    "from",
    "as",
    "into",
    "through",
    "during",
    "before",
    "after",
    "above",
    "below",
    "between",
    "and",
    "but",
    "or",
    "nor",
    "not",
    "so",
    "yet",
    "both",
    "either",
    "neither",
    "each",
    "every",
    "all",
    "any",
    "few",
    "more",
    "most",
    "other",
    "some",
    "such",
    "no",
    "only",
    "same",
    "than",
    "too",
    "very",
    "just",
    "because",
    "if",
    "when",
    "where",
    "how",
    "what",
    "which",
    "who",
    "whom",
    "this",
    "that",
    "these",
    "those",
    "i",
    "me",
    "my",
    "we",
    "our",
    "you",
    "your",
    "he",
    "him",
    "his",
    "she",
    "her",
    "it",
    "its",
    "they",
    "them",
    "their",
    "want",
    "need",
    "help",
    "please",
    "think",
    "know",
    "like",
    "make",
    "get",
    "try",
    "also",
    "then",
    "here",
    "there",
  ]);

  // Extract potential code-related terms
  const words = message
    .replace(/[^a-zA-Z0-9_.\-/]/g, " ")
    .split(/\s+/)
    .filter((w) => w.length > 2)
    .filter((w) => !stopWords.has(w.toLowerCase()));

  // Prioritize words that look like code identifiers
  const codeTerms = words.filter(
    (w) =>
      // camelCase or PascalCase
      /[a-z][A-Z]/.test(w) ||
      // Contains underscore (snake_case)
      w.includes("_") ||
      // Contains dot (file.ext or object.method)
      w.includes(".") ||
      // Contains slash (file paths)
      w.includes("/") ||
      // Looks like a component name (starts with capital)
      /^[A-Z][a-z]/.test(w)
  );

  // Take code terms first, then general terms, up to 5
  const selected = Array.from(
    new Set([...codeTerms, ...words])
  ).slice(0, 5);

  return selected;
}
