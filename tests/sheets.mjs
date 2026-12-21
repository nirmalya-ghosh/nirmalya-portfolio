import assert from "node:assert/strict";
import fs from "node:fs";
import vm from "node:vm";

const source = fs.readFileSync("integrations/Sheets.gs", "utf8");
function workbook() {
  const tabs = new Map(), props = { SECRET: "local-test" };
  let locked = false, writes = 0, opened;
  function write() {
    assert.ok(locked, "all writes require the script lock");
    writes++;
  }
  class Tab {
    constructor(name, rows = []) {
      this.name = name;
      this.id = tabs.size + 1;
      this.rows = rows;
      this.width = 49;
      this.height = rows.length || 1;
      tabs.set(name, this);
    }
    getSheetId() { return this.id; }
    getLastRow() { return this.rows.length; }
    getLastColumn() { return Math.max(0, ...this.rows.map(row => row.length)); }
    getMaxRows() { return this.height; }
    getMaxColumns() { return this.width; }
    insertRowsAfter(i, n) { write(); assert.equal(i, this.height); this.height += n; }
    insertColumnsAfter(i, n) { write(); assert.equal(i, this.width); this.width += n; }
    appendRow(row) { write(); this.rows.push([...row]); }
    copyTo() { write(); return new Tab("copy", structuredClone(this.rows)); }
    setName(name) {
      write();
      tabs.delete(this.name);
      tabs.set(name, this);
      this.name = name;
      return this;
    }
    getRange(r, c, height = 1, width = 1) {
      if (r === "D1") return this.getRange(1, 4);
      if (r === "A2") return this.getRange(2, 1);
      if (r === "D1:F2") return this.getRange(1, 4, 2, 3);
      const values = () => Array.from({ length: height }, (_, i) =>
        Array.from({ length: width }, (_, j) => this.rows[r - 1 + i]?.[c - 1 + j] ?? ""));
      const setValues = rows => {
        write();
        assert.equal(rows.length, height);
        rows.forEach((row, i) => {
          assert.equal(row.length, width);
          const dst = (this.rows[r - 1 + i] ??= []);
          row.forEach((v, j) => { dst[c - 1 + j] = v; });
        });
        this.height = Math.max(this.height, r - 1 + height);
      };
      return {
        setBackground() { write(); return this; },
        setFontColor() { write(); return this; },
        setFontWeight() { write(); return this; },
        setWrap() { write(); return this; },
        setNumberFormat() { write(); return this; },
        getValues: values,
        getValue: () => values()[0][0],
        isBlank: () => values().flat().every(v => v === ""),
        getFormulas: () => values().map(row => row.map(v => String(v).startsWith("=") ? v : "")),
        setValues,
        setFormula: formula => setValues([[formula]]),
        createTextFinder: key => ({
          matchEntireCell: exact => {
            assert.ok(exact);
            return { findAll: () => values().flatMap(([value], i) => value === key ? [{ getRow: () => r + i }] : []) };
          },
        }),
      };
    }
  }
  const sessions = new Tab("Sessions", [Array(49).fill("header")]);
  const book = {
    getId: () => "bound-sheet-id",
    getSheetByName: name => tabs.get(name),
    insertSheet(name) { write(); assert.ok(!tabs.has(name)); return new Tab(name); },
  };
  const env = {
    LockService: { getScriptLock: () => ({
      waitLock() { assert.equal(locked, false); locked = true; },
      releaseLock() { locked = false; },
    }) },
    SpreadsheetApp: {
      getActiveSpreadsheet() { opened = "bound"; return book; },
      openById(id) { opened = id; return book; },
      flush: write,
    },
    ContentService: { createTextOutput: text => text },
    PropertiesService: { getScriptProperties: () => ({
      getProperty: key => props[key],
      getProperties: () => ({ ...props }),
      setProperty(key, value) { write(); props[key] = value; },
    }) },
  };
  vm.runInNewContext(source, env);
  function post(data) {
    const ret = env.doPost({ postData: { contents: JSON.stringify({ secret: props.SECRET, ...data }) } });
    assert.ok(!locked);
    return ret;
  }
  function audit(expected = []) {
    const initial = writes;
    const response = JSON.parse(post({ audit: true, expected }));
    assert.equal(writes, initial, "audit must never write");
    return response;
  }
  function owned(name, rows) {
    const tab = new Tab(name, rows);
    props["tab." + name] = String(tab.id);
    return tab;
  }
  return { tabs, Tab, owned, sessions, props, post, audit, setup: env.setupPortfolioReporting, opened: () => opened };
}

{
  const { setup, props, sessions, owned } = workbook();
  const index = owned("Session Index", [["Session", "Browser", "UTC day", "Status"]]);
  const visitors = owned("Visitors", [["Visitors", "Sessions"]]);
  props.SPREADSHEET_ID = "other-sheet";
  assert.throws(setup, /linked reporting/);
  delete props.SPREADSHEET_ID;
  setup();
  setup();
  assert.equal(props.SPREADSHEET_ID, "bound-sheet-id");
  assert.equal(props.SECRET, "local-test");
  assert.equal(sessions.rows.length, 1);
  assert.equal(index.rows[0].length, 15);
  assert.equal(index.rows.length, 1);
  assert.match(visitors.rows[1][3], /COUNTUNIQUE/);
}

const id = crypto.randomUUID(), other = crypto.randomUUID(), browser = crypto.randomUUID();
const action = crypto.randomUUID();
function visit(sessionId, version, views, visitor = browser) {
  const row = Array(49).fill("");
  row[0] = sessionId;
  row[48] = visitor ? "Visitor" : "Excluded";
  if (!visitor) return { sessionId, version, row, details: { excluded: true } };
  Object.assign(row, { 1: visitor.slice(0, 8), 2: "2026-12-22", 12: "Mobile", 24: "=bad()", 30: views, 31: 57,
    33: 68, 36: "Yes", 37: "No", 42: "No", 43: 45 });
  return { sessionId, version, row, details: { visitor, day: "2026-12-21", projects: ["/projects/vitalis"],
    conversions: [[sessionId === id ? action : sessionId, " +bad()"]] } };
}

// Legacy 49-column requests, stale deliveries and manual formulas.
{
  const { tabs, props, sessions, post, audit, opened } = workbook();
  assert.equal(post({ ...visit(id, 1, 1), secret: "wrong" }), "Forbidden");
  assert.equal(post({ ...visit(id, 1, 1), row: [] }), "Invalid");
  for (const version of [1, 1, 3, 2]) {
    const { sessionId, row } = visit(id, version, version);
    assert.equal(post({ sessionId, row, version }), "OK");
    sessions.rows[1][10] = "=TODAY()";
  }
  assert.equal(opened(), "bound");
  assert.equal(sessions.rows[1][30], 3);
  assert.equal(sessions.rows[1][10], "=TODAY()");
  assert.equal(sessions.rows[1][24], "'=bad()");
  assert.equal(sessions.rows[1].length, 49);
  assert.equal(tabs.size, 1);
  const old = audit([{ id, version: 3, pageViews: 3 }]);
  assert.deepEqual(old.missingIndex, [id]);
  assert.deepEqual(old.missingOrStale, []);
  assert.equal(props["v." + id], "3");
  sessions.rows.push(sessions.rows[1]);
  const result = audit([{ id, version: 4 }]);
  assert.deepEqual(result.duplicates, [3]);
  assert.deepEqual(result.missingOrStale, [id]);
  assert.equal(post(visit(id, 4, 4)), "Review duplicate rows");
}

// The audit totals include all indexed sessions, independent of the requested sample.
{
  const { tabs, props, sessions, post, audit, opened } = workbook();
  props.SPREADSHEET_ID = " workbook-id ";
  for (const version of [1, 3, 3, 2]) assert.equal(post(visit(id, version, version)), "OK");
  assert.equal(opened(), "workbook-id");
  assert.equal(post(visit(other, 4, 5)), "OK");
  const index = tabs.get("Session Index").rows;
  const projects = tabs.get("Project Analytics").rows;
  const conversions = tabs.get("Conversions").rows;
  assert.equal(index.length, 3);
  assert.equal(projects.length, 3);
  assert.equal(conversions[1][2], "' +bad()");
  assert.deepEqual(index[1].slice(4), [3, 57, 68, 45, "'=bad()", "Mobile", "Yes", "No", "No", "2026-12-22", 3]);
  assert.equal(index[1][2], "2026-12-21");
  assert.equal(index[1][13], "2026-12-22");
  const daily = tabs.get("Daily Statistics").rows;
  assert.match(daily[1][0], /select C,count\(A\)/);
  assert.match(daily[0][3], /select N,count\(D\),sum\(E\),avg\(F\)/);
  assert.equal(props["v." + id], undefined);
  const visitors = tabs.get("Visitors").rows;
  assert.match(visitors[1][3], /COUNTUNIQUE/);
  assert.match(visitors[1][4], /'Session Index'!B2:B/);
  assert.match(visitors[1][5], /Sessions!A2:AE,31,FALSE/);
  const check = [{ id, version: 3, pageViews: 3, excluded: false }];
  assert.deepEqual(audit(check).summary, { visits: 2, uniqueBrowsers: 1, pageViews: 8 });
  assert.deepEqual(audit(check).missingOrStale, []);
  index[1][4] = 7;
  assert.deepEqual(audit(check).mismatches, [id]);
  assert.deepEqual(audit([{ id, version: 3 }]).mismatches, [id]);
  assert.deepEqual(audit([{ id, version: 2 }]).missingOrStale, []);
  index[1][4] = 3;
  sessions.rows[1][30] = 8;
  assert.deepEqual(audit(check).missingOrStale, [id]);
  assert.equal(post(visit(id, 4, 0, null)), "OK");
  assert.deepEqual(audit([{ id, version: 4, pageViews: 0, excluded: true }]).mismatches, []);
  assert.deepEqual(audit().summary, { visits: 1, uniqueBrowsers: 1, pageViews: 5 });
  assert.equal(index[1][1], "");
  assert.equal(index[1][4], "");
  assert.equal(projects[1][3], "Excluded");
  assert.equal(conversions[1][3], "Excluded");
  assert.equal(post(visit(id, 5, 2, crypto.randomUUID())), "OK");
  assert.deepEqual(audit().summary, { visits: 2, uniqueBrowsers: 2, pageViews: 7 });
  assert.equal(tabs.get("Excluded Traffic").rows[1][1], "Restored");
  assert.equal(projects[1][3], "Visitor");
  index.push(index[1]);
  assert.deepEqual(audit().duplicateIndexRows, [4]);
  assert.equal(audit().summary.visits, 2);
}

// Existing A:D rows, custom columns, manually maintained tabs and legacy revisions.
{
  const { Tab, owned, post, sessions, props, audit } = workbook();
  const manual = new Tab("Project Analytics", [["My data"]]);
  const visitors = owned("Visitors", [["Visitors", "Sessions", "", "Keep me"], ["=QUERY()"]]);
  const index = owned("Session Index", [["Session", "Browser", "UTC day", "Status", "Notes"],
    [id, browser, "2026-12-21", "Visitor", "My note"]]);
  sessions.rows.push(visit(id, 3, 4).row);
  props["v." + id] = "3";
  assert.deepEqual(audit([{ id, version: 3, pageViews: 4 }]).missingOrStale, []);
  assert.equal(audit().summary.pageViews, 4);
  assert.equal(post(visit(id, 2, 1)), "OK");
  assert.equal(index.rows[1].length, 5);
  assert.equal(post(visit(id, 4, 5)), "OK");
  assert.equal(index.rows[1][4], "My note");
  assert.equal(index.rows[1][5], 5);
  assert.deepEqual(manual.rows, [["My data"]]);
  assert.deepEqual(visitors.rows, [["Visitors", "Sessions", "", "Keep me"], ["=QUERY()"]]);
}
console.log("PASS Sheets v1 and v2, idempotency, read-only audit, totals, exclusions, restoration and safe upgrades");
