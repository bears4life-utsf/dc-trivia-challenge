import { selectCuratedQuiz } from "./difficulty.js";
import { getQuestionPerformance, getRecentQuestionIds } from "./storage.js";

export function buildCuratedQuiz(moduleId, bank, { difficulty, count }) {
  const quiz = selectCuratedQuiz(bank, {
    difficulty,
    count,
    recentIds: getRecentQuestionIds(moduleId),
    performance: getQuestionPerformance(moduleId),
  });
  if (quiz.questions.length < count) {
    throw new Error("Not enough curated questions are available for this round.");
  }
  return quiz;
}
