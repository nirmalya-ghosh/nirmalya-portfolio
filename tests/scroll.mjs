// Run against a production build with Chrome and tests/package.json installed.
import { createRequire } from "node:module";
import assert from "node:assert/strict";
const { chromium } = createRequire(import.meta.url)("playwright-core");
const base = process.env.TEST_ORIGIN || "http://localhost:3476";
const routes = [
  "/", "/projects", "/achievements", "/projects/stories", "/recruiter", "/research", "/writing",
  ...["pransetu", "structure-x", "vitalis", "aadhaarinsight-pro", "astra-x", "aws_glitch", "sentinel-swarm"]
    .map(slug => "/projects/" + slug),
];
const browser = await chromium.launch({ channel: "chrome" });
try {
  for (const width of [390, 1440]) {
    const mobile = width < 768;
    const context = await browser.newContext({
      viewport: { width, height: 844 },
      deviceScaleFactor: mobile ? 2 : 1, isMobile: mobile, hasTouch: mobile,
    });
    const page = await context.newPage();
    const errors = [];
    page.on("pageerror", e => errors.push(e.message));
    page.on("response", r => {
      if (r.request().resourceType() === "image" && r.status() >= 400) errors.push(r.url());
    });
    for (const route of routes) {
      const result = await page.goto(base + route, {waitUntil: "domcontentloaded"});
      assert.equal(result?.status(), 200, route);
      if (route === "/") {
        await page.getByLabel("Dismiss with essential cookies").click();
        assert.equal(await page.locator("#hero img").count(), 1);
        await page.waitForFunction(() => document.querySelector("#hero img").naturalWidth > 0);
        if (!mobile) {
          for (const [trigger, target] of [
            ["[title^='Command Palette']", "[placeholder^='Type a command']"],
            ["[title='Ask Nirmalya AI']", "[placeholder^='Ask about projects']"],
            ["[title='Interactive Terminal (Ctrl + `)' ]", "[placeholder^='help |']"],
            ["[title='Developer Sign-In']", ".owner-dialog-overlay"],
          ]) {
            await page.locator(trigger).click({timeout: 5000});
            await page.locator(target).waitFor({state: "visible", timeout: 5000});
            await page.keyboard.press("Escape");
            await page.locator(target).waitFor({state: "hidden", timeout: 5000});
          }
        }
        await page.mouse.move(20, 300);
        await page.mouse.wheel(0, 500);
        await page.waitForFunction(() => scrollY > 0);
      }
      if (route === "/projects") {
        await page.waitForFunction(() => document.querySelectorAll("[data-project]").length > 3);
      }
      const check = await page.evaluate(async () => {
        const wait = () => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
        const root = document.scrollingElement;
        const failures = new Set();
        for (let y = 0; y < root.scrollHeight + innerHeight; y += Math.floor(innerHeight * .8)) {
          scrollTo({top: y, behavior: "instant"});
          await wait();
          const images = [...document.images].filter(img => {
            const r = img.getBoundingClientRect();
            return r.width && r.height && r.right > 0 && r.left < innerWidth && r.bottom > 0 && r.top < innerHeight;
          });
          const pending = images.filter(img => !img.complete);
          if (pending.length) {
            await Promise.race([
              Promise.allSettled(pending.map(img => img.decode())),
              new Promise(resolve => setTimeout(resolve, 3000)),
            ]);
          }
          for (const img of images) {
            if (img.isConnected && !img.naturalWidth) failures.add(img.currentSrc || img.src);
          }
        }
        const bottom = root.scrollHeight - root.scrollTop - innerHeight;
        scrollTo({top: 0, behavior: "instant"});
        await wait();
        return {bottom, top: scrollY, overflow: root.scrollWidth - innerWidth, failures: [...failures]};
      });
      assert.ok(Math.abs(check.bottom) < 3 && !check.top && check.overflow < 2, route + JSON.stringify(check));
      assert.deepEqual(check.failures, [], route);
      assert.deepEqual(errors, [], route);
      console.log("PASS", width, route);
    }
    await context.close();
  }
} finally {
  await browser.close();
}
