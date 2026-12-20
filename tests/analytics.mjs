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
    };
    await Promise.all(Array.from({ length: 10 }, () => ingest(event)));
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
      "PASS migration, session merges, retries, timing cap, finalisation, claims, exclusion, restoration, traffic and Sheets",
    );
  } finally {
    await pg.close();
  }
})();
