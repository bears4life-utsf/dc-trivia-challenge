const CACHE_VERSION = "trivia-universe-v4";
const APP_SHELL = [
  "./",
  "./index.html",
  "./manifest.webmanifest",
  "./css/base.css",
  "./css/themes.css",
  "./css/components.css",
  "./css/mobile.css",
  "./js/app.js",
  "./js/config.js",
  "./js/utils.js",
  "./js/storage.js",
  "./js/scoring.js",
  "./js/question-engine.js",
  "./js/game-engine.js",
  "./js/statistics.js",
  "./js/router.js",
  "./js/registry.js",
  "./js/collection.js",
  "./js/difficulty.js",
  "./js/curated-quiz.js",
  "./assets/icons/logo.svg",
  "./assets/icons/icon-192.png",
  "./assets/icons/icon-512.png",
  "./assets/themes/dc-skyline.svg",
  "./assets/themes/marvel-panels.svg",
  "./assets/themes/anime-speed.svg",
  "./assets/themes/gaming-arcade.svg",
  "./assets/rewards/marvel-badge.svg",
  "./assets/rewards/anime-badge.svg",
  "./assets/rewards/gaming-trophy.svg",
  "./assets/user-artwork/mapping.json",
  "./data/dc/fallback.js",
  "./data/marvel/fallback.js",
  "./data/anime/fallback.js",
  "./data/gaming/fallback.js",
  "./data/dc/bank.js",
  "./data/marvel/bank.js",
  "./data/anime/bank.js",
  "./data/gaming/bank.js",
  "./data/anime/characters.js",
  "./data/gaming/catalog.js",
  "./modules/dc/config.js",
  "./modules/dc/data.js",
  "./modules/dc/questions.js",
  "./modules/marvel/config.js",
  "./modules/marvel/data.js",
  "./modules/marvel/questions.js",
  "./modules/anime/config.js",
  "./modules/anime/data.js",
  "./modules/anime/questions.js",
  "./modules/gaming/config.js",
  "./modules/gaming/data.js",
  "./modules/gaming/questions.js",
];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(CACHE_VERSION).then((cache) => cache.addAll(APP_SHELL)).then(() => self.skipWaiting())
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys().then((keys) => Promise.all(
      keys.filter((key) => key !== CACHE_VERSION).map((key) => caches.delete(key))
    )).then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", (event) => {
  const request = event.request;
  if (request.method !== "GET") return;

  const url = new URL(request.url);
  const isNavigation = request.mode === "navigate";
  const isApi = /akabab\.github\.io|jikan\.moe|opentdb\.com|jsdelivr\.net/.test(url.hostname);

  if (isNavigation) {
    event.respondWith(
      fetch(request)
        .then((response) => {
          const copy = response.clone();
          caches.open(CACHE_VERSION).then((cache) => cache.put("./index.html", copy));
          return response;
        })
        .catch(() => caches.match("./index.html"))
    );
    return;
  }

  if (isApi) {
    event.respondWith(
      fetch(request)
        .then((response) => {
          const copy = response.clone();
          caches.open(CACHE_VERSION).then((cache) => cache.put(request, copy));
          return response;
        })
        .catch(() => caches.match(request))
    );
    return;
  }

  event.respondWith(
    fetch(request)
      .then((response) => {
        if (response.ok) {
          const copy = response.clone();
          caches.open(CACHE_VERSION).then((cache) => cache.put(request, copy));
        }
        return response;
      })
      .catch(() => caches.match(request))
  );
});
