"use client";

import { FormEvent, useEffect, useState } from "react";
import { parseSavedWordList } from "@/domain/parse";
import type { SavedWord } from "@/domain/types";
import { SiteHeader } from "../site-header";

export function BookView() {
  const [draft, setDraft] = useState("");
  const [query, setQuery] = useState("");
  const [words, setWords] = useState<SavedWord[] | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    let cancelled = false;
    const params = query.trim() === "" ? "" : `?q=${encodeURIComponent(query.trim())}`;
    fetch(`/api/words${params}`)
      .then(async (response) => {
        const payload: unknown = await response.json();
        if (!response.ok) {
          throw new Error("lookup_failed");
        }
        return parseSavedWordList(payload);
      })
      .then((parsed) => {
        if (cancelled) {
          return;
        }
        if (parsed === null) {
          setError("生词本读取失败。");
          setWords([]);
          return;
        }
        setError("");
        setWords(parsed);
      })
      .catch(() => {
        if (!cancelled) {
          setError("生词本读取失败。");
          setWords([]);
        }
      });
    return () => {
      cancelled = true;
    };
  }, [query]);

  function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setQuery(draft);
  }

  return (
    <>
      <SiteHeader />
      <main className="page book">
        <h1>云端生词本</h1>
        <p className="book-lead">输入英文或中文查找已保存的词，点击条目复习释义和原句。</p>
        <form className="search" onSubmit={onSubmit}>
          <input
            value={draft}
            onChange={(event) => setDraft(event.target.value)}
            placeholder="英文或中文"
            aria-label="查找已保存的词"
          />
          <button className="primary" type="submit">
            查找
          </button>
        </form>
        {error ? <p className="empty">{error}</p> : null}
        {words === null ? <p className="empty">正在读取生词本。</p> : null}
        {words !== null && words.length === 0 && error === "" ? (
          <p className="empty">{query.trim() === "" ? "还没有保存的词。" : "没有找到已保存的词。"}</p>
        ) : null}
        {words !== null && words.length > 0 ? (
          <div className="word-list">
            {words.map((word) => (
              <article className="word-item" key={word.lemma}>
                <header>
                  <span>{word.lemma}</span>
                  <span className="chinese">{word.chinese}</span>
                </header>
                <p>
                  {word.phonetic} · {word.sentence}
                </p>
              </article>
            ))}
          </div>
        ) : null}
      </main>
    </>
  );
}
