import { gamingRewards } from "./data.js";
import { generateGamingQuiz } from "./questions.js";

const rewards = gamingRewards();

const gamingModule = {
  id: "gaming",
  name: "Video Games",
  shortName: "Games",
  theme: "gaming",
  accent: "#22C55E",
  attribution: "Live questions from the Open Trivia Database, with a local verified fallback bank. IGDB can be added later through a serverless proxy.",
  setupHelp: {
    easy: "Classic titles, famous companies, and well-known consoles.",
    medium: "Release years, developers, and gaming history.",
    hard: "More specific dates, studios, and landmark releases.",
  },
  filters: [
    { id: "all", label: "All" },
    { id: "trophy", label: "Trophies" },
  ],
  async load() {
    return rewards;
  },
  async generateQuiz({ difficulty, count }) {
    return generateGamingQuiz({ difficulty, count });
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
