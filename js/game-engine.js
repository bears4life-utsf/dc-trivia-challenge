import { scoreAnswer } from "./scoring.js";

export function createGame({ moduleId, questions, difficulty, questionCount, reserve = [] }) {
  return {
    moduleId,
    questions,
    reserve,
    difficulty,
    questionCount,
    index: 0,
    score: 0,
    correctCount: 0,
    streak: 0,
    longestStreak: 0,
    consecutiveMisses: 0,
    unlockedThisGame: [],
    newlyUnlocked: [],
    answered: false,
    selectedIndex: null,
    lastResult: null,
    startedAt: Date.now(),
    questionStartedAt: Date.now(),
  };
}

export function currentQuestion(game) {
  return game.questions[game.index] || null;
}

export function answerQuestion(game, selectedIndex) {
  if (game.answered) return game.lastResult;

  const question = currentQuestion(game);
  const isCorrect = selectedIndex === question.correctIndex;
  game.answered = true;
  game.selectedIndex = selectedIndex;

  if (isCorrect) {
    game.correctCount += 1;
    game.streak += 1;
    game.longestStreak = Math.max(game.longestStreak, game.streak);
    game.consecutiveMisses = 0;
  } else {
    game.streak = 0;
    game.consecutiveMisses = (game.consecutiveMisses || 0) + 1;
  }

  const scored = scoreAnswer({ isCorrect, streakAfterAnswer: game.streak });
  game.score += scored.points;

  const rewardId = question.rewardId || question.characterId;
  if (isCorrect && rewardId != null && !game.unlockedThisGame.includes(String(rewardId))) {
    game.unlockedThisGame.push(String(rewardId));
  }

  game.lastResult = {
    isCorrect,
    selectedIndex,
    correctIndex: question.correctIndex,
    points: scored.points,
    bonus: scored.bonus,
    streak: game.streak,
    explanation: question.explanation,
    rewardId: rewardId != null ? String(rewardId) : null,
  };

  return game.lastResult;
}

export function goToNextQuestion(game) {
  if (!game.answered) return false;
  if (game.index >= game.questions.length - 1) return false;
  game.index += 1;
  game.answered = false;
  game.selectedIndex = null;
  game.lastResult = null;
  game.questionStartedAt = Date.now();
  return true;
}

export function isGameComplete(game) {
  return Boolean(game?.answered && game.index >= game.questions.length - 1);
}

export function summarizeGame(game) {
  const total = game.questions.length;
  const accuracy = total === 0 ? 0 : Math.round((game.correctCount / total) * 100);
  return {
    moduleId: game.moduleId,
    score: game.score,
    correctCount: game.correctCount,
    total,
    accuracy,
    longestStreak: game.longestStreak,
    difficulty: game.difficulty,
    unlockedThisGame: [...game.unlockedThisGame],
    newlyUnlocked: [...(game.newlyUnlocked || [])],
  };
}

export function formatShareSummary(summary, { appName, moduleName, url }) {
  return [
    appName,
    `${moduleName} Challenge`,
    `${summary.correctCount}/${summary.total} Correct`,
    `${summary.accuracy}% Accuracy`,
    `${summary.longestStreak} Answer Streak`,
    "Can you beat my score?",
    url,
  ].join("\n");
}
