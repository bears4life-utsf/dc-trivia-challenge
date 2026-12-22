import { DC_BANK } from "../../data/dc/bank.js";
import { DC_FALLBACK } from "../../data/dc/fallback.js";
import { buildCuratedQuiz } from "../../js/curated-quiz.js";
import { bindCharacterImage, loadCharacters, preloadCharacterImage } from "./data.js";

let roster = [];

const FALLBACK_NAMES = {
  38: "Aquaman",
  70: "Batman",
  165: "Catwoman",
  194: "Cyborg",
  265: "The Flash",
  298: "Green Arrow",
  309: "Harley Quinn",
  370: "Joker",
  405: "Lex Luthor",
  432: "Martian Manhunter",
  491: "Nightwing",
  643: "Supergirl",
  644: "Superman",
  720: "Wonder Woman",
};

function fallbackItems() {
  const seen = new Map();
  DC_FALLBACK.forEach((entry) => {
    const id = String(entry.rewardId);
    if (seen.has(id)) return;
    seen.set(id, {
      id,
      displayName: FALLBACK_NAMES[entry.rewardId] || `DC Reward ${id}`,
      kind: "character",
      alignment: entry.rewardId === "370" || entry.rewardId === "405" ? "bad" : "good",
      alignmentLabel: entry.rewardId === "370" || entry.rewardId === "405" ? "Villain" : "Hero",
      images: { lg: "", md: "", sm: "" },
    });
  });
  return [...seen.values()];
}

const dcModule = {
  id: "dc",
  name: "DC Comics",
  shortName: "DC",
  theme: "dc",
  accent: "#1877F2",
  attribution: "Character data from the Superhero API.",
  setupHelp: {
    easy: "Famous heroes, cities, and mainstream DC facts casual fans know.",
    medium: "Regular-fan knowledge of DC heroes, villains, teams, and stories.",
    hard: "Dedicated-fan details such as first appearances, creators, and events.",
  },
  filters: [
    { id: "all", label: "All" },
    { id: "good", label: "Heroes" },
    { id: "bad", label: "Villains" },
  ],
  async load() {
    try {
      roster = await loadCharacters();
    } catch {
      roster = fallbackItems();
    }
    return roster;
  },
  async generateQuiz({ difficulty, count, questionCount }) {
    return buildCuratedQuiz("dc", DC_BANK, {
      difficulty,
      count: Number(count || questionCount),
    });
  },
  getQuestionBank() {
    return DC_BANK;
  },
  getCollectionItems() {
    return roster;
  },
  getItem(id) {
    return roster.find((item) => String(item.id) === String(id)) || null;
  },
  preload(question) {
    if (question?.character) preloadCharacterImage(question.character);
  },
  bindImage: bindCharacterImage,
  revealKind: "character",
};

export default dcModule;
