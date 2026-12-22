import { GAMING_CATALOG } from "../../data/gaming/catalog.js";
import { GAMING_FALLBACK } from "../../data/gaming/fallback.js";
import { getCache, setCache } from "../../js/storage.js";
import { fetchJson } from "../../js/utils.js";
import { normalizeOpenTdbQuestion } from "../../js/question-engine.js";

const CACHE_MAX_AGE_MS = 1000 * 60 * 30;

// Optional IGDB support can be added later through a serverless proxy.
// No IGDB credentials are stored or required in this client.
export const igdbProvider = {
  enabled: false,
  async load() {
    return [];
  },
};

export async function loadOpenTdbQuestions(difficulty) {
  const cached = getCache("gaming");
  if (cached?.savedAt && cached.difficulty === difficulty && Array.isArray(cached.questions) && Date.now() - cached.savedAt < CACHE_MAX_AGE_MS) {
    return cached.questions;
  }

  try {
    const url = `https://opentdb.com/api.php?amount=20&category=15&difficulty=${difficulty}&type=multiple`;
    const payload = await fetchJson(url);
    if (payload.response_code !== 0 || !Array.isArray(payload.results)) {
      throw new Error("Open Trivia Database returned no questions.");
    }
    const questions = payload.results
      .map((item, index) => normalizeOpenTdbQuestion(item, index))
      .filter(Boolean);
    setCache("gaming", { savedAt: Date.now(), difficulty, questions });
    return questions;
  } catch {
    return cached?.questions || [];
  }
}

export function gamingRewards() {
  return GAMING_CATALOG.map((item) => ({ ...item }));
}

export function gamingFallbackCount() {
  return GAMING_FALLBACK.length;
}
