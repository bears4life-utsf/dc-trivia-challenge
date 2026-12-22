import { GAMING_FALLBACK } from "../../data/gaming/fallback.js";
import { mergeQuestionSets, selectFallbackQuestions } from "../../js/question-engine.js";
import { loadOpenTdbQuestions } from "./data.js";

export async function generateGamingQuiz({ difficulty, count }) {
  const live = await loadOpenTdbQuestions(difficulty);
  const fallback = selectFallbackQuestions(GAMING_FALLBACK, { difficulty, count });
  const merged = mergeQuestionSets([...live, ...fallback], fallback, count);
  if (merged.length < count) {
    throw new Error("Could not build a complete video game quiz.");
  }
  return merged;
}
