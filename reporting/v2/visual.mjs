import { createRequire } from "node:module";
import fs from "node:fs";
import path from "node:path";
const { chromium } = createRequire(import.meta.url)("playwright-core");
const dir = process.env.V2_HOME,
  mode = process.argv[2];
const b = await chromium.launch({ channel: "chrome" });
try {
  for (const width of [360, 390, 768, 1366, 1920]) {
    const page = await b.newPage({
      viewport: { width, height: 850 },
      reducedMotion: "reduce",
      timezoneId: "Asia/Kolkata",
    });
    await page.route("**/*", (r) => {
      const u = new URL(r.request().url());
      if (u.origin !== "http://localhost:3476") return r.abort();
      if (u.pathname.startsWith("/api/"))
        return r.fulfill({
          json: { eligibility: "DEVELOPMENT", authenticated: false, ownerDeviceExcluded: true },
        });
      return r.continue();
    });
    await page.clock.install({ time: new Date("2026-12-20T10:00:00Z") });
    await page.clock.pauseAt(new Date("2026-12-20T10:00:02Z"));
    await page.goto("http://localhost:3476/", { waitUntil: "networkidle" });
    await page.evaluate(() => document.fonts.ready);
    await page.clock.runFor(900);
    const img = await page.screenshot({
      animations: "disabled",
      path: path.join(dir, mode + width + ".png"),
    });
    console.log(
      width,
      await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1),
      mode === "baseline"
        ? "captured"
        : img.equals(fs.readFileSync(path.join(dir, "baseline" + width + ".png"))),
    );
    await page.close();
  }
} finally {
  await b.close();
}
