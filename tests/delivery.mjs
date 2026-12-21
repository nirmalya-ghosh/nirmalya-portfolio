// Exercise the delivery code without a network, an actual SMTP account, or live rows.
import assert from "node:assert/strict";
import fs from "node:fs";
import vm from "node:vm";
import ts from "typescript";

function load(name, deps = {}) {
  const exports = {};
  const result = ts.transpileModule(fs.readFileSync("src/lib/" + name + ".ts", "utf8"), {
    compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.CommonJS },
  });
  vm.runInNewContext(result.outputText, {
    exports, require: key => deps[key], AbortSignal, Error, Date, Intl,
    process: { env: { GMAIL_USER: "example@example.invalid", GMAIL_APP_PASSWORD: "example" } },
  });
  return exports;
}

const insights = load("insights");
const { history } = load("analytics-db");
const { insightsEmail } = load("insights-email", { "./insights": insights });
const event = {
  session: "session", visitor: "visitor", at: "2026-12-20T18:29:30.000Z",
  source: "Direct", kind: "start", path: "/", event: "home", clicks: [], times: {},
  depth: 20, browser: "Example", country: "", device: "Mobile",
};
const session = {
  id: event.session, visitor: event.visitor, category: "Visitor", state: "FINALISED",
  started: event.at, seen: "2026-12-20T18:31:10.000Z", totals: { awards: 12, hero: 35 },
  version: 5, depth: 90, last_path: "/projects/structure-x",
  history: [
    event,
    { ...event, kind: "page", event: "stories", path: "/projects/stories" },
    ...[1, 2].map(i => ({ ...event, kind: "page", event: "bridge" + i, path: "/projects/structure-x" })),
    { ...event, kind: "activity", event: "copy", path: "/projects/structure-x", clicks: ["Copy email"] },
  ],
};
const job = { session: session.id, version: 5, attempts: 1, token: "claimed" };
const writes = [], sent = [], changes = [];
let pending = true, rpc = false, outcome = "accepted", authorized = true;
const db = async (url, body, method) => {
  if (method === "PATCH") { changes.push(body.status); return; }
  if (url === "rpc/ng_page_sheet") {
    if (!pending) return [];
    pending = false;
    return [{ ...job, kind: "sheet" }];
  }
  if (url === "rpc/ng_daily_traffic") {
    if (!rpc) throw Error("Analytics storage 404");
    return { date: body.ist_day, visits: 3, uniqueBrowsers: 2, pageViews: 6 };
  }
  if (url.startsWith("ng_jobs?")) return authorized ? [job] : [];
  if (url.startsWith("ng_sessions?")) return [session];
  throw Error("Unexpected operation");
};
const delivery = load("analytics-delivery", {
  "@/lib/analytics-db": { db, history, all: async path => {
    if (path.includes("visitor,history")) {
      assert.match(path, /2026-12-19T18%3A30.*2026-12-20T18%3A30/);
    }
    return [session];
  } },
  "@/lib/insights": insights,
  "@/lib/insights-email": { insightsEmail },
  "@/lib/sheets-sync": { syncSessionToSheet: async (...args) => { writes.push(args); return true; } },
  nodemailer: { default: { createTransport: () => ({ sendMail: async mail => {
    sent.push(mail);
    if (outcome === "unknown") throw Error("Disconnected");
    return { accepted: outcome === "accepted" ? ["example@example.invalid"] : [] };
  } }) } },
});
await delivery.flushSessionSheet(session.id);
assert.equal(writes.length, 1);
const [, row, , details] = writes[0];
assert.equal(row.length, 49);
assert.equal(row[2], "2026-12-20");
assert.equal(row[30], 4);
assert.equal(row[31], 47);
assert.match(row[47], /awards 0m 12s/);
assert.equal(details.istDay, row[2]);
assert.equal(details.projects.join(), "/projects/structure-x");
assert.equal(details.conversions[0].join(), "copy,Copy email");
const mail = { ...job, kind: "mail" };
await delivery.deliver(mail);
assert.match(sent[0].text, /1 visit .*1 unique browser .*4 page views/);
rpc = true;
await delivery.deliver(mail);
assert.match(sent[1].text, /3 visits .*2 unique browsers .*6 page views/);
outcome = "rejected";
await delivery.deliver(mail);
outcome = "unknown";
await delivery.deliver(mail);
authorized = false;
await delivery.deliver(mail);
assert.equal(sent.length, 4);
assert.deepEqual(changes.slice(-4), ["SENT", "SENT", "RETRY_PENDING", "DELIVERY_UNKNOWN"]);
console.log("PASS final Sheet row, IST midnight, aggregate fallback, delivery outcomes and withdrawn claim");
