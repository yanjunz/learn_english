export type Lemma = string & { readonly __brand: "Lemma" };

export type LexiconEntry = {
  lemma: Lemma;
  phonetic: string;
  chinese: string;
};

export type SavedWord = {
  lemma: Lemma;
  chinese: string;
  phonetic: string;
  sentence: string;
  savedAt: string;
};

export type ReadingCard =
  | { kind: "hidden" }
  | {
      kind: "open";
      lemma: Lemma;
      sentence: string;
      entry: LexiconEntry | null;
      save: "idle" | "saving" | "saved" | "error";
    };

export type Selection = {
  lemma: Lemma;
  sentence: string;
};
