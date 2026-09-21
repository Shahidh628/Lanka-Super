/** Levenshtein edit distance between two strings */
function levenshtein(a: string, b: string): number {
  const m = a.length, n = b.length;
  const dp: number[][] = Array.from({ length: m + 1 }, (_, i) =>
    Array.from({ length: n + 1 }, (_, j) => (i === 0 ? j : j === 0 ? i : 0))
  );
  for (let i = 1; i <= m; i++) {
    for (let j = 1; j <= n; j++) {
      dp[i][j] =
        a[i - 1] === b[j - 1]
          ? dp[i - 1][j - 1]
          : 1 + Math.min(dp[i - 1][j], dp[i][j - 1], dp[i - 1][j - 1]);
    }
  }
  return dp[m][n];
}

/**
 * Returns a similarity score 0–1 between query and target.
 * 1 = exact match, 0 = completely unrelated.
 */
export function fuzzyScore(query: string, target: string): number {
  const q = query.toLowerCase().trim();
  const t = target.toLowerCase();
  if (!q) return 0;
  if (t === q) return 1;
  if (t.includes(q)) return 0.95;

  // Check each word in the product name. Filter out empty tokens - a product name with a
  // trailing/double space (e.g. "Red Rice ", "Chicken Drumsticks ") otherwise produces an empty
  // string in this list, and since every string "starts with" "", that empty word makes
  // word.startsWith(q) || q.startsWith(word) true for literally any search query - which is why
  // those specific products used to show up for completely unrelated searches.
  const words = t.split(/\s+/).filter(Boolean);
  let best = 0;
  for (const word of words) {
    if (word.startsWith(q) || q.startsWith(word)) {
      best = Math.max(best, 0.85);
      continue;
    }
    const dist = levenshtein(q, word);
    const maxLen = Math.max(q.length, word.length);
    // Allow up to 40% of the longer string as edit distance
    const tolerance = Math.max(1, Math.floor(maxLen * 0.4));
    if (dist <= tolerance) {
      best = Math.max(best, 1 - dist / maxLen);
    }
  }

  // Also try whole-name distance for short queries
  if (q.length <= 5) {
    const dist = levenshtein(q, t);
    const tolerance = Math.max(2, Math.floor(q.length * 0.5));
    if (dist <= tolerance) best = Math.max(best, 0.5);
  }

  return best;
}

/** Filter and sort products by fuzzy relevance to query. Threshold 0.4 */
export function fuzzyFilter<T extends { name: string }>(items: T[], query: string): T[] {
  const THRESHOLD = 0.4;
  return items
    .map((item) => ({ item, score: fuzzyScore(query, item.name) }))
    .filter(({ score }) => score >= THRESHOLD)
    .sort((a, b) => b.score - a.score)
    .map(({ item }) => item);
}
