export function parseRoute(hash = window.location.hash) {
  const clean = hash.replace(/^#/, "") || "/";
  const parts = clean.split("/").filter(Boolean);
  if (parts.length === 0) return { name: "home" };
  if (parts[0] === "stats") return { name: "stats" };
  if (parts[0] === "settings") return { name: "settings" };
  if (parts[0] === "collection") {
    return { name: "collection-hub", moduleId: parts[1] || null };
  }
  const moduleId = parts[0];
  const screen = parts[1] || "setup";
  return { name: screen, moduleId };
}

export function toHash(route) {
  if (!route || route.name === "home") return "#/";
  if (route.name === "stats") return "#/stats";
  if (route.name === "settings") return "#/settings";
  if (route.name === "collection-hub") {
    return route.moduleId ? `#/collection/${route.moduleId}` : "#/collection";
  }
  if (route.name === "setup") return `#/${route.moduleId}`;
  return `#/${route.moduleId}/${route.name}`;
}

let routeHandler = null;

export function navigate(route, { replace = false } = {}) {
  const hash = toHash(route);
  if (replace) {
    history.replaceState(route, "", hash);
  } else if (window.location.hash !== hash) {
    history.pushState(route, "", hash);
  }
  routeHandler?.(parseRoute());
}

export function startRouter(onChange) {
  routeHandler = onChange;
  const emit = () => onChange(parseRoute());
  window.addEventListener("hashchange", emit);
  window.addEventListener("popstate", emit);
  if (!window.location.hash) {
    history.replaceState({ name: "home" }, "", "#/");
  }
  emit();
}
