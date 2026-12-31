import { requireIdentity } from "../../../cursor/identity.js";
import { sentenceContainsLemma } from "@/domain/sentence";
import { parseSaveBody } from "@/domain/parse";
import { lookupLexicon } from "@/lexicon";
import { saveWord, searchSavedWords } from "@/lib/word-book";
import { ARTICLE_TEXT } from "@/content/rooftop-bees";

export const dynamic = "force-dynamic";

const privateHeaders = { "cache-control": "private, no-store" };

export async function GET(request: Request) {
  const identity = await requireIdentity(request);
  if (identity instanceof Response) {
    return identity;
  }

  const query = new URL(request.url).searchParams.get("q") ?? "";
  const words = await searchSavedWords(identity.sub, query);
  return Response.json({ words }, { headers: privateHeaders });
}

export async function POST(request: Request) {
  const identity = await requireIdentity(request);
  if (identity instanceof Response) {
    return identity;
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "invalid_json" }, { status: 400, headers: privateHeaders });
  }

  const parsed = parseSaveBody(body);
  if (parsed === null) {
    return Response.json({ error: "invalid_lemma" }, { status: 400, headers: privateHeaders });
  }

  const entry = lookupLexicon(parsed.lemma);
  if (entry === null) {
    return Response.json({ error: "unknown_word" }, { status: 404, headers: privateHeaders });
  }

  if (!ARTICLE_TEXT.includes(parsed.sentence) || !sentenceContainsLemma(parsed.sentence, parsed.lemma)) {
    return Response.json({ error: "word_not_in_article" }, { status: 400, headers: privateHeaders });
  }

  const word = await saveWord({
    ownerSub: identity.sub,
    lemma: parsed.lemma,
    chinese: entry.chinese,
    phonetic: entry.phonetic,
    sentence: parsed.sentence,
  });
  return Response.json({ word }, { headers: privateHeaders });
}
