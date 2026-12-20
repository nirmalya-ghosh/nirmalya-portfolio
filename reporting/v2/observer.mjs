// Standalone, unmounted adapter. A verified server gate must supply fresh eligibility.
export const flags = Object.freeze({
  reporting: false,
  observer: false,
  diagnostics: false,
  finaliser: false,
  ai: false,
  dispatch: false,
});
export const actions = new Set([
  "impression",
  "open",
  "case",
  "repository",
  "demo",
  "architecture",
  "gallery",
  "media",
  "research",
  "preview",
  "download_click",
  "file_response",
  "copy_button",
  "linkedin",
  "contact_start",
  "contact_success",
]);
export function observe({ enabled = false, gate, write, slugs, identity }) {
  if (!enabled || !gate()) return () => {};
  const abort = new AbortController(),
    signal = abort.signal;
  let prior = performance.now(),
    activity = prior,
    sequence = 0,
    moved = false,
    scrollAt = prior,
    depth = 0;
  const marked = new Set();
  function emit(name, detail = {}) {
    if (!gate() || signal.aborted) {
      abort.abort();
      return;
    }
    const { session, tab, page, slug, lease } = identity();
    if (name === "active" && !lease) return;
    write({
      schema: 2,
      event: crypto.randomUUID(),
      session,
      tab,
      page,
      seq: ++sequence,
      occurred: Date.now(),
      project: slugs.has(slug) ? slug : null,
      visible: !document.hidden,
      consent: true,
      name,
      ...detail,
    });
  }
  for (const k of ["wheel", "touchmove", "keydown", "pointerdown"])
    window.addEventListener(
      k,
      (e) => {
        if (e.isTrusted) {
          activity = performance.now();
          moved = true;
        }
      },
      { signal, passive: true },
    );
  const scroll = () => {
    const extent = document.documentElement.scrollHeight - innerHeight;
    if (extent <= 0) return;
    const now = performance.now(),
      v = (100 * scrollY) / extent;
    for (const pct of [10, 25, 50, 75, 90, 100]) {
      const id = identity().page + ":" + pct;
      if (v >= pct && !marked.has(id)) {
        marked.add(id);
        emit("scroll", {
          pct,
          origin: moved ? "input" : "initial or restored",
          rapid: now - scrollAt < 500 && v - depth > 50,
        });
      }
    }
    scrollAt = now;
    depth = v;
  };
  scroll();
  window.addEventListener("scroll", scroll, { signal, passive: true });
  const timer = setInterval(() => {
    const n = performance.now(),
      ms = n - prior;
    prior = n;
    if (!gate()) {
      abort.abort();
      return;
    }
    if (!document.hidden && document.hasFocus() && ms < 2000 && n - activity <= 60000)
      emit("active", { ms: Math.floor(ms) });
  }, 1000);
  signal.addEventListener("abort", () => clearInterval(timer));
  window.addEventListener(
    "ng:v2-action",
    (e) => {
      if (actions.has(e.detail)) emit(e.detail);
    },
    { signal },
  );
  document.addEventListener(
    "visibilitychange",
    () => {
      prior = performance.now();
      if (document.hidden) emit("checkpoint");
    },
    { signal },
  );
  window.addEventListener(
    "ng:consent-updated",
    () => {
      if (!gate()) abort.abort();
    },
    { signal },
  );
  return () => abort.abort();
}
// Only allow the summariser to select verified, prewritten aggregate statements.
export async function weekly(lines, select, enabled = false) {
  if (!enabled) return lines;
  try {
    const result = await select(lines);
    return Array.isArray(result) &&
      result.length === lines.length &&
      new Set(result).size === lines.length &&
      result.every((i) => Number.isInteger(i) && i >= 0 && i < lines.length)
      ? result.map((i) => lines[i])
      : lines;
  } catch {
    return lines;
  }
}
