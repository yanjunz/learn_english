import { describe, expect, it } from "vitest";
import { normalizeWord } from "./lemma";
import { extractSelection, extractSelectionFromContext, sentenceContaining } from "./sentence";
import { parseSaveBody } from "./parse";
import { applySave, lookupSaved } from "./saved-words";
import type { Lemma, SavedWord } from "./types";

const ARTICLE =
  "Foraging bees collect nectar from a narrower set of flowers when the surrounding streets are mostly paved, and the resulting honey can taste thinner and less aromatic. Mixed flowers give bees sugar.";

function lemma(value: string): Lemma {
  const parsed = normalizeWord(value);
  if (parsed === null) {
    throw new Error(`expected lemma ${value}`);
  }
  return parsed;
}

function saved(partial: Pick<SavedWord, "lemma" | "chinese" | "sentence"> & Partial<SavedWord>): SavedWord {
  return {
    phonetic: "",
    savedAt: "2026-01-01T00:00:00.000Z",
    ...partial,
  };
}

describe("normalizeWord", () => {
  it("lowercases a selected English word and strips surrounding punctuation", () => {
    expect(normalizeWord("Nectar,")).toBe("nectar");
    expect(normalizeWord("  HONEY. ")).toBe("honey");
  });

  it("rejects a selection that is not a single English word", () => {
    expect(normalizeWord("nectar from")).toBeNull();
    expect(normalizeWord("花蜜")).toBeNull();
    expect(normalizeWord("")).toBeNull();
  });
});

describe("extractSelection", () => {
  it("returns the lemma and the original sentence that contains it", () => {
    const found = extractSelection(ARTICLE, "nectar");
    expect(found).toEqual({
      lemma: "nectar",
      sentence:
        "Foraging bees collect nectar from a narrower set of flowers when the surrounding streets are mostly paved, and the resulting honey can taste thinner and less aromatic.",
    });
  });

  it("returns null when the selected word is not in the article", () => {
    expect(extractSelection(ARTICLE, "zebra")).toBeNull();
    expect(sentenceContaining(ARTICLE, lemma("zebra"))).toBeNull();
  });

  it("keeps the sentence from the paragraph that was selected", () => {
    const later = "A hive that cannot find varied nectar may struggle.";
    const found = extractSelectionFromContext(`${ARTICLE} ${later}`, later, "nectar");
    expect(found).toEqual({
      lemma: "nectar",
      sentence: later,
    });
  });
});

describe("lookupSaved", () => {
  const book = [
    saved({ lemma: lemma("nectar"), chinese: "花蜜", sentence: "collect nectar" }),
    saved({ lemma: lemma("honey"), chinese: "蜂蜜", sentence: "taste honey" }),
  ];

  it("matches a saved word by English lemma or Chinese meaning", () => {
    expect(lookupSaved(book, "nect").map((word) => word.lemma)).toEqual(["nectar"]);
    expect(lookupSaved(book, "花蜜").map((word) => word.lemma)).toEqual(["nectar"]);
    expect(lookupSaved(book, "NECTAR")[0]?.sentence).toBe("collect nectar");
  });

  it("does not return a word that was never saved", () => {
    expect(lookupSaved(book, "hive")).toEqual([]);
    expect(lookupSaved(book, "蜂箱")).toEqual([]);
  });
});

describe("parseSaveBody", () => {
  it("keeps the lemma and the sentence the reader saved", () => {
    expect(parseSaveBody({ lemma: "Nectar", sentence: "  collect nectar.  " })).toEqual({
      lemma: "nectar",
      sentence: "collect nectar.",
    });
  });

  it("rejects a save that has no sentence", () => {
    expect(parseSaveBody({ lemma: "nectar" })).toBeNull();
  });
});

describe("applySave", () => {
  const first = saved({
    lemma: lemma("nectar"),
    chinese: "花蜜",
    sentence: "collect nectar",
    savedAt: "2026-01-01T00:00:00.000Z",
  });
  const again = saved({
    lemma: lemma("nectar"),
    chinese: "花蜜",
    sentence: "varied nectar may struggle",
    savedAt: "2026-01-02T00:00:00.000Z",
  });

  it("keeps one row when the same lemma is saved again and updates the sentence", () => {
    const once = applySave([], first);
    const twice = applySave(once, again);
    expect(once).toHaveLength(1);
    expect(twice).toHaveLength(1);
    expect(twice[0]?.sentence).toBe("varied nectar may struggle");
    expect(twice[0]?.lemma).toBe("nectar");
  });
});
