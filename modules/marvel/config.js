import { MARVEL_BANK } from "../../data/marvel/bank.js";
import { MARVEL_FALLBACK } from "../../data/marvel/fallback.js";
import { buildCuratedQuiz } from "../../js/curated-quiz.js";
import { loadMarvelCharacters } from "./data.js";

let roster = [];

const EXTRA_REWARD_NAMES = {
  "pub-af15": "Amazing Fantasy #15",
  "pub-ff1": "Fantastic Four #1",
  "pub-ditko": "Steve Ditko Archive",
  "pub-kirby": "Jack Kirby Archive",
  "pub-timely": "Timely Comics",
  "adapt-ironman": "Iron Man Premiere",
  "pub-avengers1": "Avengers #1",
  "pub-xmen1": "X-Men #1",
};

function extraRewards() {
  const extras = [];
  const seen = new Set();
  MARVEL_FALLBACK.forEach((entry) => {
    if (!String(entry.rewardId).match(/^\d+$/) && !seen.has(entry.rewardId)) {
      seen.add(entry.rewardId);
      extras.push({
        id: entry.rewardId,
        displayName: EXTRA_REWARD_NAMES[entry.rewardId] || entry.rewardId,
        kind: "badge",
        alignment: "good",
        alignmentLabel: "Archive",
        images: {
          lg: "assets/rewards/marvel-badge.svg",
          md: "assets/rewards/marvel-badge.svg",
          sm: "assets/rewards/marvel-badge.svg",
        },
        fact: entry.fact,
      });
    }
  });
  return extras;
}

const FALLBACK_CHARACTER_NAMES = {
  106: "Black Panther",
  107: "Black Widow",
  149: "Captain America",
  213: "Deadpool",
  226: "Doctor Strange",
  332: "Hulk",
  346: "Iron Man",
  620: "Spider-Man",
  655: "Thanos",
  659: "Thor",
  717: "Wolverine",
};

function fallbackCharacters() {
  const seen = new Map();
  MARVEL_FALLBACK.forEach((entry) => {
    if (!/^\d+$/.test(String(entry.rewardId)) || seen.has(String(entry.rewardId))) return;
    const villain = String(entry.rewardId) === "655";
    seen.set(String(entry.rewardId), {
      id: String(entry.rewardId),
      displayName: FALLBACK_CHARACTER_NAMES[entry.rewardId] || `Marvel Reward ${entry.rewardId}`,
      kind: "character",
      alignment: villain ? "bad" : "good",
      alignmentLabel: villain ? "Villain" : "Hero",
      images: {
        lg: "assets/rewards/marvel-badge.svg",
        md: "assets/rewards/marvel-badge.svg",
        sm: "assets/rewards/marvel-badge.svg",
      },
      fact: entry.fact,
    });
  });
  return [...seen.values()];
}

const marvelModule = {
  id: "marvel",
  name: "Marvel",
  shortName: "Marvel",
  theme: "marvel",
  accent: "#ED1D24",
  attribution: "Character data from the Superhero API. Publication trivia is original and locally verified.",
  setupHelp: {
    easy: "Famous heroes, movies, and mainstream Marvel facts casual fans know.",
    medium: "Regular-fan knowledge of Marvel teams, characters, and stories.",
    hard: "Dedicated-fan details such as first appearances, creators, and events.",
  },
  filters: [
    { id: "all", label: "All" },
    { id: "good", label: "Heroes" },
    { id: "bad", label: "Villains" },
  ],
  async load() {
    try {
      roster = [...await loadMarvelCharacters(), ...extraRewards()];
    } catch {
      roster = [...fallbackCharacters(), ...extraRewards()];
    }
    return roster;
  },
  async generateQuiz({ difficulty, count }) {
    return buildCuratedQuiz("marvel", MARVEL_BANK, { difficulty, count });
  },
  getQuestionBank() {
    return MARVEL_BANK;
  },
  getCollectionItems() {
    return roster;
  },
  getItem(id) {
    return roster.find((item) => String(item.id) === String(id)) || null;
  },
  revealKind: "character",
};

export default marvelModule;
