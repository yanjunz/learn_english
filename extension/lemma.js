function normalizeWord(raw) {
  const letters = String(raw)
    .trim()
    .toLowerCase()
    .replace(/^[^a-z]+/, "")
    .replace(/[^a-z]+$/, "");
  return /^[a-z]+$/.test(letters) ? letters : null;
}
