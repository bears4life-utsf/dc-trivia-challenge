import { MARVEL_FALLBACK } from "../../data/marvel/fallback.js";
import { mergeQuestionSets, selectFallbackQuestions, validateQuestion } from "../../js/question-engine.js";
import { pick, shuffle } from "../../js/utils.js";

function makeQuestion({ key, prompt, answers, rewardId, explanation, fact }) {
  const shuffled = shuffle(answers);
  return {
    key,
    prompt,
    answers: shuffled,
    correctIndex: shuffled.findIndex((answer) => answer.correct),
    explanation,
    fact,
    rewardId: String(rewardId),
  };
}

function uniqueNames(characters) {
  const counts = new Map();
  characters.forEach((character) => {
    counts.set(character.displayName, (counts.get(character.displayName) || 0) + 1);
  });
  return characters.filter((character) => counts.get(character.displayName) === 1);
}

function generateCharacterQuestions(characters, difficulty, count) {
  const pool = uniqueNames(
    difficulty === "easy" ? characters.filter((character) => character.isEasy) : characters
  );
  const usable = pool.length >= 8 ? pool : uniqueNames(characters);
  const questions = [];
  const used = new Set();
  let attempts = 0;

  while (questions.length < count && attempts < count * 40) {
    attempts += 1;
    const character = pick(usable);
    if (!character || used.has(character.id)) continue;
    const others = shuffle(usable.filter((item) => item.id !== character.id)).slice(0, 3);
    if (others.length < 3) continue;

    let question = null;
    if (character.fullName && character.fullName !== character.displayName && Math.random() > 0.4) {
      const distractors = others.filter((item) => item.fullName && item.fullName !== character.fullName).slice(0, 3);
      if (distractors.length === 3) {
        question = makeQuestion({
          key: `marvel-real:${character.id}`,
          prompt: `What is ${character.displayName}'s real name?`,
          answers: [
            { text: character.fullName, correct: true },
            ...distractors.map((item) => ({ text: item.fullName, correct: false })),
          ],
          rewardId: character.id,
          explanation: `${character.displayName}'s real name is ${character.fullName}.`,
          fact: character.firstAppearance
            ? `${character.displayName} first appeared in ${character.firstAppearance}.`
            : `${character.displayName} is a Marvel character.`,
        });
      }
    } else if (character.alignment === "bad" || character.alignment === "good") {
      const opposite = usable.filter((item) => item.alignment && item.alignment !== character.alignment && item.alignment !== "neutral");
      const distractors = shuffle(opposite).slice(0, 3);
      if (distractors.length === 3) {
        question = makeQuestion({
          key: `marvel-align:${character.id}`,
          prompt: character.alignment === "bad"
            ? "Which of these characters is a villain?"
            : "Which of these characters is a hero?",
          answers: [
            { text: character.displayName, correct: true },
            ...distractors.map((item) => ({ text: item.displayName, correct: false })),
          ],
          rewardId: character.id,
          explanation: `${character.displayName} is classified as a ${character.alignmentLabel.toLowerCase()}.`,
          fact: character.fullName
            ? `${character.displayName}'s real name is ${character.fullName}.`
            : `${character.displayName} appears in Marvel Comics.`,
        });
      }
    }

    if (question && validateQuestion(question)) {
      used.add(character.id);
      questions.push(question);
    }
  }

  return questions;
}

export function generateMarvelQuiz(characters, { difficulty, count }) {
  const fallback = selectFallbackQuestions(MARVEL_FALLBACK, { difficulty, count });
  if (!characters?.length) {
    if (fallback.length < count) throw new Error("Marvel fallback questions are incomplete.");
    return fallback;
  }
  const playable = characters.filter((character) => character.fullName || character.isEasy);
  const generated = playable.length >= 8 ? generateCharacterQuestions(playable, difficulty, count) : [];
  const merged = mergeQuestionSets(shuffle([...generated, ...fallback]), [], count);
  if (merged.length < count) {
    const extra = selectFallbackQuestions(MARVEL_FALLBACK, { difficulty, count: count - merged.length });
    return mergeQuestionSets([...merged, ...extra], fallback, count);
  }
  return merged;
}
