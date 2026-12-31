const queryInput = document.getElementById("query");
const searchForm = document.getElementById("search-form");
const empty = document.getElementById("empty");
const wordList = document.getElementById("word-list");

let book = {};
let query = "";

function renderBook() {
  const words = lookupSavedWords(book, query);
  wordList.replaceChildren();
  if (Object.keys(book).length === 0) {
    empty.hidden = false;
    empty.textContent = "还没有保存的词。";
    return;
  }
  if (words.length === 0) {
    empty.hidden = false;
    empty.textContent = "没有找到已保存的词。";
    return;
  }
  empty.hidden = true;
  empty.textContent = "";
  for (const word of words) {
    const item = document.createElement("article");
    item.className = "word-item";
    const header = document.createElement("header");
    const lemma = document.createElement("span");
    lemma.textContent = word.lemma;
    const chinese = document.createElement("span");
    chinese.className = "chinese";
    chinese.textContent = word.chinese;
    header.append(lemma, chinese);
    const sentence = document.createElement("p");
    sentence.textContent = word.sentence;
    item.append(header, sentence);
    wordList.append(item);
  }
}

async function loadBook() {
  const stored = await chrome.storage.local.get(SAVED_WORDS_KEY);
  book = parseSavedWords(stored[SAVED_WORDS_KEY]);
  renderBook();
}

searchForm.addEventListener("submit", (event) => {
  event.preventDefault();
  query = queryInput.value;
  renderBook();
});

queryInput.addEventListener("input", () => {
  query = queryInput.value;
  renderBook();
});

void loadBook();
