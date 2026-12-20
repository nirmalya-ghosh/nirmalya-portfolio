import { createRequire } from "node:module";
import assert from "node:assert/strict";
import fs from "node:fs";
import ts from "typescript";
import vm from "node:vm";
const require = createRequire(import.meta.url);
const { chromium } = require("playwright-core");
function load(name, deps = {}) {
  const js = ts.transpileModule(
    fs.readFileSync("src/lib/" + name + ".ts", "utf8"),
    {
      compilerOptions: {
        module: ts.ModuleKind.CommonJS,
        target: ts.ScriptTarget.ES2022,
      },
    },
  ).outputText;
  const exports = {};
  vm.runInNewContext(js, { exports, require: (k) => deps[k], Date, Intl });
  return exports;
}
const { insightsEmail } = load("insights-email", {
  "./insights": load("insights"),
});
const base = {
  visitor: "demo1000",
  session: "example",
  kind: "start",
  path: "/achievements",
  clicks: [],
  times: {},
  depth: 0,
  source: "Direct",
  medium: "direct",
  device: "Desktop",
  os: "Windows",
  country: "IN",
  browser: "Chrome",
  at: "2026-12-20T09:46:33Z",
};
const demo = [
  base,
  {
    ...base,
    kind: "summary",
    times: { "/achievements": 4 },
    depth: 96,
    at: "2026-12-20T09:46:58Z",
  },
];
const busy = [
  { ...base, path: "/" },
  {
    ...base,
    path: "/projects/structure-x",
    kind: "page",
    at: "2026-12-20T09:47:15Z",
  },
  {
    ...base,
    path: "/projects/structure-x",
    kind: "activity",
    clicks: ["GitHub", "Resume", "Download"],
    at: "2026-12-20T09:48:10Z",
  },
  {
    ...base,
    kind: "summary",
    times: { hero: 10, skills: 32, "/projects/structure-x": 58 },
    depth: 81,
    at: "2026-12-20T09:48:24Z",
  },
];
const browser = await chromium.launch({ channel: "chrome" });
try {
  for (const [name, events] of Object.entries({
    demo,
    busy,
    empty: [base],
    hostile: [
      {
        ...base,
        path: "//example.invalid",
        campaign: "<img src=x>" + "x".repeat(100),
      },
    ],
  })) {
    const { html, text } = insightsEmail(
      events.at(-1),
      events,
      name === "empty" ? 1 : 2,
      { ip: "192.0.2.7", position: { latitude: 12, longitude: 13 } },
    );
    assert.ok(!/192\.0\.2\.7|maps\/search/.test(html + text));
    assert.ok(!/<img|<script/.test(html));
    if (name === "hostile") {
      assert.ok(html.includes("&lt;img"));
      assert.ok(!html.includes('href="//'));
    }
    assert.ok(html.length < 90000);
    const page = await browser.newPage();
    await page.setContent(html);
    for (const width of [280, 320, 390, 600]) {
      await page.setViewportSize({ width, height: 760 });
      assert.ok(
        await page.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth,
        ),
        name + width,
      );
      if (
        width === 390 &&
        process.env.EMAIL_PREVIEW &&
        ["busy", "demo"].includes(name)
      ) {
        fs.writeFileSync(
          process.env.EMAIL_PREVIEW + "/" + name + ".html",
          html,
        );
        await page.screenshot({
          path: process.env.EMAIL_PREVIEW + "/" + name + ".png",
          fullPage: true,
        });
      }
    }
    assert.ok((await page.locator("a").count()) >= 3);
    await page.close();
  }
  console.log("PASS four reports at four widths");
} finally {
  await browser.close();
}
