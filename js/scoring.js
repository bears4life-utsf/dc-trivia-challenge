export const BASE_POINTS = 100;
export const STREAK_BONUSES = {
  3: 50,
  5: 100,
  10: 250,
};

export function scoreAnswer({ isCorrect, streakAfterAnswer }) {
  if (!isCorrect) {
    return { points: 0, bonus: 0 };
  }
  const bonus = STREAK_BONUSES[streakAfterAnswer] || 0;
  return { points: BASE_POINTS + bonus, bonus };
}
