const KEYS = {
  highScore: "dcTrivia.highScore",
  settings: "dcTrivia.settings",
  collection: "dcTrivia.collection",
  cache: "dcTrivia.apiCache",
};

const DEFAULT_SETTINGS = {
  difficulty: "easy",
  questionCount: 5,
};

function readJson(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw);
  } catch {
    return fallback;
  }
}

function writeJson(key, value) {
  localStorage.setItem(key, JSON.stringify(value));
}

export function getHighScore() {
  const value = Number(readJson(KEYS.highScore, 0));
  return Number.isFinite(value) ? value : 0;
}

export function setHighScore(score) {
  const next = Math.max(getHighScore(), Number(score) || 0);
  writeJson(KEYS.highScore, next);
  return next;
}

export function getSettings() {
  const stored = readJson(KEYS.settings, DEFAULT_SETTINGS);
  const difficulty = ["easy", "medium", "hard"].includes(stored.difficulty)
    ? stored.difficulty
    : DEFAULT_SETTINGS.difficulty;
  const questionCount = [5, 10, 20].includes(Number(stored.questionCount))
    ? Number(stored.questionCount)
    : DEFAULT_SETTINGS.questionCount;
  return { difficulty, questionCount };
}

export function setSettings(settings) {
  writeJson(KEYS.settings, {
    difficulty: settings.difficulty,
    questionCount: Number(settings.questionCount),
  });
}

export function getCollection() {
  const ids = readJson(KEYS.collection, []);
  return Array.isArray(ids) ? ids.map(Number).filter(Number.isFinite) : [];
}

export function unlockCharacter(id) {
  const collection = new Set(getCollection());
  collection.add(Number(id));
  const next = [...collection];
  writeJson(KEYS.collection, next);
  return next;
}

export function isUnlocked(id) {
  return getCollection().includes(Number(id));
}

export function getApiCache() {
  return readJson(KEYS.cache, null);
}

export function setApiCache(payload) {
  writeJson(KEYS.cache, payload);
}
