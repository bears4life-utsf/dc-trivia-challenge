import { ANIME_BANK } from "../../data/anime/bank.js";
import { buildCuratedQuiz } from "../../js/curated-quiz.js";
import { animeCharacterCatalog, loadAnimeCatalog, migrateAnimeCollection, resolveAnimeRewardId } from "./data.js";

let catalog = [];
let collection = [];

const animeModule = {
  id: "anime",
  name: "Anime",
  shortName: "Anime",
  theme: "anime",
  accent: "#A855F7",
  attribution: "Anime character artwork from AniList, with a local verified question bank.",
  setupHelp: {
    easy: "Famous series, well-known characters, and mainstream anime basics.",
    medium: "Regular-fan knowledge of popular series, studios, and characters.",
    hard: "Deeper series history, creators, and specialist anime details.",
  },
  filters: [
    { id: "all", label: "All" },
    { id: "character", label: "Characters" },
  ],
  async load() {
    migrateAnimeCollection();
    collection = animeCharacterCatalog();
    loadAnimeCatalog().then((items) => {
      catalog = items;
    }).catch(() => {});
    return collection;
  },
  async generateQuiz({ difficulty, count }) {
    return buildCuratedQuiz("anime", ANIME_BANK, { difficulty, count });
  },
  getQuestionBank() {
    return ANIME_BANK;
  },
  getCollectionItems() {
    return collection;
  },
  getItem(id) {
    const resolved = resolveAnimeRewardId(id);
    return collection.find((item) => String(item.id) === String(resolved) || String(item.id) === String(id)) || null;
  },
  revealKind: "character",
};

export default animeModule;
