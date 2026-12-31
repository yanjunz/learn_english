import { requireIdentity } from "../../../cursor/identity.js";
import { normalizeWord } from "@/domain/lemma";
import { lookupLexicon } from "@/lexicon";
import { LEXICON_SOURCE_LABEL } from "@/lexicon/label";

export const dynamic = "force-dynamic";

const privateHeaders = { "cache-control": "private, no-store" };

export async function GET(request: Request) {
  const identity = await requireIdentity(request);
  if (identity instanceof Response) {
    return identity;
  }

  const lemmaRaw = new URL(request.url).searchParams.get("lemma") ?? "";
  const lemma = normalizeWord(lemmaRaw);
  if (lemma === null) {
    return Response.json({ error: "invalid_lemma" }, { status: 400, headers: privateHeaders });
  }

  return Response.json(
    { source: LEXICON_SOURCE_LABEL, entry: lookupLexicon(lemma) },
    { headers: privateHeaders },
  );
}
