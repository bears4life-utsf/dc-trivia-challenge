import { getCache, setCache } from "../../js/storage.js";

const API_URL = "https://akabab.github.io/superhero-api/api/all.json";
const CACHE_MAX_AGE_MS = 1000 * 60 * 60 * 24 * 7;

const PLACEHOLDERS = new Set([
  "",
  "-",
  "--",
  "unknown",
  "null",
  "n/a",
  "na",
  "none",
  "no alter egos found.",
  "no alter egos found",
]);

// After inspecting the live API, several well-known DC characters have
// corrupted publisher values. These IDs are included so the roster matches
// the actual DC catalog rather than the broken publisher field alone.
const EXTRA_DC_IDS = new Set([
  63,  // Batgirl / Barbara Gordon
  68,  // Batgirl VI / Stephanie Brown
  265, // Flash II / Barry Allen
  266, // Flash III / Wally West
  334, // Huntress
  340, // Impulse
  454, // Misfit
  491, // Nightwing / Dick Grayson
  546, // Red Hood / Jason Todd
  549, // Red Robin / Tim Drake
  613, // Spectre
  644, // Superman / Clark Kent
]);

// These records are tagged "DC Comics" in the API but are not DC characters.
const EXCLUDED_IDS = new Set([
  78,  // Ben 10
  170, // Chameleon (Marvel)
  288, // Gog (Marvel)
  382, // Kevin 11
  611, // Space Ghost
]);

const DISPLAY_NAMES = {
  69: "Batman Beyond",
  70: "Batman",
  97: "Black Canary II",
  98: "Black Canary",
  156: "Captain Marvel",
  260: "Firestorm (Jason Rusch)",
  261: "Firestorm (Ronnie Raymond)",
  263: "Flash (Jay Garrick)",
  265: "The Flash",
  266: "The Flash (Wally West)",
};

const EASY_IDS = new Set([
  38, 60, 63, 70, 76, 98, 156, 165, 194, 204, 265, 298, 306, 309, 370, 405,
  432, 491, 514, 522, 542, 558, 576, 632, 643, 644, 678, 720,
]);

let memoryCache = null;

export function isUsableText(value) {
  if (value == null) return false;
  const text = String(value).trim();
  if (!text) return false;
  if (PLACEHOLDERS.has(text.toLowerCase())) return false;
  if (/unknown/i.test(text)) return false;
  return true;
}

function cleanText(value) {
  return isUsableText(value) ? String(value).trim() : "";
}

function cleanAliases(aliases) {
  if (!Array.isArray(aliases)) return [];
  return aliases
    .map((alias) => String(alias).replace(/\s+/g, " ").trim())
    .filter((alias) => isUsableText(alias) && alias.length > 1);
}

function parseMeasure(pair, zeroToken) {
  if (!Array.isArray(pair) || pair.length < 2) return null;
  const metric = String(pair[1] || "").trim();
  if (!metric || metric.startsWith("0") || metric.startsWith(zeroToken)) return null;
  const amount = Number.parseFloat(metric);
  if (!Number.isFinite(amount) || amount <= 0) return null;
  return {
    label: `${String(pair[0]).trim()} / ${metric}`,
    metric,
    amount,
  };
}

function alignmentLabel(alignment) {
  if (alignment === "good") return "Hero";
  if (alignment === "bad") return "Villain";
  if (alignment === "neutral") return "Neutral";
  return "Unknown";
}

function isDcCharacter(raw) {
  if (!raw || EXCLUDED_IDS.has(raw.id)) return false;
  if (raw.biography?.publisher === "DC Comics") return true;
  return EXTRA_DC_IDS.has(raw.id);
}

export function normalizeCharacter(raw, nameIndex) {
  const displayName = DISPLAY_NAMES[raw.id] || raw.name;
  const race = cleanText(raw.appearance?.race);
  const usableRace = race && !nameIndex.has(race.toLowerCase()) ? race : "";

  return {
    id: raw.id,
    name: raw.name,
    displayName,
    fullName: cleanText(raw.biography?.fullName),
    aliases: cleanAliases(raw.biography?.aliases),
    placeOfBirth: cleanText(raw.biography?.placeOfBirth),
    firstAppearance: cleanText(raw.biography?.firstAppearance),
    alignment: raw.biography?.alignment || "",
    alignmentLabel: alignmentLabel(raw.biography?.alignment),
    race: usableRace,
    gender: cleanText(raw.appearance?.gender),
    height: parseMeasure(raw.appearance?.height, "0 cm"),
    weight: parseMeasure(raw.appearance?.weight, "0 kg"),
    powerstats: {
      intelligence: Number(raw.powerstats?.intelligence) || 0,
      strength: Number(raw.powerstats?.strength) || 0,
      speed: Number(raw.powerstats?.speed) || 0,
      durability: Number(raw.powerstats?.durability) || 0,
      power: Number(raw.powerstats?.power) || 0,
      combat: Number(raw.powerstats?.combat) || 0,
    },
    groupAffiliation: cleanText(raw.connections?.groupAffiliation),
    images: {
      sm: raw.images?.sm || "",
      md: raw.images?.md || "",
      lg: raw.images?.lg || "",
    },
    isEasy: EASY_IDS.has(raw.id),
  };
}

function buildRoster(rawList) {
  const dcRaw = rawList.filter(isDcCharacter);
  const nameIndex = new Set(dcRaw.map((item) => String(item.name || "").toLowerCase()));
  return dcRaw
    .map((item) => normalizeCharacter(item, nameIndex))
    .sort((a, b) => a.displayName.localeCompare(b.displayName));
}

async function fetchAllCharacters() {
  const response = await fetch(API_URL);
  if (!response.ok) {
    throw new Error(`Superhero API returned ${response.status}.`);
  }
  const data = await response.json();
  if (!Array.isArray(data) || data.length === 0) {
    throw new Error("Superhero API returned an unexpected payload.");
  }
  return data;
}

export async function loadCharacters() {
  if (memoryCache) return memoryCache;

  const cached = getCache("dc");
  if (cached?.savedAt && Array.isArray(cached.characters)) {
    const age = Date.now() - cached.savedAt;
    if (age < CACHE_MAX_AGE_MS && cached.characters.length > 0) {
      memoryCache = cached.characters;
      return memoryCache;
    }
  }

  try {
    const raw = await fetchAllCharacters();
    const characters = buildRoster(raw);
    if (characters.length < 20) {
      throw new Error("Not enough DC characters were returned by the API.");
    }
    memoryCache = characters;
    setCache("dc", { savedAt: Date.now(), characters });
    return characters;
  } catch (error) {
    if (cached?.characters?.length) {
      memoryCache = cached.characters;
      return memoryCache;
    }
    throw error;
  }
}

export function imageSources(character) {
  return [character.images.lg, character.images.md, character.images.sm].filter(Boolean);
}

export function bindCharacterImage(img, fallbackEl, character, altText) {
  const sources = imageSources(character);
  let index = 0;

  img.alt = altText ?? character.displayName;
  img.hidden = false;
  if (fallbackEl) fallbackEl.hidden = true;

  const showFallback = () => {
    img.hidden = true;
    if (fallbackEl) fallbackEl.hidden = false;
  };

  img.onerror = () => {
    index += 1;
    if (index < sources.length) {
      img.src = sources[index];
    } else {
      showFallback();
    }
  };

  if (!sources.length) {
    showFallback();
    return;
  }

  img.src = sources[0];
}

export function preloadCharacterImage(character) {
  const src = imageSources(character)[0];
  if (!src) return;
  const image = new Image();
  image.src = src;
}

export function getEasyCharacters(characters) {
  return characters.filter((character) => character.isEasy);
}

export function affiliationText(character) {
  return character.groupAffiliation.toLowerCase();
}
