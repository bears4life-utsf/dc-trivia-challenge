import { ANIME_CHARACTERS, ANIME_LEGACY_REWARDS } from "../../data/anime/characters.js";
import { getCache, getCollection, setCache, unlockItem } from "../../js/storage.js";
import { fetchJson, sleep } from "../../js/utils.js";

const CACHE_MAX_AGE_MS = 1000 * 60 * 60 * 12;
let memoryCache = null;

function normalizeAnime(raw) {
  return {
    id: `anime-${raw.mal_id}`,
    malId: raw.mal_id,
    displayName: raw.title_english || raw.title,
    title: raw.title,
    year: raw.year || (raw.aired?.from ? new Date(raw.aired.from).getFullYear() : null),
    episodes: raw.episodes,
    source: raw.source,
    studios: (raw.studios || []).map((studio) => studio.name).filter(Boolean),
    genres: (raw.genres || []).map((genre) => genre.name).filter(Boolean),
    image: raw.images?.jpg?.large_image_url || raw.images?.jpg?.image_url || "",
    images: {
      lg: raw.images?.jpg?.large_image_url || "",
      md: raw.images?.jpg?.image_url || "",
      sm: raw.images?.jpg?.small_image_url || "",
    },
    kind: "anime",
    alignmentLabel: "Anime",
  };
}

export function animeCharacterCatalog() {
  return ANIME_CHARACTERS.map((item) => ({ ...item }));
}

export function migrateAnimeCollection() {
  const unlocked = getCollection("anime");
  unlocked.forEach((id) => {
    const mapped = ANIME_LEGACY_REWARDS[id];
    if (mapped) unlockItem("anime", mapped);
  });
}

export function resolveAnimeRewardId(rewardId) {
  const id = String(rewardId || "");
  if (ANIME_CHARACTERS.some((item) => item.id === id)) return id;
  if (ANIME_LEGACY_REWARDS[id]) return ANIME_LEGACY_REWARDS[id];
  return ANIME_CHARACTERS[0]?.id || id;
}

export async function loadAnimeCatalog() {
  if (memoryCache) return memoryCache;
  const cached = getCache("anime");
  if (cached?.savedAt && Array.isArray(cached.items) && Date.now() - cached.savedAt < CACHE_MAX_AGE_MS) {
    memoryCache = cached.items;
    return memoryCache;
  }

  try {
    const first = await fetchJson("https://api.jikan.moe/v4/top/anime?limit=25", { timeoutMs: 6000 });
    await sleep(400);
    const second = await fetchJson("https://api.jikan.moe/v4/top/anime?page=2&limit=25", { timeoutMs: 6000 });
    const items = [...(first.data || []), ...(second.data || [])].map(normalizeAnime);
    if (items.length < 10) throw new Error("Jikan returned too few anime titles.");
    memoryCache = items;
    setCache("anime", { savedAt: Date.now(), items });
    return items;
  } catch (error) {
    if (cached?.items?.length) {
      memoryCache = cached.items;
      return memoryCache;
    }
    return [];
  }
}

export function animeFallbackRewards() {
  return animeCharacterCatalog();
}
