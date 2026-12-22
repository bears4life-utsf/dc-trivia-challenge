import { DC_FALLBACK } from "../../data/dc/fallback.js";
import { selectFallbackQuestions } from "../../js/question-engine.js";
import { bindCharacterImage, loadCharacters, preloadCharacterImage } from "./data.js";
import { generateQuiz } from "./questions.js";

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
    easy: "Well-known characters, secret identities, and recognizable facts.",
    medium: "A broader roster with birthplaces, aliases, affiliations, and origins.",
    hard: "Lesser-known characters, first appearances, and database ratings.",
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
    const total = Number(count || questionCount);
    if (roster.length >= 20 && roster[0]?.powerstats) {
      const questions = generateQuiz(roster, { difficulty, count: total });
      return questions.map((question) => ({
        ...question,
        rewardId: String(question.characterId),
      }));
    }
    const fallback = selectFallbackQuestions(DC_FALLBACK, { difficulty, count: total });
    if (fallback.length < total) throw new Error("DC questions are unavailable.");
    return fallback;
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
