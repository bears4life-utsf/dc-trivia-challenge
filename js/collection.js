import { bindCharacterImage } from "./api.js";
import { getCollection } from "./storage.js";

const STAT_ORDER = [
  ["intelligence", "Intelligence"],
  ["strength", "Strength"],
  ["speed", "Speed"],
  ["durability", "Durability"],
  ["power", "Power"],
  ["combat", "Combat"],
];

export function renderStatBars(container, character, animate = true) {
  container.innerHTML = "";
  STAT_ORDER.forEach(([key, label]) => {
    const value = character.powerstats[key] || 0;
    const row = document.createElement("div");
    row.className = "stat-row";
    row.innerHTML = `
      <span>${label}</span>
      <div class="stat-track"><div class="stat-fill${value >= 85 ? " is-high" : ""}" data-value="${value}"></div></div>
      <strong>${value}</strong>
    `;
    container.appendChild(row);
  });

  requestAnimationFrame(() => {
    container.querySelectorAll(".stat-fill").forEach((fill) => {
      fill.style.width = animate ? `${fill.dataset.value}%` : `${fill.dataset.value}%`;
    });
  });
}

function bioEntries(character) {
  return [
    ["Real name", character.fullName],
    ["Aliases", character.aliases.join(", ")],
    ["Place of birth", character.placeOfBirth],
    ["First appearance", character.firstAppearance],
    ["Alignment", character.alignmentLabel],
    ["Race", character.race],
    ["Gender", character.gender],
    ["Height", character.height?.label],
    ["Weight", character.weight?.label],
    ["Affiliation", character.groupAffiliation],
  ].filter(([, value]) => value);
}

export function openProfile(character, elements) {
  elements.modal.hidden = false;
  elements.alignment.textContent = character.alignmentLabel;
  elements.name.textContent = character.displayName;
  elements.realname.textContent = character.fullName
    ? `Real name: ${character.fullName}`
    : "Real name not listed in the database";
  bindCharacterImage(elements.image, elements.fallback, character, `${character.displayName} portrait`);
  elements.bio.innerHTML = bioEntries(character)
    .map(([label, value]) => `<div><dt>${label}</dt><dd>${escapeHtml(value)}</dd></div>`)
    .join("");
  renderStatBars(elements.stats, character, true);
  elements.close.focus();
}

export function closeProfile(elements) {
  elements.modal.hidden = true;
}

function escapeHtml(value) {
  return String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

export function renderCollection({
  characters,
  grid,
  countEl,
  percentEl,
  emptyEl,
  search,
  filter,
  onOpen,
}) {
  const unlocked = new Set(getCollection());
  const query = search.trim().toLowerCase();
  const total = characters.length;
  const unlockedCount = characters.filter((character) => unlocked.has(character.id)).length;
  const percent = total ? Math.round((unlockedCount / total) * 100) : 0;

  countEl.textContent = `${unlockedCount} / ${total}`;
  percentEl.textContent = `${percent}% complete`;

  const visible = characters.filter((character) => {
    const isOpen = unlocked.has(character.id);
    if (query) {
      if (!isOpen) return false;
      const haystack = `${character.displayName} ${character.name} ${character.fullName} ${character.aliases.join(" ")}`.toLowerCase();
      return haystack.includes(query);
    }
    if (filter === "all") return true;
    return isOpen && character.alignment === filter;
  });

  grid.innerHTML = "";
  emptyEl.hidden = visible.length > 0;

  visible.forEach((character) => {
    const isOpen = unlocked.has(character.id);
    const card = document.createElement(isOpen ? "button" : "div");
    card.className = `collect-card${isOpen ? "" : " is-locked"}`;
    if (isOpen) {
      card.type = "button";
      card.setAttribute("aria-label", `Open ${character.displayName} profile`);
    } else {
      card.setAttribute("aria-label", "Locked character");
    }

    const art = document.createElement("div");
    art.className = "collect-art";
    const img = document.createElement("img");
    const fallback = document.createElement("div");
    fallback.className = "image-fallback";
    fallback.hidden = true;
    fallback.textContent = "Artwork unavailable";
    art.append(img, fallback);

    if (isOpen) {
      bindCharacterImage(img, fallback, character, `${character.displayName} portrait`);
    } else {
      bindCharacterImage(img, fallback, character, "");
      const mark = document.createElement("div");
      mark.className = "mystery-mark";
      mark.textContent = "?";
      art.appendChild(mark);
    }

    const name = document.createElement("strong");
    name.textContent = isOpen ? character.displayName : "Locked";
    const role = document.createElement("span");
    role.className = "collect-role";
    role.textContent = isOpen ? character.alignmentLabel : "Answer correctly to unlock";

    card.append(art, name, role);
    if (isOpen) {
      card.addEventListener("click", () => onOpen(character));
    }
    grid.appendChild(card);
  });
}

export function renderUnlockGallery(container, emptyEl, characters, unlockedIds) {
  const unlocked = characters.filter((character) => unlockedIds.includes(character.id));
  container.innerHTML = "";
  emptyEl.hidden = unlocked.length > 0;
  unlocked.forEach((character) => {
    const card = document.createElement("figure");
    card.className = "gallery-card";
    const img = document.createElement("img");
    const fallback = document.createElement("div");
    fallback.className = "image-fallback";
    fallback.hidden = true;
    fallback.textContent = "Artwork unavailable";
    const caption = document.createElement("span");
    caption.textContent = character.displayName;
    card.append(img, fallback, caption);
    bindCharacterImage(img, fallback, character, `${character.displayName} portrait`);
    container.appendChild(card);
  });
}
