import {
  bindCharacterImage,
  loadCharacters,
  preloadCharacterImage,
} from "./api.js";
import {
  closeProfile,
  openProfile,
  renderCollection,
  renderStatBars,
  renderUnlockGallery,
} from "./collection.js";
import {
  answerQuestion,
  createGame,
  currentQuestion,
  formatShareSummary,
  goToNextQuestion,
  isGameComplete,
  summarizeGame,
} from "./game.js";
import { generateQuiz } from "./questions.js";
import {
  getHighScore,
  getSettings,
  setHighScore,
  setSettings,
  unlockCharacter,
} from "./storage.js";

const DIFFICULTY_HELP = {
  easy: "Well-known characters, secret identities, and recognizable facts.",
  medium: "A broader roster with birthplaces, aliases, affiliations, and origins.",
  hard: "Lesser-known characters, first appearances, detailed biography, and database ratings.",
};

const screens = {
  loading: document.getElementById("screen-loading"),
  error: document.getElementById("screen-error"),
  home: document.getElementById("screen-home"),
  game: document.getElementById("screen-game"),
  end: document.getElementById("screen-end"),
  collection: document.getElementById("screen-collection"),
};

const els = {
  errorMessage: document.getElementById("error-message"),
  retryBtn: document.getElementById("retry-btn"),
  startBtn: document.getElementById("start-btn"),
  homeBtn: document.getElementById("home-btn"),
  navCollection: document.getElementById("nav-collection"),
  homeCollectionBtn: document.getElementById("home-collection-btn"),
  homeHighscore: document.querySelector("#home-highscore strong"),
  difficultyHelp: document.getElementById("difficulty-help"),
  hudQuestion: document.getElementById("hud-question"),
  hudScore: document.getElementById("hud-score"),
  hudStreak: document.getElementById("hud-streak"),
  progressBar: document.getElementById("progress-bar"),
  progressLabel: document.getElementById("progress-label"),
  questionKicker: document.getElementById("question-kicker"),
  questionText: document.getElementById("question-text"),
  answers: document.getElementById("answers"),
  resultPanel: document.getElementById("result-panel"),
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
  endCorrect: document.getElementById("end-correct"),
  endAccuracy: document.getElementById("end-accuracy"),
  endStreak: document.getElementById("end-streak"),
  endBest: document.getElementById("end-best"),
  endGallery: document.getElementById("end-gallery"),
  endGalleryEmpty: document.getElementById("end-gallery-empty"),
  playAgainBtn: document.getElementById("play-again-btn"),
  shareBtn: document.getElementById("share-btn"),
  endHomeBtn: document.getElementById("end-home-btn"),
  shareStatus: document.getElementById("share-status"),
  collectionGrid: document.getElementById("collection-grid"),
  collectionCount: document.getElementById("collection-count"),
  collectionPercent: document.getElementById("collection-percent"),
  collectionEmpty: document.getElementById("collection-empty"),
  collectionSearch: document.getElementById("collection-search"),
  profileModal: document.getElementById("profile-modal"),
  profileClose: document.getElementById("profile-close"),
  profileImage: document.getElementById("profile-image"),
  profileFallback: document.getElementById("profile-fallback"),
  profileAlignment: document.getElementById("profile-alignment"),
  profileName: document.getElementById("profile-name"),
  profileRealname: document.getElementById("profile-realname"),
  profileBio: document.getElementById("profile-bio"),
  profileStats: document.getElementById("profile-stats"),
};

const profileEls = {
  modal: els.profileModal,
  close: els.profileClose,
  image: els.profileImage,
  fallback: els.profileFallback,
  alignment: els.profileAlignment,
  name: els.profileName,
  realname: els.profileRealname,
  bio: els.profileBio,
  stats: els.profileStats,
};

let characters = [];
let game = null;
let collectionFilter = "all";
let lastSummary = null;

function showScreen(name) {
  Object.entries(screens).forEach(([key, screen]) => {
    const active = key === name;
    screen.hidden = !active;
    screen.classList.toggle("is-active", active);
  });
  window.scrollTo({ top: 0, behavior: "smooth" });
}

function selectedSettings() {
  const difficulty = document.querySelector('input[name="difficulty"]:checked')?.value || "easy";
  const questionCount = Number(document.querySelector('input[name="questionCount"]:checked')?.value || 5);
  return { difficulty, questionCount };
}

function applySettings(settings) {
  const difficultyInput = document.querySelector(`input[name="difficulty"][value="${settings.difficulty}"]`);
  const countInput = document.querySelector(`input[name="questionCount"][value="${settings.questionCount}"]`);
  if (difficultyInput) difficultyInput.checked = true;
  if (countInput) countInput.checked = true;
  els.difficultyHelp.textContent = DIFFICULTY_HELP[settings.difficulty];
}

function refreshHome() {
  els.homeHighscore.textContent = String(getHighScore());
}

function renderQuestion() {
  const question = currentQuestion(game);
  const number = game.index + 1;
  const total = game.questions.length;
  els.hudQuestion.textContent = `${number} / ${total}`;
  els.hudScore.textContent = String(game.score);
  els.hudStreak.textContent = String(game.streak);
  els.progressBar.style.width = `${((number - 1) / total) * 100}%`;
  els.progressLabel.textContent = `Question ${number} of ${total}`;
  els.questionKicker.textContent = `${game.difficulty} round`;
  els.questionText.textContent = question.prompt;
  els.resultPanel.hidden = true;
  els.tradingCard.hidden = true;
  els.answers.innerHTML = "";

  question.answers.forEach((answer, index) => {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "answer-btn";
    button.dataset.index = String(index);
    button.innerHTML = `<span class="answer-key">${String.fromCharCode(65 + index)}</span><span>${escapeHtml(answer.text)}</span>`;
    button.addEventListener("click", () => handleAnswer(index));
    els.answers.appendChild(button);
  });

  preloadCharacterImage(question.character);
  const next = game.questions[game.index + 1];
  if (next) preloadCharacterImage(next.character);
}

function escapeHtml(value) {
  return String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

function handleAnswer(index) {
  if (!game || game.answered) return;
  const result = answerQuestion(game, index);
  const buttons = [...els.answers.querySelectorAll(".answer-btn")];
  buttons.forEach((button, buttonIndex) => {
    button.disabled = true;
    if (buttonIndex === result.correctIndex) button.classList.add("is-correct");
    if (!result.isCorrect && buttonIndex === result.selectedIndex) button.classList.add("is-wrong");
  });

  els.hudScore.textContent = String(game.score);
  els.hudStreak.textContent = String(game.streak);
  els.progressBar.style.width = `${((game.index + 1) / game.questions.length) * 100}%`;
  els.resultPanel.hidden = false;
  els.resultStatus.textContent = result.isCorrect ? "CORRECT!" : "INCORRECT";
  els.resultStatus.className = `result-status ${result.isCorrect ? "is-correct" : "is-wrong"}`;
  els.resultPoints.textContent = result.bonus
    ? `+${result.points} (${result.bonus} streak bonus)`
    : `+${result.points}`;
  els.resultExplain.textContent = result.isCorrect
    ? `You unlocked ${currentQuestion(game).character.displayName}.`
    : result.explanation;

  if (result.isCorrect) {
    const character = currentQuestion(game).character;
    unlockCharacter(character.id);
    els.tradingCard.hidden = false;
    els.revealAlignment.textContent = character.alignmentLabel;
    els.revealName.textContent = character.displayName;
    els.revealRealname.textContent = character.fullName
      ? `Real name: ${character.fullName}`
      : "Real name not listed in the database";
    els.revealFact.textContent = currentQuestion(game).fact;
    bindCharacterImage(els.revealImage, els.revealFallback, character, `${character.displayName} trading card`);
    renderStatBars(els.revealStats, character, true);
  } else {
    els.tradingCard.hidden = true;
  }

  els.nextBtn.textContent = isGameComplete(game) ? "See Results" : "Next Question";
  els.nextBtn.focus();
}

function finishGame() {
  lastSummary = summarizeGame(game);
  const best = setHighScore(lastSummary.score);
  els.endScore.textContent = String(lastSummary.score);
  els.endCorrect.textContent = `${lastSummary.correctCount} / ${lastSummary.total}`;
  els.endAccuracy.textContent = `${lastSummary.accuracy}%`;
  els.endStreak.textContent = String(lastSummary.longestStreak);
  els.endBest.textContent = String(best);
  els.shareStatus.hidden = true;
  renderUnlockGallery(els.endGallery, els.endGalleryEmpty, characters, lastSummary.unlockedThisGame);
  refreshHome();
  showScreen("end");
}

function startGame() {
  const settings = selectedSettings();
  setSettings(settings);
  try {
    const questions = generateQuiz(characters, {
      difficulty: settings.difficulty,
      count: settings.questionCount,
    });
    game = createGame({
      questions,
      difficulty: settings.difficulty,
      questionCount: settings.questionCount,
    });
    showScreen("game");
    renderQuestion();
  } catch (error) {
    els.errorMessage.textContent = error.message || "The quiz could not be generated.";
    showScreen("error");
  }
}

function showCollection({ resetScroll = true } = {}) {
  renderCollection({
    characters,
    grid: els.collectionGrid,
    countEl: els.collectionCount,
    percentEl: els.collectionPercent,
    emptyEl: els.collectionEmpty,
    search: els.collectionSearch.value,
    filter: collectionFilter,
    onOpen: (character) => openProfile(character, profileEls),
  });
  if (resetScroll) {
    showScreen("collection");
    return;
  }
  screens.collection.hidden = false;
  screens.collection.classList.add("is-active");
}

async function copyResults() {
  if (!lastSummary) return;
  const text = formatShareSummary(lastSummary, getHighScore());
  try {
    await navigator.clipboard.writeText(text);
  } catch {
    const area = document.createElement("textarea");
    area.value = text;
    document.body.appendChild(area);
    area.select();
    document.execCommand("copy");
    area.remove();
  }
  els.shareStatus.hidden = false;
  els.shareStatus.textContent = "Results copied to the clipboard.";
}

async function boot() {
  showScreen("loading");
  try {
    characters = await loadCharacters();
    applySettings(getSettings());
    refreshHome();
    showScreen("home");
  } catch (error) {
    els.errorMessage.textContent = error.message || "The Superhero API could not be reached.";
    showScreen("error");
  }
}

els.retryBtn.addEventListener("click", boot);
els.startBtn.addEventListener("click", startGame);
els.homeBtn.addEventListener("click", () => {
  if (characters.length) showScreen("home");
});
els.navCollection.addEventListener("click", () => {
  if (characters.length) showCollection();
});
els.homeCollectionBtn.addEventListener("click", showCollection);
els.nextBtn.addEventListener("click", () => {
  if (!game) return;
  if (isGameComplete(game)) {
    finishGame();
    return;
  }
  if (goToNextQuestion(game)) renderQuestion();
});
els.playAgainBtn.addEventListener("click", startGame);
els.endHomeBtn.addEventListener("click", () => showScreen("home"));
els.shareBtn.addEventListener("click", copyResults);
els.collectionSearch.addEventListener("input", () => showCollection({ resetScroll: false }));
els.profileClose.addEventListener("click", () => closeProfile(profileEls));
els.profileModal.querySelector("[data-close-modal]").addEventListener("click", () => closeProfile(profileEls));

document.querySelectorAll('input[name="difficulty"]').forEach((input) => {
  input.addEventListener("change", () => {
    const settings = selectedSettings();
    els.difficultyHelp.textContent = DIFFICULTY_HELP[settings.difficulty];
    setSettings(settings);
  });
});

document.querySelectorAll('input[name="questionCount"]').forEach((input) => {
  input.addEventListener("change", () => setSettings(selectedSettings()));
});

document.querySelectorAll(".filter-btn").forEach((button) => {
  button.addEventListener("click", () => {
    collectionFilter = button.dataset.filter;
    document.querySelectorAll(".filter-btn").forEach((item) => {
      item.classList.toggle("is-active", item === button);
    });
    showCollection();
  });
});

document.addEventListener("keydown", (event) => {
  if (!els.profileModal.hidden && event.key === "Escape") {
    closeProfile(profileEls);
    return;
  }

  if (screens.game.hidden || !game) return;

  if (!game.answered && ["1", "2", "3", "4", "a", "b", "c", "d", "A", "B", "C", "D"].includes(event.key)) {
    const map = { 1: 0, 2: 1, 3: 2, 4: 3, a: 0, b: 1, c: 2, d: 3, A: 0, B: 1, C: 2, D: 3 };
    handleAnswer(map[event.key]);
  }

  if (game.answered && (event.key === "Enter" || event.key === " ")) {
    if (document.activeElement === els.nextBtn) return;
    event.preventDefault();
    els.nextBtn.click();
  }
});

boot();
