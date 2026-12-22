import { materializeFallbackQuestion, validateQuestion } from "./question-engine.js";
import { shuffle } from "./utils.js";

export const TIER_MIX = {
  easy: { 1: 0.9, 2: 0.1 },
  medium: { 1: 0.3, 2: 0.5, 3: 0.2 },
  hard: { 2: 0.1, 3: 0.5, 4: 0.4 },
};

function allowedDifficulties(difficulty) {
  if (difficulty === "easy") return new Set(["easy"]);
  if (difficulty === "medium") return new Set(["easy", "medium"]);
  return new Set(["medium", "hard"]);
}

function countsForMix(count, mix) {
  const entries = Object.entries(mix).map(([tier, weight]) => [Number(tier), weight]);
  const raw = entries.map(([tier, weight]) => ({ tier, exact: count * weight }));
  const assigned = raw.map((item) => ({ ...item, count: Math.floor(item.exact) }));
  let remaining = count - assigned.reduce((sum, item) => sum + item.count, 0);
  assigned
    .slice()
    .sort((a, b) => (b.exact - b.count) - (a.exact - a.count))
    .forEach((item) => {
      if (remaining <= 0) return;
      const target = assigned.find((entry) => entry.tier === item.tier);
      target.count += 1;
      remaining -= 1;
    });
  return Object.fromEntries(assigned.map((item) => [item.tier, item.count]));
}

function preferFresh(entries, recentIds, performance) {
  const recent = new Set(recentIds || []);
  return shuffle(entries).sort((a, b) => {
    const aRecent = recent.has(a.id) ? 1 : 0;
    const bRecent = recent.has(b.id) ? 1 : 0;
    if (aRecent !== bRecent) return aRecent - bRecent;
    const aStats = performance?.[a.id];
    const bStats = performance?.[b.id];
    const aSeen = aStats?.presented || 0;
    const bSeen = bStats?.presented || 0;
    return aSeen - bSeen;
  });
}

function takeFromTier(pool, tier, needed, used) {
  const picked = [];
  for (const entry of pool) {
    if (picked.length >= needed) break;
    if (used.has(entry.id) || Number(entry.tier) !== tier) continue;
    picked.push(entry);
    used.add(entry.id);
  }
  return picked;
}

function fillShortage(pool, needed, used) {
  const picked = [];
  for (const entry of pool) {
    if (picked.length >= needed) break;
    if (used.has(entry.id)) continue;
    picked.push(entry);
    used.add(entry.id);
  }
  return picked;
}

function orderEasyQuestions(entries, count) {
  const veryEasy = shuffle(entries.filter((entry) => entry.veryEasy && Number(entry.tier) === 1));
  const tier1 = shuffle(entries.filter((entry) => Number(entry.tier) === 1 && !entry.veryEasy));
  const tier2 = shuffle(entries.filter((entry) => Number(entry.tier) === 2));
  const leftover = shuffle(entries.filter((entry) => !veryEasy.includes(entry) && !tier1.includes(entry) && !tier2.includes(entry)));
  const openingCount = Math.min(3, count);
  const closingCount = count >= 10 ? Math.max(2, Math.round(count * 0.3)) : Math.max(0, count - openingCount);
  const ordered = [];

  const take = (source) => {
    while (source.length && ordered.length < count) {
      ordered.push(source.shift());
      if (ordered.length >= openingCount && source === veryEasy) break;
    }
  };

  take(veryEasy);
  while (ordered.length < openingCount) {
    const next = tier1.shift() || leftover.shift() || tier2.shift();
    if (!next) break;
    ordered.push(next);
  }

  const middleTarget = Math.max(openingCount, count - closingCount);
  while (ordered.length < middleTarget) {
    const next = tier1.shift() || veryEasy.shift() || leftover.shift() || tier2.shift();
    if (!next) break;
    ordered.push(next);
  }

  while (ordered.length < count) {
    const next = tier2.shift() || tier1.shift() || leftover.shift() || veryEasy.shift();
    if (!next) break;
    ordered.push(next);
  }

  return ordered;
}

export function selectCuratedQuiz(bank, { difficulty, count, recentIds = [], performance = {} }) {
  const allowed = allowedDifficulties(difficulty);
  const eligible = bank.filter((entry) => allowed.has(entry.difficulty) && Number(entry.tier) >= 1 && Number(entry.tier) <= 4);
  const ranked = preferFresh(eligible, recentIds, performance);
  const mix = TIER_MIX[difficulty] || TIER_MIX.medium;
  const needed = countsForMix(count, mix);
  const used = new Set();
  const selected = [];

  if (difficulty === "easy") {
    const opening = preferFresh(
      eligible.filter((entry) => entry.veryEasy && Number(entry.tier) === 1),
      recentIds,
      performance
    );
    selected.push(...takeFromTier(opening, 1, Math.min(3, count), used));
    needed[1] = Math.max(0, (needed[1] || 0) - selected.length);
  }

  Object.entries(needed).forEach(([tier, amount]) => {
    selected.push(...takeFromTier(ranked, Number(tier), amount, used));
  });

  if (selected.length < count) {
    selected.push(...fillShortage(ranked, count - selected.length, used));
  }

  const ordered = difficulty === "easy" ? orderEasyQuestions(selected, count) : shuffle(selected);
  const questions = ordered
    .map((entry) => materializeFallbackQuestion(entry))
    .filter((question) => question && validateQuestion(question));

  const reserve = difficulty === "easy"
    ? preferFresh(bank.filter((entry) => entry.difficulty === "easy" && entry.veryEasy && Number(entry.tier) === 1), recentIds, performance)
      .filter((entry) => !used.has(entry.id))
      .map((entry) => materializeFallbackQuestion(entry))
      .filter(Boolean)
    : [];

  return { questions: questions.slice(0, count), reserve };
}

export function nextApproachableQuestion(game) {
  if (!game || game.difficulty !== "easy" || !Array.isArray(game.reserve) || !game.reserve.length) return null;
  const used = new Set(game.questions.map((question) => question.key));
  const index = game.reserve.findIndex((question) => !used.has(question.key));
  if (index < 0) return null;
  const [question] = game.reserve.splice(index, 1);
  return question;
}

export function identifyMisclassified(performance, bank) {
  return bank.flatMap((entry) => {
    const stats = performance?.[entry.id];
    if (!stats || stats.presented < 8) return [];
    const accuracy = stats.correct / stats.presented;
    if (entry.difficulty === "easy" && accuracy < 0.7) {
      return [{ id: entry.id, reason: "easy-too-hard", accuracy }];
    }
    if (entry.difficulty === "hard" && accuracy > 0.85) {
      return [{ id: entry.id, reason: "hard-too-easy", accuracy }];
    }
    return [];
  });
}
