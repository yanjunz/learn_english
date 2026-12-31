import type { SavedWord } from "./types";

export function applySave(existing: readonly SavedWord[], incoming: SavedWord): SavedWord[] {
  const index = existing.findIndex((word) => word.lemma === incoming.lemma);
  if (index === -1) {
    return [...existing, incoming];
  }
  return existing.map((word, i) => (i === index ? incoming : word));
}

export function lookupSaved(words: readonly SavedWord[], query: string): SavedWord[] {
  const trimmed = query.trim();
  if (trimmed === "") {
    return [...words];
  }
  const english = trimmed.toLowerCase();
  return words.filter((word) => word.lemma.includes(english) || word.chinese.includes(trimmed));
}
