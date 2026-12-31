import { normalizeWord } from "./lemma";
import type { Lemma, LexiconEntry, SavedWord } from "./types";

export function parseSaveBody(value: unknown): { lemma: Lemma; sentence: string } | null {
  if (typeof value !== "object" || value === null || !("lemma" in value) || !("sentence" in value)) {
    return null;
  }
  if (typeof value.lemma !== "string" || typeof value.sentence !== "string") {
    return null;
  }
  const lemma = normalizeWord(value.lemma);
  const sentence = value.sentence.trim();
  if (lemma === null || sentence === "") {
    return null;
  }
  return { lemma, sentence };
}

export function parseLexiconEntry(value: unknown): LexiconEntry | null {
  if (typeof value !== "object" || value === null) {
    return null;
  }
  if (!("lemma" in value) || !("phonetic" in value) || !("chinese" in value)) {
    return null;
  }
  if (typeof value.lemma !== "string" || typeof value.phonetic !== "string" || typeof value.chinese !== "string") {
    return null;
  }
  const lemma = normalizeWord(value.lemma);
  if (lemma === null) {
    return null;
  }
  return { lemma, phonetic: value.phonetic, chinese: value.chinese };
}

export function parseSavedWord(value: unknown): SavedWord | null {
  if (typeof value !== "object" || value === null) {
    return null;
  }
  if (
    !("lemma" in value) ||
    !("chinese" in value) ||
    !("phonetic" in value) ||
    !("sentence" in value) ||
    !("savedAt" in value)
  ) {
    return null;
  }
  return parseSavedWordRow({
    lemma: value.lemma,
    chinese: value.chinese,
    phonetic: value.phonetic,
    sentence: value.sentence,
    saved_at: value.savedAt,
  });
}

export function parseSavedWordList(value: unknown): SavedWord[] | null {
  if (typeof value !== "object" || value === null || !("words" in value) || !Array.isArray(value.words)) {
    return null;
  }
  const words: SavedWord[] = [];
  for (const item of value.words) {
    const parsed = parseSavedWord(item);
    if (parsed === null) {
      return null;
    }
    words.push(parsed);
  }
  return words;
}

export function parseSavedWordRow(row: {
  lemma: unknown;
  chinese: unknown;
  phonetic: unknown;
  sentence: unknown;
  saved_at: unknown;
}): SavedWord | null {
  if (
    typeof row.lemma !== "string" ||
    typeof row.chinese !== "string" ||
    typeof row.phonetic !== "string" ||
    typeof row.sentence !== "string"
  ) {
    return null;
  }
  const lemma = normalizeWord(row.lemma);
  if (lemma === null) {
    return null;
  }
  const savedAt =
    row.saved_at instanceof Date
      ? row.saved_at.toISOString()
      : typeof row.saved_at === "string"
        ? row.saved_at
        : null;
  if (savedAt === null) {
    return null;
  }
  return {
    lemma,
    chinese: row.chinese,
    phonetic: row.phonetic,
    sentence: row.sentence,
    savedAt,
  };
}
