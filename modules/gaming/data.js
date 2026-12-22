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
  const rewards = [
    ["game-mario", "Mario Kart Trophy"],
    ["game-pacman", "Arcade Cabinet"],
    ["game-sonic", "Speed Badge"],
    ["game-zelda", "Hyrule Crest"],
    ["game-tetris", "Block Master"],
    ["game-playstation", "Console Pioneer"],
    ["game-halo", "Spartan Badge"],
    ["game-minecraft", "Block Builder"],
    ["game-pokemon", "Trainer Badge"],
    ["game-switch", "Hybrid Console"],
    ["game-invaders", "Arcade Ace"],
    ["game-gameboy", "Handheld Hero"],
    ["game-tlou", "Survivor Badge"],
    ["game-sf2", "Fighting Champ"],
    ["game-dk", "Jungle Barrel"],
    ["game-wii", "Motion Master"],
    ["game-ff", "Crystal Quest"],
    ["game-badge-1", "Pixel Star"],
    ["game-badge-2", "Combo King"],
    ["game-badge-3", "High Score"],
    ["game-badge-4", "Continue Token"],
    ["game-badge-5", "Boss Clear"],
    ["game-badge-6", "Secret Level"],
    ["game-badge-7", "Speedrun"],
    ["game-badge-8", "Co-op Clear"],
    ["game-badge-9", "New Game Plus"],
    ["game-badge-10", "Platinum Run"],
    ["game-badge-11", "Arcade Night"],
    ["game-badge-12", "Final Stage"],
  ];

  return rewards.map(([id, name]) => ({
    id,
    displayName: name,
    kind: "trophy",
    alignmentLabel: "Trophy",
    image: "assets/rewards/gaming-trophy.svg",
    images: {
      lg: "assets/rewards/gaming-trophy.svg",
      md: "assets/rewards/gaming-trophy.svg",
      sm: "assets/rewards/gaming-trophy.svg",
    },
    fact: "Unlocked by answering a video game trivia question correctly.",
  }));
}

export function gamingFallbackCount() {
  return GAMING_FALLBACK.length;
}
