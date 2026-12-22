import { APP_NAME } from "./config.js";
import {
  bindItemImage,
  loadArtworkOverrides,
  renderCollectionGrid,
  renderRewardDetail,
  renderStatBars,
} from "./collection.js";
import {
  answerQuestion,
  createGame,
  currentQuestion,
  formatShareSummary,
  goToNextQuestion,
  isGameComplete,
  summarizeGame,
} from "./game-engine.js";
import { identifyMisclassified, nextApproachableQuestion } from "./difficulty.js";
import { isModuleId, loadModule, MODULE_META, MODULE_ORDER } from "./registry.js";
import { navigate, parseRoute, startRouter } from "./router.js";
import { collectionProgress, overallStats, recordGame } from "./statistics.js";
import {
  getActiveGame,
  getCollection,
  getLastCategory,
  getSettings,
  getStats,
  migrateLegacyDcData,
  getLastSummary,
  getQuestionPerformance,
  recordQuestionPerformance,
  rememberQuestionIds,
  saveActiveGame,
  saveLastSummary,
  saveQuestionReview,
  setCollectionTotal,
  setLastCategory,
  setSettings,
  unlockItem,
} from "./storage.js";
import { escapeHtml } from "./utils.js";

const screens = {
  home: document.getElementById("screen-home"),
  setup: document.getElementById("screen-setup"),
  game: document.getElementById("screen-game"),
  play: document.getElementById("screen-game"),
  end: document.getElementById("screen-end"),
  results: document.getElementById("screen-end"),
  collection: document.getElementById("screen-collection"),
  "collection-hub": document.getElementById("screen-collection"),
  stats: document.getElementById("screen-stats"),
  settings: document.getElementById("screen-settings"),
};

const els = {
  appName: document.getElementById("app-name"),
  categoryGrid: document.getElementById("category-grid"),
  resumeBanner: document.getElementById("resume-banner"),
  setupTitle: document.getElementById("setup-title"),
  setupBest: document.getElementById("setup-best"),
  setupCollection: document.getElementById("setup-collection"),
  setupStatus: document.getElementById("setup-status"),
  difficultyHelp: document.getElementById("difficulty-help"),
  startBtn: document.getElementById("start-btn"),
  hudQuestion: document.getElementById("hud-question"),
  hudScore: document.getElementById("hud-score"),
  hudStreak: document.getElementById("hud-streak"),
  progressBar: document.getElementById("progress-bar"),
  questionKicker: document.getElementById("question-kicker"),
  questionText: document.getElementById("question-text"),
  answers: document.getElementById("answers"),
  sheet: document.getElementById("answer-sheet"),
  resultStatus: document.getElementById("result-status"),
  resultPoints: document.getElementById("result-points"),
  resultExplain: document.getElementById("result-explain"),
  tradingCard: document.getElementById("trading-card"),
  revealImage: document.getElementById("reveal-image"),
  revealFallback: document.getElementById("reveal-fallback"),
  revealAlignment: document.getElementById("reveal-alignment"),
  revealName: document.getElementById("reveal-name"),
  revealRealname: document.getElementById("reveal-realname"),
  revealStats: document.getElementById("reveal-stats"),
  revealFact: document.getElementById("reveal-fact"),
  nextBtn: document.getElementById("next-btn"),
  endScore: document.getElementById("end-score"),
  endAccuracy: document.getElementById("end-accuracy"),
  endCorrect: document.getElementById("end-correct"),
  endStreak: document.getElementById("end-streak"),
  endBestFlag: document.getElementById("end-best-flag"),
  endGallery: document.getElementById("end-gallery"),
  endGalleryEmpty: document.getElementById("end-gallery-empty"),
  shareStatus: document.getElementById("share-status"),
  collectionTitle: document.getElementById("collection-title"),
  collectionCount: document.getElementById("collection-count"),
  collectionPercent: document.getElementById("collection-percent"),
  collectionSearch: document.getElementById("collection-search"),
  collectionFilters: document.getElementById("collection-filters"),
  collectionModuleRow: document.getElementById("collection-module-row"),
  collectionGrid: document.getElementById("collection-grid"),
  collectionEmpty: document.getElementById("collection-empty"),
  statsOverall: document.getElementById("stats-overall"),
  statsModules: document.getElementById("stats-modules"),
  settingsAttribution: document.getElementById("settings-attribution"),
  profileModal: document.getElementById("profile-modal"),
  exitDialog: document.getElementById("exit-dialog"),
};

const profileEls = {
  image: document.getElementById("profile-image"),
  fallback: document.getElementById("profile-fallback"),
  alignment: document.getElementById("profile-alignment"),
  name: document.getElementById("profile-name"),
  realname: document.getElementById("profile-realname"),
  bio: document.getElementById("profile-bio"),
  stats: document.getElementById("profile-stats"),
};

let currentModule = null;
let currentModuleId = null;
let game = null;
let lastSummary = null;
let collectionFilter = "all";
let artworkOverrides = {};
let routeLock = false;

function showScreen(name) {
  Object.values(screens).forEach((screen) => {
    screen.hidden = true;
    screen.classList.remove("is-active");
  });
  const screen = screens[name];
  if (screen) {
    screen.hidden = false;
    screen.classList.add("is-active");
  }
  const playing = name === "game" || name === "play";
  document.body.classList.toggle("is-playing", playing);
  if (!playing) els.sheet.hidden = true;
  window.scrollTo(0, 0);
}

function setTheme(theme) {
  document.body.dataset.theme = theme || "home";
}

function setNav(name) {
  document.querySelectorAll(".nav-item").forEach((button) => {
    button.classList.toggle("is-active", button.dataset.nav === name);
  });
}

function selectedSettings() {
  return {
    difficulty: document.querySelector('input[name="difficulty"]:checked')?.value || "medium",
    questionCount: Number(document.querySelector('input[name="questionCount"]:checked')?.value || 10),
  };
}

function applySettings(settings) {
  document.querySelector(`input[name="difficulty"][value="${settings.difficulty}"]`).checked = true;
  document.querySelector(`input[name="questionCount"][value="${settings.questionCount}"]`).checked = true;
}

function persistGame() {
  saveActiveGame(game);
}

function renderHome() {
  setTheme("home");
  setNav("home");
  showScreen("home");
  const saved = getActiveGame();
  if (saved?.moduleId && MODULE_META[saved.moduleId]) {
    els.resumeBanner.hidden = false;
    els.resumeBanner.textContent = `Resume ${MODULE_META[saved.moduleId].name} game`;
    els.resumeBanner.dataset.module = saved.moduleId;
  } else {
    els.resumeBanner.hidden = true;
  }
  els.categoryGrid.innerHTML = MODULE_ORDER.map((id) => {
    const meta = MODULE_META[id];
    const stats = getStats(id);
    const progress = collectionProgress(id);
    const art = {
      dc: "assets/themes/dc-skyline.svg",
      marvel: "assets/themes/marvel-panels.svg",
      anime: "assets/themes/anime-speed.svg",
      gaming: "assets/themes/gaming-arcade.svg",
    }[id];
    return `
      <button class="category-card" type="button" data-module="${id}">
        <img class="card-art" src="${art}" alt="">
        <strong>${escapeHtml(meta.name)}</strong>
        <span class="category-meta">Best ${stats.highestScore} · ${progress.percent}%</span>
        <div class="meter"><span style="width:${progress.percent}%"></span></div>
      </button>
    `;
  }).join("");
}

async function ensureModule(moduleId) {
  if (currentModule && currentModuleId === moduleId) return currentModule;
  currentModule = await loadModule(moduleId);
  currentModuleId = moduleId;
  await currentModule.load();
  setCollectionTotal(moduleId, currentModule.getCollectionItems().length);
  setLastCategory(moduleId);
  return currentModule;
}

async function renderSetup(moduleId) {
  setTheme(MODULE_META[moduleId].theme);
  setNav("home");
  showScreen("setup");
  els.setupTitle.textContent = MODULE_META[moduleId].name;
  els.setupBest.textContent = String(getStats(moduleId).highestScore);
  els.setupCollection.textContent = `${collectionProgress(moduleId).percent}%`;
  applySettings(getSettings(moduleId));
  els.setupStatus.hidden = false;
  els.setupStatus.textContent = "Loading category data…";
  els.startBtn.disabled = true;
  try {
    const module = await ensureModule(moduleId);
    els.difficultyHelp.textContent = module.setupHelp[selectedSettings().difficulty];
    els.setupCollection.textContent = `${collectionProgress(moduleId).percent}%`;
    els.setupStatus.hidden = true;
    els.startBtn.disabled = false;
  } catch (error) {
    els.setupStatus.textContent = error.message || "This category could not be loaded.";
  }
}

function renderQuestion() {
  const question = currentQuestion(game);
  const number = game.index + 1;
  const total = game.questions.length;
  els.hudQuestion.textContent = `${number} / ${total}`;
  els.hudScore.textContent = String(game.score);
  els.hudStreak.textContent = String(game.streak);
  els.progressBar.style.width = `${((number - 1) / total) * 100}%`;
  els.questionKicker.textContent = `${game.difficulty} round`;
  els.questionText.textContent = question.prompt;
  els.answers.innerHTML = "";
  question.answers.forEach((answer, index) => {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "answer-btn";
    button.innerHTML = `<span class="answer-key">${String.fromCharCode(65 + index)}</span><span>${escapeHtml(answer.text)}</span>`;
    button.addEventListener("click", () => handleAnswer(index));
    els.answers.appendChild(button);
  });
  currentModule?.preload?.(question);
  game.questionStartedAt = Date.now();
  persistGame();
}

function restoreAnsweredState() {
  if (!game?.answered || !game.lastResult) return;
  const result = game.lastResult;
  [...els.answers.querySelectorAll(".answer-btn")].forEach((button, index) => {
    button.disabled = true;
    if (index === result.correctIndex) button.classList.add("is-correct");
    if (!result.isCorrect && index === result.selectedIndex) button.classList.add("is-wrong");
  });
  showFeedback(result);
}

function showFeedback(result) {
  const question = currentQuestion(game);
  els.sheet.hidden = false;
  els.resultStatus.textContent = result.isCorrect ? "CORRECT!" : "INCORRECT";
  els.resultStatus.className = `result-status ${result.isCorrect ? "is-correct" : "is-wrong"}`;
  els.resultPoints.textContent = result.bonus ? `+${result.points} (${result.bonus} bonus)` : `+${result.points}`;
  els.resultExplain.textContent = result.isCorrect
    ? (question.fact || "Collectible unlocked.")
    : result.explanation;
  els.nextBtn.textContent = isGameComplete(game) ? "See Results" : "Next Question";

  if (result.isCorrect) {
    const item = currentModule.getItem(result.rewardId) || question.character || {
      id: result.rewardId,
      displayName: "Collectible Reward",
      alignmentLabel: "Unlocked",
      images: {},
    };
    els.tradingCard.hidden = false;
    els.revealAlignment.textContent = item.alignmentLabel || "Unlocked";
    els.revealName.textContent = item.displayName;
    els.revealRealname.textContent = item.fullName ? `Real name: ${item.fullName}` : (item.fact || "");
    els.revealFact.textContent = question.fact || item.fact || "";
    bindItemImage(els.revealImage, els.revealFallback, currentModuleId, item, artworkOverrides, `${item.displayName} reward`);
    renderStatBars(els.revealStats, item);
  } else {
    els.tradingCard.hidden = true;
  }
  els.nextBtn.focus();
}

function handleAnswer(index) {
  if (!game || game.answered) return;
  const result = answerQuestion(game, index);
  const question = currentQuestion(game);
  recordQuestionPerformance(currentModuleId, question.key, {
    correct: result.isCorrect,
    responseMs: Date.now() - (game.questionStartedAt || Date.now()),
  });
  if (result.isCorrect && result.rewardId) {
    const unlocked = unlockItem(currentModuleId, result.rewardId);
    if (unlocked.isNew) game.newlyUnlocked.push(result.rewardId);
  }
  [...els.answers.querySelectorAll(".answer-btn")].forEach((button, buttonIndex) => {
    button.disabled = true;
    if (buttonIndex === result.correctIndex) button.classList.add("is-correct");
    if (!result.isCorrect && buttonIndex === result.selectedIndex) button.classList.add("is-wrong");
  });
  els.hudScore.textContent = String(game.score);
  els.hudStreak.textContent = String(game.streak);
  els.progressBar.style.width = `${((game.index + 1) / game.questions.length) * 100}%`;
  persistGame();
  showFeedback(result);
}

function renderResults(summary) {
  lastSummary = summary;
  const moduleId = summary.moduleId;
  els.endScore.textContent = String(summary.score);
  els.endAccuracy.textContent = `${summary.accuracy}%`;
  els.endCorrect.textContent = `${summary.correctCount} / ${summary.total}`;
  els.endStreak.textContent = String(summary.longestStreak);
  els.endBestFlag.hidden = !summary.isPersonalBest;
  els.shareStatus.hidden = true;
  const unlockedItems = (summary.unlockedThisGame || [])
    .map((id) => currentModule?.getItem(id))
    .filter(Boolean);
  els.endGallery.innerHTML = "";
  els.endGalleryEmpty.hidden = unlockedItems.length > 0;
  unlockedItems.forEach((item) => {
    const card = document.createElement("figure");
    card.className = "gallery-card";
    const img = document.createElement("img");
    const fallback = document.createElement("div");
    fallback.className = "image-fallback";
    fallback.hidden = true;
    fallback.textContent = "Artwork unavailable";
    const caption = document.createElement("span");
    caption.textContent = item.displayName;
    card.append(img, fallback, caption);
    bindItemImage(img, fallback, moduleId, item, artworkOverrides, `${item.displayName} artwork`);
    els.endGallery.appendChild(card);
  });
  showScreen("end");
  setNav("home");
}

function finishGame() {
  lastSummary = summarizeGame(game);
  const previousBest = getStats(currentModuleId).highestScore;
  recordGame(currentModuleId, lastSummary, lastSummary.total);
  lastSummary.isPersonalBest = lastSummary.score > previousBest;
  saveLastSummary(lastSummary);
  game = null;
  saveActiveGame(null);
  renderResults(lastSummary);
}

async function startGame() {
  if (!currentModule) return;
  const settings = selectedSettings();
  setSettings(currentModuleId, settings);
  els.startBtn.disabled = true;
  els.setupStatus.hidden = false;
  els.setupStatus.textContent = "Building your round…";
  try {
    const quiz = await currentModule.generateQuiz({
      difficulty: settings.difficulty,
      count: settings.questionCount,
    });
    const questions = Array.isArray(quiz) ? quiz : quiz?.questions;
    const reserve = Array.isArray(quiz?.reserve) ? quiz.reserve : [];
    if (!Array.isArray(questions) || questions.length < settings.questionCount) {
      throw new Error("The quiz could not be generated.");
    }
    game = createGame({
      moduleId: currentModuleId,
      questions,
      reserve,
      difficulty: settings.difficulty,
      questionCount: settings.questionCount,
    });
    rememberQuestionIds(currentModuleId, questions.map((question) => question.key));
    if (currentModule.getQuestionBank) {
      saveQuestionReview(
        currentModuleId,
        identifyMisclassified(getQuestionPerformance(currentModuleId), currentModule.getQuestionBank())
      );
    }
    persistGame();
    navigate({ name: "play", moduleId: currentModuleId });
  } catch (error) {
    els.setupStatus.textContent = error.message || "The quiz could not be generated.";
  } finally {
    els.startBtn.disabled = false;
  }
}

async function renderGame(moduleId) {
  await ensureModule(moduleId);
  setTheme(MODULE_META[moduleId].theme);
  showScreen("game");
  if (!game || game.moduleId !== moduleId) {
    const saved = getActiveGame();
    if (saved?.moduleId === moduleId) game = saved;
  }
  if (!game) {
    history.replaceState({ name: "setup", moduleId }, "", `#/${moduleId}`);
    await renderSetup(moduleId);
    return;
  }
  renderQuestion();
  restoreAnsweredState();
}

async function renderCollection(moduleId) {
  const id = moduleId || getLastCategory();
  await ensureModule(id);
  setTheme(MODULE_META[id].theme);
  setNav("collection");
  showScreen("collection");
  els.collectionTitle.textContent = `${MODULE_META[id].name} Collection`;
  els.collectionModuleRow.innerHTML = MODULE_ORDER.map((entry) => (
    `<button class="filter-btn${entry === id ? " is-active" : ""}" type="button" data-collection-module="${entry}">${MODULE_META[entry].shortName}</button>`
  )).join("");
  const filters = currentModule.filters || [{ id: "all", label: "All" }];
  if (!filters.some((item) => item.id === collectionFilter)) collectionFilter = "all";
  els.collectionFilters.innerHTML = filters.map((item) => (
    `<button class="filter-btn${item.id === collectionFilter ? " is-active" : ""}" type="button" data-filter="${item.id}">${item.label}</button>`
  )).join("");
  renderCollectionGrid({
    moduleId: id,
    items: currentModule.getCollectionItems(),
    grid: els.collectionGrid,
    countEl: els.collectionCount,
    percentEl: els.collectionPercent,
    emptyEl: els.collectionEmpty,
    search: els.collectionSearch.value,
    filter: collectionFilter,
    overrides: artworkOverrides,
    onOpen: (item) => {
      els.profileModal.hidden = false;
      renderRewardDetail(item, profileEls, id, artworkOverrides);
    },
  });
}

function renderStats() {
  setTheme("stats");
  setNav("stats");
  showScreen("stats");
  const report = overallStats(MODULE_ORDER);
  els.statsOverall.innerHTML = `
    <div class="highscore-row">
      <div class="hud-stat"><span>Games</span><strong>${report.combined.gamesPlayed}</strong></div>
      <div class="hud-stat"><span>Accuracy</span><strong>${report.combined.accuracy}%</strong></div>
    </div>
    <div class="highscore-row" style="margin-top:8px">
      <div class="hud-stat"><span>Best score</span><strong>${report.combined.highestScore}</strong></div>
      <div class="hud-stat"><span>Collection</span><strong>${report.combined.collectionPercent}%</strong></div>
    </div>
  `;
  els.statsModules.innerHTML = report.byModule.map(({ moduleId, stats, collection, accuracy }) => `
    <article class="stat-card" style="margin-top:12px">
      <h2>${MODULE_META[moduleId].name}</h2>
      <p class="muted">Games ${stats.gamesPlayed} · Answered ${stats.questionsAnswered} · Correct ${stats.correctAnswers}</p>
      <p class="muted">Accuracy ${accuracy}% · Best ${stats.highestScore} · Streak ${stats.longestStreak}</p>
      <p class="muted">Points ${stats.totalPoints} · Collection ${collection.unlocked}/${collection.total || "—"}</p>
      <p class="muted">Last played ${stats.lastPlayed ? new Date(stats.lastPlayed).toLocaleString() : "Never"}</p>
    </article>
  `).join("");
}

function renderSettings() {
  setTheme("settings");
  setNav("settings");
  showScreen("settings");
  els.settingsAttribution.textContent = "Sources: Superhero API, Jikan API, and Open Trivia Database. Marvel publication questions and fallback banks are original verified trivia.";
}

async function handleRoute(route) {
  if (routeLock) return;
  routeLock = true;
  try {
    if (route.moduleId && !isModuleId(route.moduleId) && route.name !== "collection-hub") {
      history.replaceState({ name: "home" }, "", "#/");
      renderHome();
      return;
    }
    if (route.name === "home") renderHome();
    else if (route.name === "setup") await renderSetup(route.moduleId);
    else if (route.name === "play" || route.name === "game") await renderGame(route.moduleId);
    else if (route.name === "results") {
      const summary = lastSummary || getLastSummary();
      if (!summary || summary.moduleId !== route.moduleId) {
        history.replaceState({ name: "setup", moduleId: route.moduleId }, "", `#/${route.moduleId}`);
        await renderSetup(route.moduleId);
        return;
      }
      await ensureModule(route.moduleId);
      setTheme(MODULE_META[route.moduleId]?.theme || "home");
      renderResults(summary);
    } else if (route.name === "collection" || route.name === "collection-hub") {
      await renderCollection(route.moduleId);
    } else if (route.name === "stats") renderStats();
    else if (route.name === "settings") renderSettings();
    else renderHome();
  } finally {
    routeLock = false;
  }
}

async function shareResults() {
  if (!lastSummary) return;
  const moduleName = MODULE_META[lastSummary.moduleId].name;
  const url = `${location.origin}${location.pathname}#/${lastSummary.moduleId}`;
  const text = formatShareSummary(lastSummary, { appName: APP_NAME, moduleName, url });
  try {
    if (navigator.share) {
      await navigator.share({ title: APP_NAME, text, url });
    } else {
      await navigator.clipboard.writeText(text);
      els.shareStatus.hidden = false;
      els.shareStatus.textContent = "Results copied to the clipboard.";
    }
  } catch {
    try {
      await navigator.clipboard.writeText(text);
      els.shareStatus.hidden = false;
      els.shareStatus.textContent = "Results copied to the clipboard.";
    } catch {
      els.shareStatus.hidden = false;
      els.shareStatus.textContent = text;
    }
  }
}

function registerPwa() {
  if (!("serviceWorker" in navigator)) return;
  window.addEventListener("load", () => {
    navigator.serviceWorker.register("./sw.js").catch(() => {});
  });
}

els.appName.textContent = APP_NAME;
document.title = APP_NAME;

document.getElementById("brand-btn").addEventListener("click", () => navigate({ name: "home" }));
els.resumeBanner.addEventListener("click", () => {
  const moduleId = els.resumeBanner.dataset.module;
  if (moduleId) navigate({ name: "play", moduleId });
});
document.getElementById("setup-back-btn").addEventListener("click", () => navigate({ name: "home" }));
document.getElementById("change-category-btn").addEventListener("click", () => navigate({ name: "home" }));
document.getElementById("play-again-btn").addEventListener("click", () => navigate({ name: "setup", moduleId: lastSummary?.moduleId || currentModuleId }));
document.getElementById("share-btn").addEventListener("click", shareResults);
els.startBtn.addEventListener("click", startGame);
els.nextBtn.addEventListener("click", () => {
  if (!game) return;
  if (isGameComplete(game)) {
    const moduleId = game.moduleId;
    finishGame();
    navigate({ name: "results", moduleId });
    return;
  }
  if (goToNextQuestion(game)) {
    if (game.difficulty === "easy" && game.consecutiveMisses >= 2) {
      const replacement = nextApproachableQuestion(game);
      if (replacement) game.questions[game.index] = replacement;
      game.consecutiveMisses = 0;
    }
    persistGame();
    els.sheet.hidden = true;
    renderQuestion();
  }
});
document.getElementById("exit-btn").addEventListener("click", () => {
  els.exitDialog.hidden = false;
});
document.getElementById("resume-btn").addEventListener("click", () => {
  els.exitDialog.hidden = true;
});
document.getElementById("confirm-exit-btn").addEventListener("click", () => {
  els.exitDialog.hidden = true;
  if (game) persistGame();
  game = null;
  navigate({ name: "home" });
});
document.getElementById("profile-close").addEventListener("click", () => {
  els.profileModal.hidden = true;
});
els.profileModal.querySelector("[data-close-modal]").addEventListener("click", () => {
  els.profileModal.hidden = true;
});
els.collectionSearch.addEventListener("input", () => {
  if (currentModuleId) renderCollection(currentModuleId);
});

els.categoryGrid.addEventListener("click", (event) => {
  const card = event.target.closest("[data-module]");
  if (card) navigate({ name: "setup", moduleId: card.dataset.module });
});

els.collectionModuleRow.addEventListener("click", (event) => {
  const button = event.target.closest("[data-collection-module]");
  if (button) navigate({ name: "collection", moduleId: button.dataset.collectionModule });
});

els.collectionFilters.addEventListener("click", (event) => {
  const button = event.target.closest("[data-filter]");
  if (!button) return;
  collectionFilter = button.dataset.filter;
  renderCollection(currentModuleId);
});

document.querySelectorAll(".nav-item").forEach((button) => {
  button.addEventListener("click", () => {
    const dest = button.dataset.nav;
    if (dest === "home") navigate({ name: "home" });
    if (dest === "collection") navigate({ name: "collection", moduleId: getLastCategory() });
    if (dest === "stats") navigate({ name: "stats" });
    if (dest === "settings") navigate({ name: "settings" });
  });
});

document.querySelectorAll('input[name="difficulty"], input[name="questionCount"]').forEach((input) => {
  input.addEventListener("change", () => {
    if (!currentModuleId) return;
    const settings = selectedSettings();
    setSettings(currentModuleId, settings);
    if (currentModule) els.difficultyHelp.textContent = currentModule.setupHelp[settings.difficulty];
  });
});

document.addEventListener("keydown", (event) => {
  if (!els.profileModal.hidden && event.key === "Escape") {
    els.profileModal.hidden = true;
    return;
  }
  if (screens.game.hidden || !game) return;
  if (!game.answered && ["1", "2", "3", "4"].includes(event.key)) {
    handleAnswer(Number(event.key) - 1);
  }
  if (game.answered && event.key === "Enter") {
    event.preventDefault();
    els.nextBtn.click();
  }
});

window.addEventListener("beforeunload", () => {
  if (game) persistGame();
});

async function boot() {
  migrateLegacyDcData();
  artworkOverrides = await loadArtworkOverrides();
  const saved = getActiveGame();
  startRouter(handleRoute);
  if (saved?.moduleId && parseRoute().name === "home") {
    // Keep the saved game available; the player can resume from the category.
  }
  registerPwa();
}

boot();
