import { ANIME_FALLBACK } from "../../data/anime/fallback.js";
import { mergeQuestionSets, selectFallbackQuestions, validateQuestion } from "../../js/question-engine.js";
import { pick, shuffle } from "../../js/utils.js";

function makeQuestion({ key, prompt, correct, incorrect, rewardId, explanation, fact }) {
  const answers = shuffle([
    { text: String(correct), correct: true },
    ...incorrect.map((text) => ({ text: String(text), correct: false })),
  ]);
  return {
    key,
    prompt,
    answers,
    correctIndex: answers.findIndex((answer) => answer.correct),
    explanation,
    fact,
    rewardId,
  };
}

function uniqueValues(items, keyFn) {
  return [...new Set(items.map(keyFn).filter(Boolean))];
}

function generateFromCatalog(catalog, difficulty, count) {
  const questions = [];
  const used = new Set();
  const pool = difficulty === "easy" ? catalog.slice(0, 20) : catalog;
  let attempts = 0;

  while (questions.length < count && attempts < count * 30) {
    attempts += 1;
    const anime = pick(pool);
    if (!anime || used.has(anime.id)) continue;
    const others = shuffle(pool.filter((item) => item.id !== anime.id));
    let question = null;

    if (anime.year && others.filter((item) => item.year && item.year !== anime.year).length >= 3) {
      const years = uniqueValues(others.filter((item) => item.year !== anime.year), (item) => item.year).slice(0, 3);
      if (years.length === 3) {
        question = makeQuestion({
          key: `anime-year:${anime.id}`,
          prompt: `In which year did ${anime.displayName} first air or release?`,
          correct: anime.year,
          incorrect: years,
          rewardId: anime.id,
          explanation: `${anime.displayName} is listed with a ${anime.year} release year.`,
          fact: anime.studios[0] ? `${anime.displayName} was produced by ${anime.studios[0]}.` : `${anime.displayName} is a notable anime title.`,
        });
      }
    } else if (anime.studios[0]) {
      const studios = uniqueValues(others.filter((item) => item.studios[0] && item.studios[0] !== anime.studios[0]), (item) => item.studios[0]).slice(0, 3);
      if (studios.length === 3) {
        question = makeQuestion({
          key: `anime-studio:${anime.id}`,
          prompt: `Which studio produced ${anime.displayName}?`,
          correct: anime.studios[0],
          incorrect: studios,
          rewardId: anime.id,
          explanation: `${anime.displayName} was produced by ${anime.studios[0]}.`,
          fact: anime.year ? `${anime.displayName} is listed with a ${anime.year} release year.` : `${anime.displayName} is a notable anime title.`,
        });
      }
    } else if (anime.episodes && difficulty !== "easy") {
      const counts = uniqueValues(others.filter((item) => item.episodes && item.episodes !== anime.episodes), (item) => item.episodes).slice(0, 3);
      if (counts.length === 3) {
        question = makeQuestion({
          key: `anime-eps:${anime.id}`,
          prompt: `How many episodes are listed for ${anime.displayName}?`,
          correct: anime.episodes,
          incorrect: counts,
          rewardId: anime.id,
          explanation: `${anime.displayName} is listed with ${anime.episodes} episodes.`,
          fact: anime.source ? `${anime.displayName} is adapted from ${anime.source}.` : `${anime.displayName} is a notable anime title.`,
        });
      }
    }

    if (question && validateQuestion(question)) {
      used.add(anime.id);
      questions.push(question);
    }
  }

  return questions;
}

export function generateAnimeQuiz(catalog, { difficulty, count }) {
  const fallback = selectFallbackQuestions(ANIME_FALLBACK, { difficulty, count });
  if (!catalog?.length) {
    if (fallback.length < count) throw new Error("Anime fallback questions are incomplete.");
    return fallback;
  }
  const generated = generateFromCatalog(catalog, difficulty, count);
  const merged = mergeQuestionSets([...generated, ...fallback], [], count);
  if (merged.length < count) throw new Error("Could not build a complete anime quiz.");
  return merged;
}
