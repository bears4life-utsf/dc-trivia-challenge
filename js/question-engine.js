import { decodeHtml, isUsableText, shuffle } from "./utils.js";

export function validateQuestion(question) {
  if (!question || !isUsableText(question.prompt) || !Array.isArray(question.answers)) return false;
  if (question.answers.length !== 4) return false;
  const texts = question.answers.map((answer) => String(answer.text || "").trim().toLowerCase());
  if (texts.some((text) => !isUsableText(text))) return false;
  if (new Set(texts).size !== 4) return false;
  const correct = question.answers.filter((answer) => answer.correct);
  if (correct.length !== 1) return false;
  if (question.correctIndex < 0 || question.correctIndex > 3) return false;
  if (!question.answers[question.correctIndex]?.correct) return false;
  return true;
}

export function materializeFallbackQuestion(entry) {
  const answers = shuffle([
    { text: decodeHtml(entry.correct), correct: true },
    ...entry.incorrect.map((text) => ({ text: decodeHtml(text), correct: false })),
  ]);
  const question = {
    key: entry.id,
    type: "curated",
    prompt: decodeHtml(entry.prompt),
    answers,
    correctIndex: answers.findIndex((answer) => answer.correct),
    explanation: decodeHtml(entry.explanation),
    fact: decodeHtml(entry.fact || entry.explanation),
    rewardId: String(entry.rewardId),
    difficulty: entry.difficulty || "medium",
    tier: Number(entry.tier) || 2,
    veryEasy: Boolean(entry.veryEasy),
    category: entry.category || "",
    source: entry.source || "",
  };
  return validateQuestion(question) ? question : null;
}

export function selectFallbackQuestions(bank, { difficulty, count, usedKeys = new Set() }) {
  const ranked = shuffle(bank.filter((entry) => {
    if (difficulty === "easy") return entry.difficulty !== "hard";
    if (difficulty === "hard") return entry.difficulty !== "easy";
    return true;
  }));
  const pool = ranked.length >= count ? ranked : shuffle(bank);
  const questions = [];
  for (const entry of pool) {
    if (usedKeys.has(entry.id)) continue;
    const question = materializeFallbackQuestion(entry);
    if (!question) continue;
    usedKeys.add(entry.id);
    questions.push(question);
    if (questions.length >= count) break;
  }
  return questions;
}

export function mergeQuestionSets(primary, fallback, count) {
  const used = new Set();
  const merged = [];
  [...primary, ...fallback].forEach((question) => {
    if (!validateQuestion(question) || used.has(question.key)) return;
    used.add(question.key);
    merged.push(question);
  });
  return merged.slice(0, count);
}

export function normalizeOpenTdbQuestion(raw, index) {
  const correct = decodeHtml(raw.correct_answer);
  const incorrect = (raw.incorrect_answers || []).map(decodeHtml);
  if (incorrect.length !== 3) return null;
  const answers = shuffle([
    { text: correct, correct: true },
    ...incorrect.map((text) => ({ text, correct: false })),
  ]);
  const question = {
    key: `opentdb:${index}:${decodeHtml(raw.question)}`,
    type: "opentdb",
    prompt: decodeHtml(raw.question),
    answers,
    correctIndex: answers.findIndex((answer) => answer.correct),
    explanation: `The correct answer is ${correct}.`,
    fact: `This question comes from the Open Trivia Database video game category.`,
    rewardId: `game-badge-${(index % 12) + 1}`,
    difficulty: raw.difficulty || "medium",
  };
  return validateQuestion(question) ? question : null;
}
