const loaders = {
  dc: () => import("../modules/dc/config.js"),
  marvel: () => import("../modules/marvel/config.js"),
  anime: () => import("../modules/anime/config.js"),
  gaming: () => import("../modules/gaming/config.js"),
};

const cache = new Map();

export const MODULE_ORDER = ["dc", "marvel", "anime", "gaming"];

export const MODULE_META = {
  dc: { id: "dc", name: "DC Comics", shortName: "DC", theme: "dc", accent: "#1877F2", blurb: "Gotham nights and heroic reveals" },
  marvel: { id: "marvel", name: "Marvel", shortName: "Marvel", theme: "marvel", accent: "#ED1D24", blurb: "Heroes, comics, and cinematic history" },
  anime: { id: "anime", name: "Anime", shortName: "Anime", theme: "anime", accent: "#A855F7", blurb: "Studios, seasons, and classic titles" },
  gaming: { id: "gaming", name: "Video Games", shortName: "Games", theme: "gaming", accent: "#22C55E", blurb: "Arcades, consoles, and legendary releases" },
};

export async function loadModule(moduleId) {
  if (cache.has(moduleId)) return cache.get(moduleId);
  const loader = loaders[moduleId];
  if (!loader) throw new Error("Unknown category.");
  const imported = await loader();
  const module = imported.default;
  cache.set(moduleId, module);
  return module;
}

export function isModuleId(value) {
  return MODULE_ORDER.includes(value);
}
