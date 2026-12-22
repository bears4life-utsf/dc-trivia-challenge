import { DEFAULT_SETTINGS, STORAGE_NAMESPACE } from "./config.js";

const LEGACY = {
  highScore: "dcTrivia.highScore",
  settings: "dcTrivia.settings",
  collection: "dcTrivia.collection",
  cache: "dcTrivia.apiCache",
};

function key(moduleId, suffix) {
  return `${STORAGE_NAMESPACE}.${moduleId}.${suffix}`;
}

function globalKey(suffix) {
  return `${STORAGE_NAMESPACE}.${suffix}`;
}

function readJson(storageKey, fallback) {
  try {
    const raw = localStorage.getItem(storageKey);
    if (!raw) return fallback;
    return JSON.parse(raw);
  } catch {
    return fallback;
  }
}

function writeJson(storageKey, value) {
  localStorage.setItem(storageKey, JSON.stringify(value));
}

function emptyStats() {
  return {
    gamesPlayed: 0,
    questionsAnswered: 0,
    correctAnswers: 0,
    highestScore: 0,
    longestStreak: 0,
    totalPoints: 0,
    lastPlayed: null,
  };
}

export function migrateLegacyDcData() {
  if (localStorage.getItem(globalKey("migrated")) === "1") return;

  const legacyScore = Number(readJson(LEGACY.highScore, 0)) || 0;
  const legacySettings = readJson(LEGACY.settings, null);
  const legacyCollection = readJson(LEGACY.collection, null);
  const legacyCache = readJson(LEGACY.cache, null);

  if (!localStorage.getItem(key("dc", "stats")) && legacyScore) {
    writeJson(key("dc", "stats"), { ...emptyStats(), highestScore: legacyScore });
  }
  if (!localStorage.getItem(key("dc", "settings")) && legacySettings) {
    writeJson(key("dc", "settings"), legacySettings);
  }
  if (!localStorage.getItem(key("dc", "collection")) && Array.isArray(legacyCollection)) {
    writeJson(key("dc", "collection"), legacyCollection.map(String));
  }
  if (!localStorage.getItem(key("dc", "cache")) && legacyCache) {
    writeJson(key("dc", "cache"), legacyCache);
  }

  localStorage.setItem(globalKey("migrated"), "1");
}

export function getSettings(moduleId) {
  const stored = readJson(key(moduleId, "settings"), null);
  const source = stored || (moduleId === "dc" ? readJson(LEGACY.settings, DEFAULT_SETTINGS) : DEFAULT_SETTINGS);
  const difficulty = ["easy", "medium", "hard"].includes(source.difficulty)
    ? source.difficulty
    : DEFAULT_SETTINGS.difficulty;
  const questionCount = [5, 10, 20].includes(Number(source.questionCount))
    ? Number(source.questionCount)
    : DEFAULT_SETTINGS.questionCount;
  return { difficulty, questionCount };
}

export function setSettings(moduleId, settings) {
  writeJson(key(moduleId, "settings"), {
    difficulty: settings.difficulty,
    questionCount: Number(settings.questionCount),
  });
}

export function getStats(moduleId) {
  const stored = readJson(key(moduleId, "stats"), null);
  const stats = { ...emptyStats(), ...(stored || {}) };
  if (moduleId === "dc" && !stats.highestScore) {
    stats.highestScore = Number(readJson(LEGACY.highScore, 0)) || 0;
  }
  return stats;
}

export function saveStats(moduleId, stats) {
  writeJson(key(moduleId, "stats"), stats);
  if (moduleId === "dc") {
    writeJson(LEGACY.highScore, stats.highestScore || 0);
  }
}

export function getCollection(moduleId) {
  const stored = readJson(key(moduleId, "collection"), null);
  if (Array.isArray(stored)) return stored.map(String);
  if (moduleId === "dc") {
    const legacy = readJson(LEGACY.collection, []);
    return Array.isArray(legacy) ? legacy.map(String) : [];
  }
  return [];
}

export function unlockItem(moduleId, itemId) {
  const collection = new Set(getCollection(moduleId));
  const id = String(itemId);
  const isNew = !collection.has(id);
  collection.add(id);
  const next = [...collection];
  writeJson(key(moduleId, "collection"), next);
  if (moduleId === "dc") {
    writeJson(LEGACY.collection, next.map(Number).filter(Number.isFinite));
  }
  if (isNew) {
    const recent = getRecentUnlocks(moduleId);
    recent.unshift({ id, at: Date.now() });
    writeJson(key(moduleId, "recent"), recent.slice(0, 24));
  }
  return { collection: next, isNew };
}

export function getRecentUnlocks(moduleId) {
  const stored = readJson(key(moduleId, "recent"), []);
  return Array.isArray(stored) ? stored : [];
}

export function getCache(moduleId) {
  const stored = readJson(key(moduleId, "cache"), null);
  if (stored) return stored;
  if (moduleId === "dc") return readJson(LEGACY.cache, null);
  return null;
}

export function setCache(moduleId, payload) {
  writeJson(key(moduleId, "cache"), payload);
  if (moduleId === "dc") writeJson(LEGACY.cache, payload);
}

export function setCollectionTotal(moduleId, total) {
  writeJson(key(moduleId, "collectionTotal"), Number(total) || 0);
}

export function getCollectionTotal(moduleId) {
  const stored = Number(readJson(key(moduleId, "collectionTotal"), 0));
  if (stored) return stored;
  if (moduleId === "dc") {
    const cache = getCache("dc");
    if (cache?.characters?.length) return cache.characters.length;
  }
  return 0;
}

export function saveActiveGame(game) {
  if (!game) {
    localStorage.removeItem(globalKey("activeGame"));
    return;
  }
  writeJson(globalKey("activeGame"), game);
}

export function getActiveGame() {
  return readJson(globalKey("activeGame"), null);
}

export function saveLastSummary(summary) {
  if (!summary) {
    sessionStorage.removeItem(globalKey("lastSummary"));
    return;
  }
  sessionStorage.setItem(globalKey("lastSummary"), JSON.stringify(summary));
}

export function getLastSummary() {
  try {
    const raw = sessionStorage.getItem(globalKey("lastSummary"));
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export function getQuestionPerformance(moduleId) {
  const stored = readJson(key(moduleId, "questionPerformance"), {});
  return stored && typeof stored === "object" ? stored : {};
}

export function recordQuestionPerformance(moduleId, questionId, { correct, responseMs }) {
  if (!questionId) return getQuestionPerformance(moduleId);
  const performance = getQuestionPerformance(moduleId);
  const current = performance[questionId] || {
    presented: 0,
    correct: 0,
    totalResponseMs: 0,
  };
  current.presented += 1;
  if (correct) current.correct += 1;
  current.totalResponseMs += Math.max(0, Number(responseMs) || 0);
  current.accuracy = current.presented ? current.correct / current.presented : 0;
  current.averageResponseMs = current.presented ? Math.round(current.totalResponseMs / current.presented) : 0;
  performance[questionId] = current;
  writeJson(key(moduleId, "questionPerformance"), performance);
  return performance;
}

export function getRecentQuestionIds(moduleId) {
  const stored = readJson(key(moduleId, "recentQuestions"), []);
  return Array.isArray(stored) ? stored.map(String) : [];
}

export function rememberQuestionIds(moduleId, questionIds) {
  const next = [...questionIds.map(String), ...getRecentQuestionIds(moduleId)];
  const unique = [];
  next.forEach((id) => {
    if (!unique.includes(id)) unique.push(id);
  });
  writeJson(key(moduleId, "recentQuestions"), unique.slice(0, 60));
}

export function saveQuestionReview(moduleId, review) {
  writeJson(key(moduleId, "questionReview"), Array.isArray(review) ? review : []);
}

export function setLastCategory(moduleId) {
  localStorage.setItem(globalKey("lastCategory"), moduleId);
}

export function getLastCategory() {
  return localStorage.getItem(globalKey("lastCategory")) || "dc";
}

export function getGlobalSetting(name, fallback) {
  return readJson(globalKey(`setting.${name}`), fallback);
}

export function setGlobalSetting(name, value) {
  writeJson(globalKey(`setting.${name}`), value);
}
