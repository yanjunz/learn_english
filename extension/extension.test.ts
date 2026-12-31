import { createContext, runInContext } from "node:vm";
import { readFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { normalizeWord as normalizeAppWord } from "../src/domain/lemma";

const here = dirname(fileURLToPath(import.meta.url));

type SavedWord = {
  lemma: string;
  chinese: string;
  sentence: string;
  pageUrl: string;
  savedAt: string;
};

type Book = Record<string, SavedWord>;

function loadExtensionScripts() {
  const context = createContext({});
  for (const file of ["lemma.js", "store.js"]) {
    runInContext(readFileSync(resolve(here, file), "utf8"), context);
  }
  return context as {
    normalizeWord: (raw: string) => string | null;
    upsertSavedWord: (book: Book, word: SavedWord) => Book;
    lookupSavedWords: (book: Book, query: string) => SavedWord[];
  };
}

const scripts = loadExtensionScripts();

function word(partial: Pick<SavedWord, "lemma" | "chinese" | "sentence"> & Partial<SavedWord>): SavedWord {
  return {
    pageUrl: "https://example.com/article",
    savedAt: "2026-01-01T00:00:00.000Z",
    ...partial,
  };
}

describe("normalizeWord", () => {
  it("matches the reading-page rule for one English word", () => {
    const samples = ["Nectar,", "  HONEY. ", "nectar from", "花蜜", "", "bee-hive", "don't"];
    for (const sample of samples) {
      expect(scripts.normalizeWord(sample)).toBe(normalizeAppWord(sample));
    }
  });

  it("lowercases a selected English word and strips surrounding punctuation", () => {
    expect(scripts.normalizeWord("Nectar,")).toBe("nectar");
    expect(scripts.normalizeWord("  HONEY. ")).toBe("honey");
  });

  it("rejects a selection that is not a single English word", () => {
    expect(scripts.normalizeWord("nectar from")).toBeNull();
    expect(scripts.normalizeWord("花蜜")).toBeNull();
    expect(scripts.normalizeWord("")).toBeNull();
  });
});

describe("upsertSavedWord", () => {
  const first = word({
    lemma: "nectar",
    chinese: "花蜜",
    sentence: "collect nectar",
    savedAt: "2026-01-01T00:00:00.000Z",
  });
  const again = word({
    lemma: "nectar",
    chinese: "",
    sentence: "varied nectar may struggle",
    pageUrl: "https://example.com/later",
    savedAt: "2026-01-02T00:00:00.000Z",
  });

  it("keeps one entry when the same lemma is saved again and replaces that entry", () => {
    const once = scripts.upsertSavedWord({}, first);
    const twice = scripts.upsertSavedWord(once, again);
    expect(Object.keys(once)).toEqual(["nectar"]);
    expect(Object.keys(twice)).toEqual(["nectar"]);
    expect(twice.nectar).toEqual(again);
  });
});

describe("lookupSavedWords", () => {
  const book = scripts.upsertSavedWord(
    scripts.upsertSavedWord(
      {},
      word({ lemma: "nectar", chinese: "花蜜", sentence: "collect nectar" }),
    ),
    word({
      lemma: "honey",
      chinese: "蜂蜜",
      sentence: "taste honey",
      savedAt: "2026-01-02T00:00:00.000Z",
    }),
  );

  it("matches a saved word by English lemma or Chinese meaning", () => {
    expect(scripts.lookupSavedWords(book, "nect").map((entry) => entry.lemma)).toEqual(["nectar"]);
    expect(scripts.lookupSavedWords(book, "花蜜").map((entry) => entry.lemma)).toEqual(["nectar"]);
    expect(scripts.lookupSavedWords(book, "NECTAR")[0]?.sentence).toBe("collect nectar");
  });

  it("does not return a word that was never saved", () => {
    expect(scripts.lookupSavedWords(book, "hive")).toEqual([]);
    expect(scripts.lookupSavedWords(book, "蜂箱")).toEqual([]);
  });
});
