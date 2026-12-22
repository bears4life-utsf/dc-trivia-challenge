import { getCache, setCache } from "../../js/storage.js";
import { fetchJson, isUsableText } from "../../js/utils.js";

const API_URL = "https://akabab.github.io/superhero-api/api/all.json";
const CACHE_MAX_AGE_MS = 1000 * 60 * 60 * 24 * 7;

const EXTRA_MARVEL_IDS = new Set([
  30,  // Ant-Man / Hank Pym
  213, // Deadpool
  313, // Hawkeye
  659, // Thor
  687, // Venom
  697, // Vision
]);

const DISPLAY_NAMES = {
  30: "Ant-Man (Hank Pym)",
  31: "Ant-Man (Scott Lang)",
  314: "Hawkeye (Kate Bishop)",
};

const EASY_IDS = new Set([
  106, 107, 149, 213, 226, 313, 332, 346, 620, 655, 659, 687, 697, 717,
]);

let memoryCache = null;

function cleanText(value) {
  return isUsableText(value) && !/unknown/i.test(String(value)) ? String(value).trim() : "";
}

function cleanAliases(aliases) {
  if (!Array.isArray(aliases)) return [];
  return aliases.map((alias) => String(alias).trim()).filter((alias) => isUsableText(alias) && alias !== "-");
}

function alignmentLabel(alignment) {
  if (alignment === "good") return "Hero";
  if (alignment === "bad") return "Villain";
  if (alignment === "neutral") return "Anti-Hero";
  return "Unknown";
}

function isMarvelCharacter(raw) {
  if (!raw) return false;
  if (raw.biography?.publisher === "Marvel Comics") return true;
  return EXTRA_MARVEL_IDS.has(raw.id);
}

export function normalizeCharacter(raw) {
  return {
    id: String(raw.id),
    name: raw.name,
    displayName: DISPLAY_NAMES[raw.id] || raw.name,
    fullName: cleanText(raw.biography?.fullName),
    aliases: cleanAliases(raw.biography?.aliases),
    placeOfBirth: cleanText(raw.biography?.placeOfBirth),
    firstAppearance: cleanText(raw.biography?.firstAppearance),
    alignment: raw.biography?.alignment || "",
    alignmentLabel: alignmentLabel(raw.biography?.alignment),
    race: cleanText(raw.appearance?.race),
    gender: cleanText(raw.appearance?.gender),
    powerstats: raw.powerstats || {},
    groupAffiliation: cleanText(raw.connections?.groupAffiliation),
    images: {
      sm: raw.images?.sm || "",
      md: raw.images?.md || "",
      lg: raw.images?.lg || "",
    },
    isEasy: EASY_IDS.has(raw.id),
    kind: "character",
  };
}

export async function loadMarvelCharacters() {
  if (memoryCache) return memoryCache;
  const cached = getCache("marvel");
  if (cached?.savedAt && Array.isArray(cached.characters) && Date.now() - cached.savedAt < CACHE_MAX_AGE_MS) {
    memoryCache = cached.characters;
    return memoryCache;
  }

  try {
    const raw = await fetchJson(API_URL);
    const characters = raw.filter(isMarvelCharacter).map(normalizeCharacter)
      .sort((a, b) => a.displayName.localeCompare(b.displayName));
    if (characters.length < 20) throw new Error("Not enough Marvel characters were returned.");
    memoryCache = characters;
    setCache("marvel", { savedAt: Date.now(), characters });
    return characters;
  } catch (error) {
    if (cached?.characters?.length) {
      memoryCache = cached.characters;
      return memoryCache;
    }
    throw error;
  }
}

export function imageSources(item) {
  return [item.images?.lg, item.images?.md, item.images?.sm, item.image].filter(Boolean);
}
