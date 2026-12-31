import { lookupSaved } from "@/domain/saved-words";
import { parseSavedWordRow } from "@/domain/parse";
import type { Lemma, SavedWord } from "@/domain/types";
import { sql } from "@/lib/db";

type SavedWordRow = {
  lemma: unknown;
  chinese: unknown;
  phonetic: unknown;
  sentence: unknown;
  saved_at: unknown;
};

function rowsToWords(rows: SavedWordRow[]): SavedWord[] {
  const words: SavedWord[] = [];
  for (const row of rows) {
    const parsed = parseSavedWordRow(row);
    if (parsed !== null) {
      words.push(parsed);
    }
  }
  return words;
}

export async function listSavedWords(ownerSub: string): Promise<SavedWord[]> {
  const rows = await sql<SavedWordRow>(
    "select lemma, chinese, phonetic, sentence, saved_at from saved_words where owner_sub = $1 order by saved_at desc",
    [ownerSub],
  );
  return rowsToWords(rows);
}

export async function searchSavedWords(ownerSub: string, query: string): Promise<SavedWord[]> {
  return lookupSaved(await listSavedWords(ownerSub), query);
}

export async function saveWord(input: {
  ownerSub: string;
  lemma: Lemma;
  chinese: string;
  phonetic: string;
  sentence: string;
}): Promise<SavedWord> {
  const rows = await sql<SavedWordRow>(
    `insert into saved_words (owner_sub, lemma, chinese, phonetic, sentence, saved_at)
     values ($1, $2, $3, $4, $5, now())
     on conflict (owner_sub, lemma) do update set
       chinese = excluded.chinese,
       phonetic = excluded.phonetic,
       sentence = excluded.sentence,
       saved_at = now()
     returning lemma, chinese, phonetic, sentence, saved_at`,
    [input.ownerSub, input.lemma, input.chinese, input.phonetic, input.sentence],
  );
  const saved = parseSavedWordRow(rows[0] ?? {});
  if (saved === null) {
    throw new Error("saved word row was not readable");
  }
  return saved;
}
