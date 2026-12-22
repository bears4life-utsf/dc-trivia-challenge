export function shuffle(list) {
  const copy = [...list];
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

export function pick(list) {
  return list[Math.floor(Math.random() * list.length)];
}

export function escapeHtml(value) {
  return String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

export function decodeHtml(value) {
  const text = String(value ?? "");
  if (typeof document === "undefined") {
    return text
      .replaceAll("&quot;", '"')
      .replaceAll("&#039;", "'")
      .replaceAll("&apos;", "'")
      .replaceAll("&amp;", "&")
      .replaceAll("&lt;", "<")
      .replaceAll("&gt;", ">")
      .replaceAll("&eacute;", "é");
  }
  const area = document.createElement("textarea");
  area.innerHTML = text;
  return area.value;
}

export function isUsableText(value) {
  if (value == null) return false;
  const text = String(value).trim();
  if (!text) return false;
  return !["-", "--", "unknown", "null", "n/a", "na", "none"].includes(text.toLowerCase());
}

export function clamp(value, min, max) {
  return Math.min(max, Math.max(min, value));
}

export async function fetchJson(url, { timeoutMs = 12000 } = {}) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const response = await fetch(url, { signal: controller.signal });
    if (!response.ok) {
      throw new Error(`Request failed with ${response.status}`);
    }
    return await response.json();
  } finally {
    clearTimeout(timer);
  }
}

export function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}
