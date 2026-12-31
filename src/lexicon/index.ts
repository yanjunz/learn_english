import { isLemma } from "@/domain/lemma";
import type { Lemma, LexiconEntry } from "@/domain/types";
import { BUILTIN_LEXICON } from "./entries";

const byLemma = new Map<string, LexiconEntry>();

for (const row of BUILTIN_LEXICON) {
  if (!isLemma(row.lemma)) {
    continue;
  }
  byLemma.set(row.lemma, {
    lemma: row.lemma,
    phonetic: row.phonetic,
    chinese: row.chinese,
  });
}

export function lookupLexicon(lemma: Lemma): LexiconEntry | null {
  return byLemma.get(lemma) ?? null;
}

export { LEXICON_SOURCE_LABEL } from "./label";
