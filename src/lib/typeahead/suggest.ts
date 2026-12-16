export interface Suggestion {
  readonly word: string;
  readonly count: number;
}

export type WordCounts = Readonly<Record<string, number>>;

// What the service's SQL does: prefix match, highest count first. `added` holds
// the searches made in this session.
export function suggest(words: WordCounts, added: WordCounts, prefix: string, limit: number): readonly Suggestion[] {
  if (!prefix) return [];
  return Object.keys({ ...words, ...added })
    .filter((word) => word.startsWith(prefix))
    .map((word) => ({ word, count: (words[word] ?? 0) + (added[word] ?? 0) }))
    .sort((a, b) => b.count - a.count)
    .slice(0, limit);
}
