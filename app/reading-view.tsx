"use client";

import { useRef, useState } from "react";
import { extractSelectionFromContext } from "@/domain/sentence";
import { parseLexiconEntry } from "@/domain/parse";
import type { ReadingCard } from "@/domain/types";
import {
  ARTICLE_AUTHOR,
  ARTICLE_KICKER,
  ARTICLE_PARAGRAPHS,
  ARTICLE_READ_TIME,
  ARTICLE_TEXT,
  ARTICLE_TITLE,
} from "@/content/rooftop-bees";
import { LEXICON_SOURCE_LABEL } from "@/lexicon/label";
import { SiteHeader } from "./site-header";

export function ReadingView() {
  const articleRef = useRef<HTMLElement>(null);
  const [card, setCard] = useState<ReadingCard>({ kind: "hidden" });
  const [cardTop, setCardTop] = useState(0);
  const [savedTick, setSavedTick] = useState(0);

  async function onSelect() {
    const selection = window.getSelection();
    const selected = selection?.toString() ?? "";
    const anchor = selection?.anchorNode;
    const anchorElement = anchor instanceof Element ? anchor : anchor?.parentElement;
    const context = anchorElement?.closest("p")?.textContent ?? ARTICLE_TEXT;
    const extracted = extractSelectionFromContext(ARTICLE_TEXT, context, selected);
    if (extracted === null) {
      return;
    }

    const range = window.getSelection()?.rangeCount ? window.getSelection()?.getRangeAt(0) : undefined;
    const articleBox = articleRef.current?.getBoundingClientRect();
    const rangeBox = range?.getBoundingClientRect();
    if (articleBox && rangeBox) {
      setCardTop(Math.max(0, rangeBox.top - articleBox.top - 8));
    }

    setCard({
      kind: "open",
      lemma: extracted.lemma,
      sentence: extracted.sentence,
      entry: null,
      save: "idle",
    });

    const response = await fetch(`/api/lexicon?lemma=${encodeURIComponent(extracted.lemma)}`);
    const payload: unknown = await response.json().catch(() => null);
    const entry =
      typeof payload === "object" && payload !== null && "entry" in payload
        ? parseLexiconEntry(payload.entry)
        : null;

    setCard((current) => {
      if (current.kind !== "open" || current.lemma !== extracted.lemma) {
        return current;
      }
      return { ...current, entry };
    });
  }

  async function saveCurrent() {
    if (card.kind !== "open" || card.entry === null || card.save === "saving") {
      return;
    }
    const lemma = card.lemma;
    setCard({ ...card, save: "saving" });
    const response = await fetch("/api/words", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ lemma, sentence: card.sentence }),
    });
    setCard((current) => {
      if (current.kind !== "open" || current.lemma !== lemma) {
        return current;
      }
      return { ...current, save: response.ok ? "saved" : "error" };
    });
    if (response.ok) {
      setSavedTick((value) => value + 1);
    }
  }

  return (
    <>
      <SiteHeader refreshKey={savedTick} />
      <main className="page">
        <div className="reader">
          <article className="article" ref={articleRef} onMouseUp={onSelect}>
            <p className="kicker">{ARTICLE_KICKER}</p>
            <h1>{ARTICLE_TITLE}</h1>
            <p className="byline">
              {ARTICLE_AUTHOR} · {ARTICLE_READ_TIME}
            </p>
            {ARTICLE_PARAGRAPHS.map((paragraph) => (
              <p key={paragraph}>{paragraph}</p>
            ))}
          </article>
          <aside className="margin">
            {card.kind === "open" ? (
              <section className="def-card" style={{ top: cardTop }}>
                <h2>{card.lemma}</h2>
                {card.entry ? (
                  <>
                    <p className="gloss">
                      {card.entry.chinese} {card.entry.phonetic}
                    </p>
                    <p className="source">{LEXICON_SOURCE_LABEL}</p>
                  </>
                ) : (
                  <p className="gloss">词库没有这个词</p>
                )}
                <p className="sentence">{card.sentence}</p>
                <div className="card-actions">
                  <button
                    className="primary"
                    type="button"
                    disabled={card.entry === null || card.save === "saving" || card.save === "saved"}
                    onClick={saveCurrent}
                  >
                    {card.save === "saved" ? "已保存" : "保存到云端"}
                  </button>
                  <button className="ghost" type="button" onClick={() => setCard({ kind: "hidden" })}>
                    关闭
                  </button>
                </div>
                {card.save === "error" ? <p className="status">保存失败，请再试一次。</p> : null}
              </section>
            ) : null}
          </aside>
        </div>
      </main>
    </>
  );
}
