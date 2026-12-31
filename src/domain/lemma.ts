import type { Lemma } from "./types";

export function isLemma(value: string): value is Lemma {
  return /^[a-z]+$/.test(value);
}

export function normalizeWord(raw: string): Lemma | null {
  const letters = raw.trim().toLowerCase().replace(/^[^a-z]+/, "").replace(/[^a-z]+$/, "");
  return isLemma(letters) ? letters : null;
}
