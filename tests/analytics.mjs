import { createRequire } from "node:module";
const require = createRequire(import.meta.url);
const assert = require("node:assert/strict");
const { PGlite } = require("@electric-sql/pglite");
const fs = require("fs");
const { traffic, publicPath } = require("../src/lib/traffic.ts");
const { syncSessionToSheet } = require("../src/lib/sheets-sync.ts");
(async () => {
  const pg = new PGlite();
  try {
    await pg.exec(
      "create table public.nirmalya_portfolio_store(id text primary key);create role anon;create role authenticated;create role service_role bypassrls;" +
        fs.readFileSync("supabase/migrations/202612200001_analytics.sql", "utf8"),
    );
    await pg.exec(fs.readFileSync("supabase/migrations/202612200002_fast_reports.sql", "utf8"));
    await pg.exec(fs.readFileSync("supabase/migrations/202612200003_page_views.sql", "utf8"));
    await pg.exec(fs.readFileSync("supabase/migrations/202612200005_exit_mail.sql", "utf8"));
    const q = async (sql, args = []) => (await pg.query(sql, args)).rows;
    const id = () => crypto.randomUUID(),
      visitor = id(),
      session = id();
    const ingest = (e) => q("select ng_ingest($1::jsonb,'Visitor') as id", [JSON.stringify(e)]);
    const event = {
      visitor,
      session,
      kind: "page",
      clicks: [],
      depth: 42,
      path: "/",
      times: {},
      event: id(),
      timestamp: 100,
    };
    // Upgrade with an in-flight 005 session. An old close must not override its newer page.
    await ingest(event);
    await pg.exec(fs.readFileSync("supabase/migrations/202612210001_visit_order.sql", "utf8"));
    await ingest({ ...event, timestamp: 90, kind: "activity", closing: true, checkpoint: true, event: id() });
    assert.deepEqual(await q("select state, exit_event from ng_sessions"), [{ state: "ACTIVE", exit_event: null }]);
    await Promise.all(Array.from({ length: 9 }, () => ingest(event)));
    for (let i = 0; i < 20; i++) await ingest({ ...event, event: id() });
    await Promise.all(Array.from({ length: 5 }, () => ingest({ ...event, event: id(), session: id() })));
    const [row] = await q("select * from ng_sessions");
    assert.equal(row.history.length, 26);
    assert.equal(row.duplicates, 9);
    assert.equal(row.merges, 5);
    await ingest({ ...event, kind: "activity", event: id(), times: { hero: 60 }, checkpoint: true });
    assert.equal((await q("select * from ng_sessions where active<=extract(epoch from seen-started)")).length, 1);
    const first = () => q("select * from ng_first_sheet($1)", [session]);
    assert.equal((await first())[0].kind, "sheet");
    assert.equal((await first()).length, 0);
    const pageClaim = () => q("select * from ng_page_sheet($1)", [session]);
    assert.equal((await pageClaim()).length, 0);
    await pg.exec("update ng_jobs set status='SENT',synced=now()");
    const reload = { ...event, event: id(), pageView: id() };
    await ingest(reload);
    await ingest({ ...reload, event: id() });
    assert.equal((await q("select * from ng_sessions"))[0].history.length, 27);
    assert.equal((await Promise.all([pageClaim(), pageClaim()])).flat().length, 1);
    await pg.exec("update ng_jobs set status='SENT',synced=now();update ng_sessions set seen=now()-interval '9 min',started=now()-interval '10 min';select ng_tick()");
    assert.equal((await q("select * from ng_jobs where kind='mail'")).length, 0);

    await pg.exec(
      "update ng_sessions set seen=now()-interval '11 min',started=now()-interval '12 min';select ng_tick();select ng_tick()",
    );
    const claims = (await Promise.all([q("select * from ng_claim()"), q("select * from ng_claim()")])).flat();
    assert.equal(claims.filter((j) => j.kind === "mail").length, 1);
    assert.equal((await ingest({ ...event, event: id() }))[0].id, null);
    await ingest({ ...event, session: id(), event: id() });
    await ingest({ ...event, visitor: id(), session: id(), event: id() });
    assert.equal((await q("select * from ng_sessions")).length, 3);
    for (let i = 0; i < 2; i++) await q("select ng_exclude($1,$2,'login',true)", [visitor, session]);
    assert.equal((await q("select * from ng_jobs where status='CANCELLED'")).length, 1);
    assert.equal((await q("select * from ng_review")).length, 1);
    await q("select ng_exclude($1,$2,'restore',false)", [visitor, session]);
    assert.equal((await q("select state from ng_sessions where id=$1", [session]))[0].state, "FINALISED");
    const tab = { ...event, session: id(), visitor: id(), event: id(), timestamp: 10 };
    const exit = { ...tab, event: id(), timestamp: 20, kind: "activity", checkpoint: true, closing: true };
    const closeMail = (e) => q("select * from ng_exit_mail($1,$2)", [e.session, e.event]);
    await ingest(tab);
    await ingest(exit);
    await ingest({ ...tab, event: id(), timestamp: 30 });
    assert.equal((await closeMail(exit)).length, 0);
    const finalExit = { ...exit, event: id(), timestamp: 40 };
    await ingest(finalExit);
    assert.equal((await closeMail(finalExit))[0].kind, "mail");
    assert.equal((await closeMail(finalExit)).length, 0);
    const owner = { ...exit, session: id(), visitor: id(), event: id() };
    await q("select ng_ingest($1::jsonb,'Likely Owner')", [JSON.stringify(owner)]);
    assert.equal((await closeMail(owner)).length, 0);

    const arrival = { ...tab, session: id(), visitor: id(), event: id(), pageView: id() };
    const state = async () => (await q("select * from ng_sessions where id=$1", [arrival.session]))[0];
    const click = { ...arrival, kind: "activity", clicks: ["GitHub"], timestamp: 11, event: id() };
    await ingest(click);
    assert.equal((await state()).history[0].kind, "activity");
    await ingest(arrival);
    const page2 = { ...arrival, path: "/projects/pransetu", pageView: id(), event: id(), timestamp: 30 };
    await ingest({ ...page2, kind: "activity", clicks: ["Live demo"], timestamp: 31, event: id() });
    await ingest(page2);
    await ingest({ ...page2, event: id() });
    const arrived = await state();
    assert.deepEqual(arrived.history.map(e => e.kind), ["activity", "start", "activity", "page"]);
    assert.equal(arrived.duplicates, 1);
    const end = { ...page2, kind: "activity", closing: true, checkpoint: true, timestamp: 40, event: id() };
    await ingest(end);
    await ingest({ ...click, clicks: ["Email"], timestamp: 29, event: id() });
    const checked = await state();
    assert.equal(checked.state, "CHECKPOINTED");
    assert.equal(checked.exit_event, end.event);
    assert.equal(checked.last_path, page2.path);
    assert.deepEqual(checked.history.at(-1).clicks, ["Email"]);
    assert.equal((await closeMail(end))[0].kind, "mail");
    assert.equal((await closeMail(end)).length, 0);

    const resumed = { ...end, visitor: id(), session: id(), event: id() };
    await ingest(resumed);
    await ingest({ ...resumed, kind: "page", closing: false, checkpoint: false, event: id(), pageView: id(), timestamp: 50 });
    assert.equal((await closeMail(resumed)).length, 0);
    const earlierExit = { ...resumed, event: id() };
    await ingest(earlierExit);
    assert.equal((await closeMail(earlierExit)).length, 0);

    const daily = async (day) => (await q("select ng_daily_traffic($1) as totals", [day]))[0].totals;
    const when = "2020-01-02";
    const atStart = "2020-01-01T18:30:00Z";
    const browser = id();
    const fixture = async (at, user, kinds, category = "Visitor", status = "ACTIVE") =>
      q(`insert into ng_sessions(id,visitor,started,seen,category,state,history)
         values ($1,$2,$3,$3,$4,$5,$6::jsonb)`,
        [id(), user, at, category, status, JSON.stringify(kinds.map(kind => ({ kind })))]);
    await fixture(atStart, browser, ["start", "page", "activity"], "Visitor", "FINALISED");
    await fixture("2020-01-02T18:29:59.999Z", browser, ["start", "activity", "summary"]);
    await fixture(atStart, id(), ["start", "page", "page"]);
    await fixture("2020-01-01T18:29:59.999Z", id(), ["start"]);
    await fixture("2020-01-02T18:30:00Z", id(), ["start"]);
    await fixture(atStart, id(), ["start"], "Visitor", "EXCLUDED");
    await fixture(atStart, id(), ["start"], "Suspected automation");
    for (const role of ["anon", "authenticated", "service_role"]) {
      const [access] = await q("select has_function_privilege($1, 'public.ng_daily_traffic(date)', 'execute') as ok", [role]);
      assert.equal(access.ok, role === "service_role");
    }
    await pg.exec("set role service_role");
    assert.deepEqual(await daily(when), { visits: 3, uniqueBrowsers: 2, pageViews: 6, date: when });
    assert.deepEqual(await daily("2019-12-01"), { visits: 0, uniqueBrowsers: 0, pageViews: 0, date: "2019-12-01" });
    await pg.exec("reset role");
    assert.equal(traffic("Googlebot/2.1"), "CONFIRMED_BOT");
    assert.equal(traffic("WhatsApp"), "LINK_PREVIEW");
    assert.equal(publicPath.test("/owner"), false);
    process.env.GOOGLE_SHEETS_WEBHOOK_URL = "https://example.invalid";
    process.env.GOOGLE_SHEETS_WEBHOOK_SECRET = "mock";
    for (const result of ["Forbidden", "OK"]) {
      global.fetch = async () => new Response(result);
      assert.equal(await syncSessionToSheet(session, [], 2), result === "OK");
    }
    console.log(
      "PASS migration, session merges, retries, timing cap, event ordering, exit mail, IST traffic, permissions, claims, exclusions and Sheets",
    );
  } finally {
    await pg.close();
  }
})();
