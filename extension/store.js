const SAVED_WORDS_KEY = "savedWords";

function parseSavedWord(value) {
  if (value === null || typeof value !== "object") {
    return null;
  }
  const lemma = typeof value.lemma === "string" ? normalizeWord(value.lemma) : null;
  if (lemma === null) {
    return null;
  }
  if (typeof value.chinese !== "string") {
    return null;
  }
  if (typeof value.sentence !== "string") {
    return null;
  }
  if (typeof value.pageUrl !== "string") {
    return null;
  }
  if (typeof value.savedAt !== "string") {
    return null;
  }
  return {
    lemma,
    chinese: value.chinese,
    sentence: value.sentence,
    pageUrl: value.pageUrl,
    savedAt: value.savedAt,
  };
}

function parseSavedWords(raw) {
  if (raw === null || typeof raw !== "object" || Array.isArray(raw)) {
    return {};
  }
  const book = {};
  for (const [key, value] of Object.entries(raw)) {
    const word = parseSavedWord(value);
    if (word !== null && word.lemma === key) {
      book[key] = word;
    }
  }
  return book;
}

function upsertSavedWord(book, word) {
  return { ...book, [word.lemma]: word };
}

function lookupSavedWords(book, query) {
  const words = Object.values(book).sort((left, right) => right.savedAt.localeCompare(left.savedAt));
  const trimmed = String(query).trim();
  if (trimmed === "") {
    return words;
  }
  const english = trimmed.toLowerCase();
  return words.filter((word) => word.lemma.includes(english) || word.chinese.includes(trimmed));
}

function hiddenPopup() {
  return { kind: "hidden" };
}

function openPopup(fields) {
  return {
    kind: "open",
    lemma: fields.lemma,
    sentence: fields.sentence,
    pageUrl: fields.pageUrl,
    rect: fields.rect,
    translation: { kind: "pending" },
    sentenceTranslation: { kind: "pending" },
    draftChinese: "",
    save: "idle",
  };
}

function chineseForSave(popup) {
  const chinese = String(popup.draftChinese ?? "").trim();
  return chinese === "" ? null : chinese;
}

function savedWordFromPopup(popup, savedAt) {
  return {
    lemma: popup.lemma,
    chinese: chineseForSave(popup) ?? "",
    sentence: popup.sentence,
    pageUrl: popup.pageUrl,
    savedAt,
  };
}
