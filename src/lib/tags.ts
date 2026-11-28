export const MAX_TAGS = 30;
export const MAX_TAG_LENGTH = 50;

/** Trims, collapses inner spaces, drops empties, and removes case-insensitive duplicates (first spelling wins). */
export function normalizeTags(tags: readonly string[]): string[] {
  const seen = new Set<string>();
  const result: string[] = [];
  for (const raw of tags) {
    const tag = raw.trim().replace(/\s+/g, " ").slice(0, MAX_TAG_LENGTH);
    const key = tag.toLowerCase();
    if (!tag || seen.has(key)) continue;
    seen.add(key);
    result.push(tag);
  }
  return result.slice(0, MAX_TAGS);
}

/**
 * Ranks tags from many lists (past logs, OJT context) by how often they appear,
 * most used first; ties keep alphabetical order. Case-insensitive.
 */
export function rankTags(lists: readonly (readonly string[])[]): string[] {
  const counts = new Map<string, { tag: string; count: number }>();
  for (const list of lists) {
    for (const tag of normalizeTags(list)) {
      const key = tag.toLowerCase();
      const current = counts.get(key);
      if (current) current.count++;
      else counts.set(key, { tag, count: 1 });
    }
  }
  return [...counts.values()]
    .sort((a, b) => b.count - a.count || a.tag.localeCompare(b.tag))
    .map((t) => t.tag);
}

/** Suggestions for a tag input: matches the query (prefix first, then contains), minus selected tags. */
export function suggestTags(
  query: string,
  pool: readonly string[],
  selected: readonly string[],
  limit = 6,
): string[] {
  const taken = new Set(selected.map((t) => t.toLowerCase()));
  const q = query.trim().toLowerCase();
  const available = pool.filter((t) => !taken.has(t.toLowerCase()));
  if (!q) return available.slice(0, limit);

  const prefix = available.filter((t) => t.toLowerCase().startsWith(q));
  const contains = available.filter(
    (t) => !t.toLowerCase().startsWith(q) && t.toLowerCase().includes(q),
  );
  return [...prefix, ...contains].slice(0, limit);
}
