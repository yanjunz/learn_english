const UNAVAILABLE_MESSAGE = "当前浏览器不能翻译。";
const POPUP_GAP = 8;
const POPUP_WIDTH = 280;

let popup = hiddenPopup();
let host = null;
let shadow = null;
let translator = null;
let translateTicket = 0;

function surroundingText(selection) {
  const node = selection.anchorNode;
  const element = node instanceof Element ? node : node?.parentElement;
  const block =
    element?.closest("p, li, h1, h2, h3, h4, h5, h6, td, th, blockquote, article, section, div") ??
    element;
  return block?.textContent ?? selection.toString();
}

function sentenceContaining(text, lemma) {
  const sentences = text.split(/(?<=[.!?。！？])\s+/);
  for (const sentence of sentences) {
    const tokens = sentence.toLowerCase().match(/[a-z]+/g) ?? [];
    if (tokens.includes(lemma)) {
      return sentence.trim();
    }
  }
  return text.trim();
}

function selectionIsInsidePopup(event) {
  if (host === null) {
    return false;
  }
  return event.composedPath().includes(host);
}

function placePopup(card, rect) {
  const viewportWidth = window.innerWidth;
  const viewportHeight = window.innerHeight;
  let left = rect.left;
  let top = rect.bottom + POPUP_GAP;
  if (left + POPUP_WIDTH > viewportWidth - POPUP_GAP) {
    left = Math.max(POPUP_GAP, viewportWidth - POPUP_WIDTH - POPUP_GAP);
  }
  if (left < POPUP_GAP) {
    left = POPUP_GAP;
  }
  card.style.left = `${left}px`;
  card.style.top = `${top}px`;
  const box = card.getBoundingClientRect();
  if (box.bottom > viewportHeight - POPUP_GAP) {
    const above = rect.top - box.height - POPUP_GAP;
    card.style.top = `${Math.max(POPUP_GAP, above)}px`;
  }
}

function ensureHost() {
  if (host !== null && shadow !== null) {
    return;
  }
  host = document.createElement("div");
  host.setAttribute("data-learn-english-popup", "");
  shadow = host.attachShadow({ mode: "closed" });
  const style = document.createElement("style");
  style.textContent = `
    :host { all: initial; }
    .card {
      position: fixed;
      z-index: 2147483647;
      width: ${POPUP_WIDTH}px;
      box-sizing: border-box;
      padding: 12px 14px;
      border: 1px solid #d7c4a3;
      border-radius: 10px;
      background: #fffaf2;
      color: #2b2118;
      font: 14px/1.45 "PingFang SC", "Noto Sans SC", sans-serif;
      box-shadow: 0 8px 24px rgba(43, 33, 24, 0.16);
    }
    h2 {
      margin: 0 0 6px;
      font-size: 18px;
      font-weight: 650;
    }
    .label {
      margin: 0 0 4px;
      color: #8a5a2b;
      font-size: 12px;
    }
    .chinese {
      display: block;
      width: 100%;
      box-sizing: border-box;
      margin: 0 0 8px;
      border: 1px solid #d7c4a3;
      border-radius: 8px;
      padding: 6px 8px;
      background: #fff;
      color: #2b2118;
      font: inherit;
      font-size: 16px;
    }
    .chinese:disabled {
      background: #f7f0e6;
    }
    .status, .sentence, .sentence-chinese {
      margin: 0 0 8px;
      color: #5c4b3a;
    }
    .sentence-chinese {
      color: #2b2118;
    }
    .actions {
      display: flex;
      gap: 8px;
    }
    button {
      border: 0;
      border-radius: 8px;
      padding: 6px 12px;
      font: inherit;
      cursor: pointer;
    }
    .save {
      background: #8a5a2b;
      color: #fffaf2;
    }
    .save:disabled {
      opacity: 0.55;
      cursor: default;
    }
    .close {
      background: #efe4d4;
      color: #2b2118;
    }
  `;
  shadow.append(style);
  document.documentElement.append(host);
}

function renderPopup() {
  ensureHost();
  const existing = shadow.querySelector(".card");
  const previous = existing?.querySelector(".chinese");
  const restoreFocus =
    previous instanceof HTMLInputElement && shadow.activeElement === previous;
  const selectionStart = restoreFocus ? previous.selectionStart : null;
  const selectionEnd = restoreFocus ? previous.selectionEnd : null;
  if (existing) {
    existing.remove();
  }
  if (popup.kind !== "open") {
    return;
  }
  const card = document.createElement("section");
  card.className = "card";
  const title = document.createElement("h2");
  title.textContent = popup.lemma;
  card.append(title);

  if (popup.translation.kind === "pending") {
    const pending = document.createElement("p");
    pending.className = "status";
    pending.textContent = "正在翻译。";
    card.append(pending);
  } else if (popup.translation.kind === "ready") {
    const label = document.createElement("p");
    label.className = "label";
    label.textContent = "机器翻译";
    const chinese = document.createElement("input");
    chinese.className = "chinese";
    chinese.type = "text";
    chinese.value = popup.draftChinese;
    chinese.setAttribute("aria-label", "要保存的中文");
    chinese.disabled = popup.save === "saving" || popup.save === "saved";
    chinese.addEventListener("input", () => {
      if (popup.kind !== "open") {
        return;
      }
      const clearEmpty = popup.save === "empty";
      popup = {
        ...popup,
        draftChinese: chinese.value,
        save: clearEmpty ? "idle" : popup.save,
      };
      if (clearEmpty) {
        renderPopup();
      }
    });
    card.append(label, chinese);
  } else {
    const missing = document.createElement("p");
    missing.className = "status";
    missing.textContent = popup.translation.message;
    card.append(missing);
  }

  const sentence = document.createElement("p");
  sentence.className = "sentence";
  sentence.textContent = popup.sentence;
  card.append(sentence);

  if (popup.translation.kind === "ready" && popup.sentenceTranslation.kind === "pending") {
    const pendingSentence = document.createElement("p");
    pendingSentence.className = "status";
    pendingSentence.textContent = "正在翻译原句。";
    card.append(pendingSentence);
  } else if (popup.sentenceTranslation.kind === "ready") {
    const sentenceLabel = document.createElement("p");
    sentenceLabel.className = "label";
    sentenceLabel.textContent = "原句翻译";
    const sentenceChinese = document.createElement("p");
    sentenceChinese.className = "sentence-chinese";
    sentenceChinese.textContent = popup.sentenceTranslation.chinese;
    card.append(sentenceLabel, sentenceChinese);
  }

  const actions = document.createElement("div");
  actions.className = "actions";
  const save = document.createElement("button");
  save.className = "save";
  save.type = "button";
  save.textContent = popup.save === "saved" ? "已保存" : "保存";
  save.disabled =
    popup.translation.kind !== "ready" || popup.save === "saving" || popup.save === "saved";
  save.addEventListener("click", () => {
    void saveCurrent();
  });
  const close = document.createElement("button");
  close.className = "close";
  close.type = "button";
  close.textContent = "关闭";
  close.addEventListener("click", () => {
    popup = hiddenPopup();
    renderPopup();
  });
  actions.append(save, close);
  card.append(actions);

  if (popup.save === "error") {
    const error = document.createElement("p");
    error.className = "status";
    error.textContent = "保存失败，请再试一次。";
    card.append(error);
  }

  if (popup.save === "empty") {
    const empty = document.createElement("p");
    empty.className = "status";
    empty.textContent = "请填写要保存的中文。";
    card.append(empty);
  }

  shadow.append(card);
  placePopup(card, popup.rect);

  if (restoreFocus) {
    const next = card.querySelector(".chinese");
    if (next instanceof HTMLInputElement && !next.disabled) {
      next.focus();
      if (selectionStart !== null && selectionEnd !== null) {
        next.setSelectionRange(selectionStart, selectionEnd);
      }
    }
  }
}

function startTranslatorCreate() {
  if (translator !== null) {
    return Promise.resolve(translator);
  }
  const api = globalThis.Translator;
  if (!api || typeof api.create !== "function") {
    return Promise.reject(new Error("translator_missing"));
  }
  return api.create({
    sourceLanguage: "en",
    targetLanguage: "zh",
  });
}

async function translateOpenWord(lemma, ticket, createPromise) {
  try {
    const api = globalThis.Translator;
    if (!api || typeof api.availability !== "function") {
      throw new Error("translator_missing");
    }
    const availability = await api.availability({
      sourceLanguage: "en",
      targetLanguage: "zh",
    });
    if (availability === "unavailable") {
      throw new Error("translator_unavailable");
    }
    translator = await createPromise;
    const chinese = await translator.translate(lemma);
    if (popup.kind !== "open" || popup.lemma !== lemma || ticket !== translateTicket) {
      return;
    }
    popup = {
      ...popup,
      translation: { kind: "ready", chinese: String(chinese) },
      draftChinese: String(chinese),
    };
    renderPopup();
    const sentenceChinese = await translator.translate(popup.sentence);
    if (popup.kind !== "open" || popup.lemma !== lemma || ticket !== translateTicket) {
      return;
    }
    popup = {
      ...popup,
      sentenceTranslation: { kind: "ready", chinese: String(sentenceChinese) },
    };
  } catch {
    void createPromise.catch(() => {});
    if (ticket !== translateTicket) {
      return;
    }
    if (popup.kind !== "open" || popup.lemma !== lemma) {
      return;
    }
    if (popup.translation.kind === "ready") {
      popup = {
        ...popup,
        sentenceTranslation: { kind: "unavailable" },
      };
    } else {
      translator = null;
      popup = {
        ...popup,
        translation: { kind: "unavailable", message: UNAVAILABLE_MESSAGE },
        sentenceTranslation: { kind: "unavailable" },
      };
    }
  }
  renderPopup();
}

async function saveCurrent() {
  if (popup.kind !== "open" || popup.translation.kind !== "ready" || popup.save === "saving") {
    return;
  }
  if (chineseForSave(popup) === null) {
    popup = { ...popup, save: "empty" };
    renderPopup();
    return;
  }
  const current = popup;
  popup = { ...current, save: "saving" };
  renderPopup();
  const word = savedWordFromPopup(current, new Date().toISOString());
  try {
    const stored = await chrome.storage.local.get(SAVED_WORDS_KEY);
    const book = parseSavedWords(stored[SAVED_WORDS_KEY]);
    await chrome.storage.local.set({
      [SAVED_WORDS_KEY]: upsertSavedWord(book, word),
    });
    if (popup.kind === "open" && popup.lemma === word.lemma) {
      popup = { ...popup, save: "saved" };
    }
  } catch {
    if (popup.kind === "open" && popup.lemma === word.lemma) {
      popup = { ...popup, save: "error" };
    }
  }
  renderPopup();
}

function onMouseUp(event) {
  if (selectionIsInsidePopup(event)) {
    return;
  }
  const selection = window.getSelection();
  const selected = selection?.toString() ?? "";
  const lemma = normalizeWord(selected);
  if (lemma === null || selection === null || selection.rangeCount === 0) {
    popup = hiddenPopup();
    renderPopup();
    return;
  }
  const range = selection.getRangeAt(0);
  const rect = range.getBoundingClientRect();
  const sentence = sentenceContaining(surroundingText(selection), lemma);
  popup = openPopup({
    lemma,
    sentence,
    pageUrl: location.href,
    rect: {
      top: rect.top,
      bottom: rect.bottom,
      left: rect.left,
      right: rect.right,
    },
  });
  translateTicket += 1;
  const createPromise = startTranslatorCreate();
  renderPopup();
  void translateOpenWord(lemma, translateTicket, createPromise);
}

document.addEventListener("mouseup", onMouseUp);
