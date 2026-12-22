const BASE_POINTS = 100;
const STREAK_BONUSES = {
  3: 50,
  5: 100,
  10: 250,
};

export function createGame({ questions, difficulty, questionCount }) {
  return {
    questions,
    difficulty,
    questionCount,
    index: 0,
    score: 0,
    correctCount: 0,
    streak: 0,
    longestStreak: 0,
    unlockedThisGame: [],
    answered: false,
    selectedIndex: null,
    lastResult: null,
  };
}

export function currentQuestion(game) {
  return game.questions[game.index] || null;
}

export function answerQuestion(game, selectedIndex) {
  if (game.answered) return game.lastResult;

  const question = currentQuestion(game);
  const isCorrect = selectedIndex === question.correctIndex;
  let bonus = 0;

  game.answered = true;
  game.selectedIndex = selectedIndex;

  if (isCorrect) {
    game.correctCount += 1;
    game.streak += 1;
    game.longestStreak = Math.max(game.longestStreak, game.streak);
    bonus = STREAK_BONUSES[game.streak] || 0;
    game.score += BASE_POINTS + bonus;
    if (!game.unlockedThisGame.includes(question.characterId)) {
      game.unlockedThisGame.push(question.characterId);
    }
  } else {
    game.streak = 0;
  }

  game.lastResult = {
    isCorrect,
    selectedIndex,
    correctIndex: question.correctIndex,
    points: isCorrect ? BASE_POINTS + bonus : 0,
    bonus,
    streak: game.streak,
    explanation: question.explanation,
    characterId: question.characterId,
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
  return true;
}

export function isGameComplete(game) {
  return game.answered && game.index >= game.questions.length - 1;
}

export function summarizeGame(game) {
  const total = game.questions.length;
  const accuracy = total === 0 ? 0 : Math.round((game.correctCount / total) * 100);
  return {
    score: game.score,
    correctCount: game.correctCount,
    total,
    accuracy,
    longestStreak: game.longestStreak,
    difficulty: game.difficulty,
    unlockedThisGame: [...game.unlockedThisGame],
  };
}

export function formatShareSummary(summary, highScore) {
  const difficulty = summary.difficulty[0].toUpperCase() + summary.difficulty.slice(1);
  return [
    "DC Trivia Challenge",
    `Difficulty: ${difficulty}`,
    `Score: ${summary.score}`,
    `Correct: ${summary.correctCount}/${summary.total}`,
    `Accuracy: ${summary.accuracy}%`,
    `Longest streak: ${summary.longestStreak}`,
    `Personal best: ${highScore}`,
  ].join("\n");
}
