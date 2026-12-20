import { createRequire } from "node:module";
const require = createRequire(import.meta.url);
const { chromium } = require("playwright-core");
const assert = require("node:assert/strict");
(async () => {
  const b = await chromium.launch({
    channel: "chrome",
    args: ["--disable-blink-features=AutomationControlled"],
  });
  try {
    const base = "http://localhost:3476";
    const c = await b.newContext({ viewport: { width: 390, height: 844 } });
    const events = [];
    let reason = "OWNER_DEVICE",
      delay = 0;
    await c.addCookies([{ name: "ng_analytics", value: "yes", url: base }]);
    await c.addInitScript(() => {
      if (!localStorage.ng_cookie_consent)
        localStorage.ng_cookie_consent = JSON.stringify({
          analytics: true,
          networkDetails: true,
          preferences: true,
        });
    });
    await c.route("**/*", async (r) => {
      const url = new URL(r.request().url());
      if (url.origin !== base) return r.abort();
      if (url.pathname === "/api/auth/session") {
        const eligibility = reason;
        if (delay) await new Promise((t) => setTimeout(t, delay));
        return r.fulfill({
          json: {
            eligibility,
            ownerDeviceExcluded: eligibility === "OWNER_DEVICE",
            authenticated: false,
            pendingStep: null,
          },
        });
      }
      if (url.pathname === "/api/insights") {
        const e = r.request().postDataJSON();
        events.push(e);
        return r.fulfill({ json: { session: e.session } });
      }
      if (url.pathname.startsWith("/api/")) return r.fulfill({ json: {} });
      return r.continue();
    });
    const p = await c.newPage();
    const go = async (page) =>
      Promise.all([
        page.waitForResponse((r) => r.url().endsWith("/api/auth/session"), { timeout: 10000 }),
        page.goto(base, { waitUntil: "domcontentloaded" }),
      ]);
    await go(p);
    await p.waitForTimeout(350);
    assert.equal(events.length, 0);
    for (let i = 0; i < 100; i++) {
      await go(p);
      await p.waitForTimeout(80);
    }
    await p.waitForTimeout(500);
    assert.equal(events.length, 0);
    assert.match(await p.title(), /Nirmalya/);
    assert.ok(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1));
    for (const mode of ["PREVIEW", "CONSENT_DENIED", "OWNER_AUTH_PENDING"]) {
      reason = mode;
      await go(p);
      await p.waitForTimeout(180);
      assert.equal(events.length, 0);
    }
    reason = "ELIGIBLE_VISITOR";
    delay = 700;
    const opening = go(p);
    await p.waitForTimeout(250);
    assert.equal(events.length, 0);
    await opening;
    await p.waitForTimeout(300);
    delay = 0;
    assert.equal(events.length, 1);
    for (let i = 0; i < 20; i++) {
      await Promise.all([
        p.waitForResponse((r) => r.url().endsWith("/api/insights"), { timeout: 5000 }),
        go(p),
      ]);
    }
    await p.waitForTimeout(350);
    assert.equal(events.length, 21);
    const pages = await Promise.all(Array.from({ length: 4 }, () => c.newPage()));
    await Promise.all(pages.map(go));
    await p.waitForTimeout(500);
    assert.equal(new Set(events.map((e) => e.session)).size, 1);
    assert.equal(new Set(events.map((e) => e.visitor)).size, 1);
    assert.equal(events.filter((e) => e.kind === "start" || e.kind === "page").length, 25);
    await p.bringToFront();
    await p.evaluate(() => window.dispatchEvent(new PageTransitionEvent("pageshow", { persisted: true })));
    await p.waitForTimeout(300);
    assert.equal(
      events.some((e) => e.kind === "summary"),
      false,
    );
    await p.evaluate(() => {
      const v = JSON.parse(localStorage.ng_visit_v1);
      v.last -= 31 * 60000;
      localStorage.ng_visit_v1 = JSON.stringify(v);
      window.dispatchEvent(new Event("focus"));
    });
    await p.waitForTimeout(500);
    assert.equal(new Set(events.map((e) => e.session)).size, 2);
    assert.equal(new Set(events.map((e) => e.visitor)).size, 1);
    reason = "CONSENT_DENIED";
    await p.evaluate(() => {
      localStorage.ng_cookie_consent = JSON.stringify({ analytics: false });
      window.dispatchEvent(new Event("ng:consent-updated"));
    });
    await p.waitForTimeout(250);
    const n = events.length;
    await Promise.all(
      [...pages, p].map((t) => t.evaluate(() => window.dispatchEvent(new Event("ng:contact-sent")))),
    );
    await p.waitForTimeout(300);
    assert.equal(events.length, n);
    console.log(
      "PASS mobile layout, title, owner, preview, pending, delayed auth, five tabs, restoration, timeout, withdrawal",
    );
  } finally {
    await b.close();
  }
})();
