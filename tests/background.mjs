// Run against a production build with Chrome and tests/package.json installed.
import { createRequire } from "node:module";
import assert from "node:assert/strict";
const { chromium } = createRequire(import.meta.url)("playwright-core");
const base = process.env.TEST_ORIGIN || "http://localhost:3476";
const browser = await chromium.launch({ channel: "chrome" });
try {
  for (const mobile of [false, true]) {
    const page = await browser.newPage({
      viewport: mobile ? { width: 390, height: 844 } : { width: 1440, height: 900 },
      isMobile: mobile, hasTouch: mobile, deviceScaleFactor: mobile ? 2 : 1,
    });
    const errors = [];
    page.on("pageerror", e => errors.push(e.message));
    await page.addInitScript(() => {
      const proto = WebGLRenderingContext.prototype;
      const draw = proto.drawArrays;
      window.frames = [];
      const upload = proto.uniform3fv;
      proto.uniform3fv = function (location, values) {
        if (values.length === 9) {
          window.overlapped ||= values[2] >= 0 && values[5] >= 0 && values[8] >= 0;
          window.expired = values[2] < 0 && values[5] < 0 && values[8] < 0;
        }
        return upload.call(this, location, values);
      };
      proto.drawArrays = function (...args) {
        window.frames.push(performance.now());
        return draw.apply(this, args);
      };
    });
    await page.goto(base);
    await page.getByLabel("Dismiss with essential cookies").click();
    await page.waitForFunction(() => window.frames.length > 2, null, { timeout: 8000 });
    await page.waitForTimeout(1200);
    for (const scroll of [false, true]) {
      const result = await page.evaluate(async scroll => {
        window.frames.length = 0;
        const start = performance.now();
        let ticks = 0;
        let taps = 0;
        while (performance.now() - start < 3000) {
          await new Promise(requestAnimationFrame);
          ticks++;
          const elapsed = performance.now() - start;
          if (scroll) scrollTo({ top: elapsed * 1.5, behavior: "instant" });
          else {
            const tap = elapsed > 300 + taps * 210 && taps < 3;
            if (tap) taps++;
            document.body.dispatchEvent(new PointerEvent(tap ? "pointerdown" : "pointermove", {
              bubbles: true, clientX: innerWidth * (0.5 + 0.4 * Math.sin(elapsed * 0.003)), clientY: innerHeight / 2,
            }));
          }
        }
        const seconds = (performance.now() - start) / 1000;
        const gaps = window.frames.slice(1).map((t, i) => t - window.frames[i]).sort((a,b) => a-b);
        return {
          draws: Math.round(window.frames.length / seconds), raf: Math.round(ticks / seconds),
          p95ms: Math.round(gaps[Math.floor(gaps.length * 0.95)]),
        };
      }, scroll);
      console.log(mobile ? "mobile" : "desktop", scroll ? "scroll" : "ripple", result);
      // Compare background draws with available browser frames, not a fixed
      // refresh rate. A scroll throttle would leave most frames unchanged.
      assert.ok(result.draws >= result.raf * 0.9 && result.draws > 0);
    }
    assert.ok(await page.evaluate(() => window.overlapped && window.expired));
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.waitForTimeout(900);
    const count = () => page.evaluate(() => window.frames.length);
    const still = await count();
    await page.mouse.click(4, 350);
    await page.waitForTimeout(400);
    assert.equal(await count(), still);
    await page.setViewportSize({ width: 720, height: 640 });
    await page.waitForFunction(n => window.frames.length > n, still, { timeout: 3000 });
    assert.equal(await page.evaluate(() =>
      document.querySelector("canvas[aria-hidden]").getContext("webgl").getError()), 0);
    assert.deepEqual(errors, []);
    await page.close();
  }
} finally {
  await browser.close();
}
