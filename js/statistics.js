import { getCollection, getCollectionTotal, getStats, saveStats } from "./storage.js";

export function recordGame(moduleId, summary, answeredCount) {
  const stats = getStats(moduleId);
  stats.gamesPlayed += 1;
  stats.questionsAnswered += answeredCount;
  stats.correctAnswers += summary.correctCount;
  stats.highestScore = Math.max(stats.highestScore, summary.score);
  stats.longestStreak = Math.max(stats.longestStreak, summary.longestStreak);
  stats.totalPoints += summary.score;
  stats.lastPlayed = new Date().toISOString();
  saveStats(moduleId, stats);
  return stats;
}

export function accuracyPercent(stats) {
  if (!stats.questionsAnswered) return 0;
  return Math.round((stats.correctAnswers / stats.questionsAnswered) * 100);
}

export function collectionProgress(moduleId) {
  const unlocked = getCollection(moduleId).length;
  const total = getCollectionTotal(moduleId);
  const percent = total ? Math.round((unlocked / total) * 100) : 0;
  return { unlocked, total, percent };
}

export function overallStats(moduleIds) {
  const combined = {
    gamesPlayed: 0,
    questionsAnswered: 0,
    correctAnswers: 0,
    highestScore: 0,
    longestStreak: 0,
    totalPoints: 0,
    lastPlayed: null,
    unlocked: 0,
    totalItems: 0,
  };

  const byModule = moduleIds.map((moduleId) => {
    const stats = getStats(moduleId);
    const collection = collectionProgress(moduleId);
    combined.gamesPlayed += stats.gamesPlayed;
    combined.questionsAnswered += stats.questionsAnswered;
    combined.correctAnswers += stats.correctAnswers;
    combined.highestScore = Math.max(combined.highestScore, stats.highestScore);
    combined.longestStreak = Math.max(combined.longestStreak, stats.longestStreak);
    combined.totalPoints += stats.totalPoints;
    combined.unlocked += collection.unlocked;
    combined.totalItems += collection.total;
    if (stats.lastPlayed && (!combined.lastPlayed || stats.lastPlayed > combined.lastPlayed)) {
      combined.lastPlayed = stats.lastPlayed;
    }
    return { moduleId, stats, collection, accuracy: accuracyPercent(stats) };
  });

  return {
    combined: {
      ...combined,
      accuracy: accuracyPercent(combined),
      collectionPercent: combined.totalItems
        ? Math.round((combined.unlocked / combined.totalItems) * 100)
        : 0,
    },
    byModule,
  };
}
