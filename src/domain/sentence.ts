import { normalizeWord } from "./lemma";
import type { Lemma, Selection } from "./types";

const SENTENCE_BREAK = /(?<=[.!?])\s+/;

export function sentenceContaining(article: string, lemma: Lemma): string | null {
  for (const sentence of article.split(SENTENCE_BREAK)) {
    const tokens = sentence.toLowerCase().match(/[a-z]+/g) ?? [];
    if (tokens.some((token) => token === lemma)) {
      return sentence.trim();
    }
  }
  return null;
}

export function extractSelection(article: string, selected: string): Selection | null {
  const lemma = normalizeWord(selected);
  if (lemma === null) {
    return null;
  }
  const sentence = sentenceContaining(article, lemma);
  if (sentence === null) {
    return null;
  }
  return { lemma, sentence };
}

export function extractSelectionFromContext(
  article: string,
  context: string,
  selected: string,
): Selection | null {
  return extractSelection(context, selected) ?? extractSelection(article, selected);
}

export function sentenceContainsLemma(sentence: string, lemma: Lemma): boolean {
  const tokens = sentence.toLowerCase().match(/[a-z]+/g) ?? [];
  return tokens.some((token) => token === lemma);
}
