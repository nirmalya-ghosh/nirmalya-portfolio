// Run against a production build using the same setup as scroll.mjs.
import { createRequire } from "node:module";
import assert from "node:assert/strict";
const { chromium } = createRequire(import.meta.url)("playwright-core");
const base = process.env.TEST_ORIGIN || "http://localhost:3476";
const browser = await chromium.launch({ channel: "chrome" });
try {
  for (const reduced of [false, true]) {
    const page = await browser.newPage({
      viewport: { width: 1440, height: 900 },
      reducedMotion: reduced ? "reduce" : "no-preference",
    });
    page.setDefaultTimeout(10000);
    const errors = [];
    page.on("pageerror", error => errors.push(error.message));
    await page.addInitScript(() => {
      window.effects = [];
      document.addEventListener("animationstart", event => {
        window.effects.push(event.pseudoElement || event.animationName);
      });
      const animate = Element.prototype.animate;
      Element.prototype.animate = function (...args) {
        if (this.matches("[data-project],.spotlight")) window.effects.push("filter");
        return animate.apply(this, args);
      };
    });
    const center = locator => locator.evaluate(el =>
      el.scrollIntoView({ behavior: "instant", block: "center" }));
    const group = name => page.getByRole("group", { name, exact: true });
    await page.goto(base);
    await page.getByLabel("Dismiss with essential cookies").click();
    assert.equal(await page.locator(".portrait-orbit-arm").evaluate(el =>
      getComputedStyle(el).animationName), reduced ? "none" : "portrait-orbit-flight");
    const root = page.locator("html");
    // Let the consent button's ring finish before measuring the theme button.
    await page.locator(".click-ring-anim").waitFor({ state: "detached" });
    const initial = await root.getAttribute("data-theme");
    for (const expected of [initial === "light" ? "dark" : "light", initial]) {
      await page.evaluate(() => { window.effects = []; });
      await page.getByLabel("Toggle dark or light theme").first().click();
      await page.waitForFunction(theme =>
        document.documentElement.dataset.theme === theme &&
        !document.documentElement.classList.contains("theme-transition"), expected);
      const effects = await page.evaluate(() => window.effects);
      assert.equal(effects.includes("::view-transition-new(root)"), !reduced);
      assert.equal(effects.includes("click-ring-expand"), false);
    }

    const projects = page.locator("#projects [data-project]");
    assert.deepEqual(await projects.evaluateAll(cards => cards.map(c => c.dataset.project)),
      ["pransetu", "structure-x", "vitalis"]);
    const filters = group("Filter featured work");
    await page.locator("#projects").evaluate(el => el.scrollIntoView({behavior: "instant"}));
    await filters.getByText("AI & ML").click();
    await page.waitForFunction(() => document.querySelectorAll("#projects [data-project]").length === 4);
    assert.equal(await page.evaluate(() => window.effects.includes("filter")), !reduced);
    await filters.getByText("Flagships").click();
    if (!reduced) {
      await center(page.locator(".journey"));
      await page.waitForSelector("[data-orbit-paused]", { state: "attached" });
      await center(projects.first());
    }
    const cover = page.locator('[data-project="structure-x"] a').first();
    await cover.hover({ position: { x: 45, y: 45 } });
    if (!reduced) await page.waitForSelector('#projects [style*="rotateX"]');
    await cover.locator("img").first().evaluate(image => image.decode());
    await cover.click();
    await page.waitForURL("**/projects/structure-x");
    await page.locator("img[data-banner]").waitFor();
    if (!reduced) await page.waitForFunction(() =>
      window.effects.includes("::view-transition-group(cover-structure-x)"));
    const sensors = group("Highlight a sensor");
    await center(sensors);
    await sensors.getByText(/Cable strain/).click();
    assert.equal(await sensors.getByText(/Cable strain/).getAttribute("aria-pressed"), "true");
    assert.equal(await page.locator(".sensor-wave").evaluate(el =>
      getComputedStyle(el).animationName), reduced ? "none" : "sensor-wave");

    await page.goto(base + "/projects");
    // The initial HTML has only the local project while the archive loads.
    await page.locator("[data-project]").nth(1).waitFor({ state: "attached" });
    const archive = group("Filter project archive");
    await center(archive);
    await archive.getByText("AI/ML").click();
    await page.locator("[data-project]").nth(1).waitFor({ state: "attached" });
    const first = page.locator("[data-project]").first();
    await first.focus();
    await page.keyboard.press("Enter");
    const dialog = page.getByRole("dialog");
    await dialog.waitFor();
    const project = await dialog.getAttribute("aria-label");
    await page.keyboard.press("ArrowRight");
    await page.waitForFunction(old => document.querySelector('[role="dialog"]')?.getAttribute("aria-label") !== old, project);
    await page.keyboard.press("Escape");
    await dialog.waitFor({ state: "hidden" });

    await page.goto(base + "/achievements");
    const achievements = group("Filter achievements");
    await center(achievements);
    await achievements.getByText("Certification", { exact: true }).click();
    await page.getByTitle("Click to view full certificate").first().click();
    await page.locator(".credential-zoom").waitFor();
    assert.deepEqual(errors, []);
    console.log("Motion checks passed", reduced ? "with reduced motion" : "with animations");
    await page.close();
  }
} finally {
  await browser.close();
}
