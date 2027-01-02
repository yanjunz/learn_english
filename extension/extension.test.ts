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
    openPopup: (fields: {
      lemma: string;
      sentence: string;
      pageUrl: string;
      rect: { top: number; bottom: number; left: number; right: number };
    }) => {
      kind: "open";
      lemma: string;
      sentence: string;
      pageUrl: string;
      draftChinese: string;
      translation: { kind: "pending" } | { kind: "ready"; chinese: string };
      sentenceTranslation:
        | { kind: "pending" }
        | { kind: "ready"; chinese: string }
        | { kind: "unavailable" };
    };
    chineseForSave: (popup: { draftChinese: string }) => string | null;
    savedWordFromPopup: (
      popup: {
        lemma: string;
        sentence: string;
        pageUrl: string;
        draftChinese: string;
        translation: { kind: "ready"; chinese: string };
        sentenceTranslation: { kind: "ready"; chinese: string };
      },
      savedAt: string,
    ) => SavedWord;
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

describe("savedWordFromPopup", () => {
  const sentence =
    "Use for 'why does X work this way', 'why we picked Y', design rationale, regressions, postmortems, or data-backed thresholds.";
  const sentenceChinese =
    "用于“为什么 X 以这种方式工作”、“为什么我们选择 Y”、设计原理、回归、事后分析或数据支持的阈值。";

  function readyPopup(draftChinese: string) {
    const popup = scripts.openPopup({
      lemma: "postmortems",
      sentence,
      pageUrl: "https://example.com/article",
      rect: { top: 0, bottom: 10, left: 0, right: 10 },
    });
    return {
      ...popup,
      draftChinese,
      translation: { kind: "ready" as const, chinese: "尸检" },
      sentenceTranslation: { kind: "ready" as const, chinese: sentenceChinese },
    };
  }

  it("stores the machine gloss and the English sentence when the Chinese is left unchanged", () => {
    const popup = readyPopup("尸检");
    const saved = scripts.savedWordFromPopup(popup, "2026-01-01T00:00:00.000Z");
    expect(saved.chinese).toBe("尸检");
    expect(saved.sentence).toBe(sentence);
    expect(saved.chinese).not.toContain("事后分析");
  });

  it("stores the edited Chinese instead of the machine gloss or the sentence translation", () => {
    const popup = readyPopup("事后分析");
    const saved = scripts.savedWordFromPopup(popup, "2026-01-01T00:00:00.000Z");
    expect(saved.chinese).toBe("事后分析");
    expect(saved.sentence).toBe(sentence);
    expect(saved.chinese).not.toBe("尸检");
    expect(saved.chinese).not.toBe(sentenceChinese);
  });

  it("lets the word book find the edited Chinese", () => {
    const saved = scripts.savedWordFromPopup(readyPopup("  事后分析  "), "2026-01-01T00:00:00.000Z");
    const book = scripts.upsertSavedWord({}, saved);
    expect(scripts.lookupSavedWords(book, "事后分析").map((entry) => entry.lemma)).toEqual(["postmortems"]);
    expect(scripts.lookupSavedWords(book, "尸检")).toEqual([]);
  });
});

describe("chineseForSave", () => {
  it("rejects empty or blank Chinese", () => {
    expect(scripts.chineseForSave({ draftChinese: "" })).toBeNull();
    expect(scripts.chineseForSave({ draftChinese: "   " })).toBeNull();
  });

  it("keeps a non-empty Chinese gloss", () => {
    expect(scripts.chineseForSave({ draftChinese: " 事后分析 " })).toBe("事后分析");
  });
});
