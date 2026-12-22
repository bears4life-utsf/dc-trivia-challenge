import { getCollection, getRecentUnlocks } from "./storage.js";
import { escapeHtml } from "./utils.js";

const STAT_ORDER = [
  ["intelligence", "Intelligence"],
  ["strength", "Strength"],
  ["speed", "Speed"],
  ["durability", "Durability"],
  ["power", "Power"],
  ["combat", "Combat"],
];

export async function loadArtworkOverrides() {
  try {
    const response = await fetch("assets/user-artwork/mapping.json");
    if (!response.ok) return {};
    const payload = await response.json();
    return payload.overrides || {};
  } catch {
    return {};
  }
}

export function resolveImageSources(moduleId, item, overrides = {}) {
  const override = overrides[`${moduleId}:${item.id}`];
  if (override) return [override];
  return [item.images?.lg, item.images?.md, item.images?.sm, item.image].filter(Boolean);
}

export function bindItemImage(img, fallbackEl, moduleId, item, overrides, altText) {
  const sources = resolveImageSources(moduleId, item, overrides);
  let index = 0;
  img.alt = altText ?? item.displayName ?? "";
  img.hidden = false;
  if (fallbackEl) fallbackEl.hidden = true;

  const showFallback = () => {
    img.hidden = true;
    if (fallbackEl) fallbackEl.hidden = false;
  };

  img.onerror = () => {
    index += 1;
    if (index < sources.length) img.src = sources[index];
    else showFallback();
  };

  if (!sources.length) {
    showFallback();
    return;
  }
  img.loading = "lazy";
  img.src = sources[0];
}

export function renderStatBars(container, item) {
  if (!item?.powerstats) {
    container.innerHTML = "";
    return;
  }
  container.innerHTML = "";
  STAT_ORDER.forEach(([key, label]) => {
    const value = Number(item.powerstats[key]) || 0;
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
      fill.style.width = `${fill.dataset.value}%`;
    });
  });
}

export function renderCollectionGrid({
  moduleId,
  items,
  grid,
  countEl,
  percentEl,
  emptyEl,
  search,
  filter,
  overrides,
  onOpen,
}) {
  const unlocked = new Set(getCollection(moduleId));
  const recent = new Set(getRecentUnlocks(moduleId).map((entry) => String(entry.id)));
  const query = search.trim().toLowerCase();
  const total = items.length;
  const unlockedCount = items.filter((item) => unlocked.has(String(item.id))).length;
  const percent = total ? Math.round((unlockedCount / total) * 100) : 0;

  countEl.textContent = `${unlockedCount} / ${total}`;
  percentEl.textContent = `${percent}% complete`;

  const visible = items.filter((item) => {
    const isOpen = unlocked.has(String(item.id));
    if (query) {
      if (!isOpen) return false;
      const haystack = `${item.displayName} ${item.name || ""} ${item.fullName || ""} ${(item.aliases || []).join(" ")}`.toLowerCase();
      return haystack.includes(query);
    }
    if (filter === "all") return true;
    if (filter === "good" || filter === "bad") return isOpen && item.alignment === filter;
    return item.kind === filter || item.alignmentLabel?.toLowerCase() === filter;
  });

  grid.innerHTML = "";
  emptyEl.hidden = visible.length > 0;

  visible.forEach((item) => {
    const isOpen = unlocked.has(String(item.id));
    const card = document.createElement(isOpen ? "button" : "div");
    card.className = `collect-card${isOpen ? "" : " is-locked"}${recent.has(String(item.id)) ? " is-new" : ""}`;
    if (isOpen) {
      card.type = "button";
      card.setAttribute("aria-label", `Open ${item.displayName}`);
    } else {
      card.setAttribute("aria-label", "Locked reward");
    }

    const art = document.createElement("div");
    art.className = "collect-art";
    const img = document.createElement("img");
    const fallback = document.createElement("div");
    fallback.className = "image-fallback";
    fallback.hidden = true;
    fallback.textContent = "Artwork unavailable";
    art.append(img, fallback);
    bindItemImage(img, fallback, moduleId, item, overrides, isOpen ? `${item.displayName} artwork` : "");
    if (!isOpen) {
      const mark = document.createElement("div");
      mark.className = "mystery-mark";
      mark.textContent = "?";
      art.appendChild(mark);
    }

    const name = document.createElement("strong");
    name.textContent = isOpen ? item.displayName : "Locked";
    const role = document.createElement("span");
    role.className = "collect-role";
    role.textContent = isOpen ? (item.alignmentLabel || "Unlocked") : "Answer correctly to unlock";
    if (recent.has(String(item.id)) && isOpen) {
      const badge = document.createElement("em");
      badge.className = "new-badge";
      badge.textContent = "New";
      card.append(art, name, role, badge);
    } else {
      card.append(art, name, role);
    }
    if (isOpen) card.addEventListener("click", () => onOpen(item));
    grid.appendChild(card);
  });
}

export function renderRewardDetail(item, elements, moduleId, overrides) {
  elements.alignment.textContent = item.alignmentLabel || "Collectible";
  elements.name.textContent = item.displayName;
  elements.realname.textContent = item.fullName ? `Real name: ${item.fullName}` : (item.fact || "Collectible reward");
  bindItemImage(elements.image, elements.fallback, moduleId, item, overrides, `${item.displayName} artwork`);
  const rows = [
    ["Real name", item.fullName],
    ["Aliases", (item.aliases || []).join(", ")],
    ["Place of birth", item.placeOfBirth],
    ["First appearance", item.firstAppearance],
    ["Year", item.year],
    ["Episodes", item.episodes],
    ["Studio", (item.studios || []).join(", ")],
    ["Source", item.source],
    ["Affiliation", item.groupAffiliation],
    ["Fact", item.fact],
  ].filter(([, value]) => value);
  elements.bio.innerHTML = rows.map(([label, value]) => `<div><dt>${escapeHtml(label)}</dt><dd>${escapeHtml(value)}</dd></div>`).join("");
  renderStatBars(elements.stats, item);
}
