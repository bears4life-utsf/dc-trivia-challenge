import { animeFallbackRewards, loadAnimeCatalog } from "./data.js";
import { generateAnimeQuiz } from "./questions.js";

let catalog = [];
let collection = [];

const animeModule = {
  id: "anime",
  name: "Anime",
  shortName: "Anime",
  theme: "anime",
  accent: "#A855F7",
  attribution: "Anime metadata from the Jikan API, with a local verified fallback bank.",
  setupHelp: {
    easy: "Popular titles, studios, and well-known release years.",
    medium: "Studios, sources, genres, and production history.",
    hard: "Episode counts, directors, and more specific production facts.",
  },
  filters: [
    { id: "all", label: "All" },
    { id: "anime", label: "Titles" },
    { id: "badge", label: "Badges" },
  ],
  async load() {
    catalog = await loadAnimeCatalog();
    collection = [...catalog, ...animeFallbackRewards()];
    return collection;
  },
  async generateQuiz({ difficulty, count }) {
    return generateAnimeQuiz(catalog, { difficulty, count });
  },
  getCollectionItems() {
    return collection;
  },
  getItem(id) {
    return collection.find((item) => String(item.id) === String(id)) || null;
  },
  revealKind: "collectible",
};

export default animeModule;
