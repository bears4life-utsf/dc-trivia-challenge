import { GAMING_BANK } from "../../data/gaming/bank.js";
import { buildCuratedQuiz } from "../../js/curated-quiz.js";
import { gamingRewards } from "./data.js";

const rewards = gamingRewards();

const gamingModule = {
  id: "gaming",
  name: "Video Games",
  shortName: "Games",
  theme: "gaming",
  accent: "#22C55E",
  attribution: "Video game artwork from Wikimedia Commons and Wikipedia, with a local verified question bank.",
  setupHelp: {
    easy: "Famous games, companies, consoles, and characters casual players know.",
    medium: "Regular-fan knowledge of popular games, studios, and platforms.",
    hard: "Deeper gaming history, studios, and specialist release details.",
  },
  filters: [
    { id: "all", label: "All" },
    { id: "game", label: "Games" },
  ],
  async load() {
    return rewards;
  },
  async generateQuiz({ difficulty, count }) {
    return buildCuratedQuiz("gaming", GAMING_BANK, { difficulty, count });
  },
  getQuestionBank() {
    return GAMING_BANK;
  },
  getCollectionItems() {
    return rewards;
  },
  getItem(id) {
    return rewards.find((item) => String(item.id) === String(id)) || null;
  },
  revealKind: "collectible",
};

export default gamingModule;
