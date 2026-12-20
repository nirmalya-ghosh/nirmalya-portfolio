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
const daily = {
  date: "2026-12-20",
  visits: 41,
  uniqueBrowsers: 32,
  pageViews: 115,
};
const repeated = [
  { ...base, path: "/projects/stories" },
  { ...base, kind: "page", path: "/projects/astra-x" },
  { ...base, kind: "page", path: "/projects/astra-x" },
  { ...base, kind: "page", path: "/projects/sentinel-swarm" },
];
const longVisit = [
  base,
  ...Array.from({ length: 60 }, (_, i) => ({
    ...base,
    kind: "activity",
    clicks: i === 20 ? ["Contact sent"] : ["Download"],
    at: new Date(Date.parse(base.at) + 1000 * (i + 1)).toISOString(),
  })),
];
for (const bad of [
  { ...daily, visits: -1 },
  { ...daily, date: "2026-02-30" },
  { ...daily, date: '<img src="invalid">' },
  { ...daily, pageViews: NaN },
]) {
  const report = insightsEmail(base, [], 1, undefined, bad);
  assert.doesNotMatch(report.html, /<img|Portfolio traffic|NaN/);
}
const browser = await chromium.launch({ channel: "chrome" });
try {
  for (const [name, events] of Object.entries({
    demo,
    busy,
    repeated,
    longVisit,
    activityOnly: [{ ...base, kind: "activity", clicks: ["Contact opened"] }],
    empty: [base],
    hostile: [
      {
        ...base,
        path: "//example.invalid",
        campaign: "<img src=x>" + "x".repeat(100),
        clicks: ["<script>broken</script>"],
        times: { "<img src=x>": 11 },
      },
    ],
  })) {
    const { html, text, subject } = insightsEmail(
      events.at(-1),
      events,
      name === "empty" ? 1 : 2,
      { ip: "192.0.2.7", position: { latitude: 12, longitude: 13 } },
      name === "busy" ? daily : undefined,
    );
    assert.doesNotMatch(
      html + text,
      /192\.0\.2\.7|maps\/search|NaN|Infinity|undefined/,
    );
    assert.doesNotMatch(subject, /[\r\n<>]|example\.invalid/);
    assert.match(html, /1KS86mqKoQDoF0pAEnfqQvZ-Jr_mNh-SdGfQO2sAUuVw/);
    assert.doesNotMatch(html, /V2 dashboard/);
    assert.ok(!/<img|<script/.test(html));
    if (name === "hostile") {
      assert.ok(html.includes("&lt;img"));
      assert.ok(!html.includes('href="//'));
    }
    if (name === "busy") {
      assert.match(subject, /Download button clicked/);
      assert.match(text, /41 visits · 32 unique browsers · 115 page views/);
      assert.match(html, /Portfolio traffic · 20 Dec 2026 IST/);
      assert.match(html, /StructureX accounted for 58s of active time \(58%\)/);
      assert.match(text, /Download completion is unknown/);
    } else assert.doesNotMatch(html, /Portfolio traffic/);
    if (name === "repeated") {
      assert.match(subject, /2 case studies viewed/);
      assert.match(text, /4 page views/);
      assert.match(html, /3 distinct pages · 1 repeat view · 0 actions/);
    }
    if (name === "longVisit") {
      assert.match(subject, /Contact form submitted/);
      assert.match(html, /Download click ×59/);
      assert.match(text, /53 intermediate events omitted/);
      assert.match(html, /Contact form submitted/);
    }
    if (name === "activityOnly") {
      assert.match(text, /0 page views/);
      assert.match(text, /No form submission was recorded/);
    }
    assert.ok(Buffer.byteLength(html, "utf8") < 90000);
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
  console.log("PASS seven reports at four widths and invalid daily totals");
} finally {
  await browser.close();
}
