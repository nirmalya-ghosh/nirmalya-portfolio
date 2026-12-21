// Run setupPortfolioReporting once from the bound editor before updating the deployment.
// The function keeps the existing SECRET and never inserts a test visit.
const indexHeaders = ["Session", "Browser", "UTC day", "Status"];
const metricHeaders = [
  "Page views", "Active seconds", "Max scroll (%)", "Interest / 100",
  "Source", "Device", "Resume opened", "Download clicked", "Contact sent", "Start day (IST)", "Revision",
];

function setupPortfolioReporting() {
  const lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    const ss = SpreadsheetApp.getActiveSpreadsheet();
    const props = PropertiesService.getScriptProperties();
    const existing = props.getProperty("SPREADSHEET_ID");
    if (!props.getProperty("SECRET")) throw Error("Missing SECRET script property");
    if (!ss || (existing && existing.trim() !== ss.getId()))
      throw Error("Open this script from the linked reporting spreadsheet");
    const sessions = ss.getSheetByName("Sessions");
    if (!sessions || !sessions.getLastRow() || sessions.getLastColumn() < 49)
      throw Error("Check the Sessions header in columns A through AW");
    const owned = name => {
      const tab = ss.getSheetByName(name);
      return tab && props.getProperty("tab." + name) === String(tab.getSheetId()) ? tab : null;
    };
    const index = owned("Session Index");
    if (ss.getSheetByName("Session Index") && !index)
      throw Error("Session Index is already in use. Check this script's existing tab properties");
    props.setProperty("SPREADSHEET_ID", ss.getId());
    if (index) {
      const start = ensureMetricHeaders(index);
      installSummaries(owned, start);
      SpreadsheetApp.flush();
    }
    return "Ready. Update the existing web app deployment.";
  } finally {
    lock.releaseLock();
  }
}

function ensureMetricHeaders(index) {
  const current = metricColumn(index);
  if (current) return current;
  const start = Math.max(5, index.getLastColumn() + 1);
  const width = index.getMaxColumns();
  if (start + metricHeaders.length - 1 > width)
    index.insertColumnsAfter(width, start + metricHeaders.length - 1 - width);
  writeRow(index, 1, start, metricHeaders);
  styleHeader(index, start, metricHeaders.length);
  return start;
}

function styleHeader(tab, column, count) {
  tab.getRange(1, column, 1, count)
    .setBackground("#10243e").setFontColor("#93f5e3").setFontWeight("bold").setWrap(true);
}

function doPost(e) {
  const reply = text => ContentService.createTextOutput(text);
  let payload;
  try { payload = JSON.parse(e.postData.contents); } catch (_) { return reply("Invalid"); }
  const props = PropertiesService.getScriptProperties();
  const secret = props.getProperty("SECRET");
  if (!secret || !payload || payload.secret !== secret) return reply("Forbidden");
  const lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    const file = (props.getProperty("SPREADSHEET_ID") || "").trim();
    const ss = file ? SpreadsheetApp.openById(file) : SpreadsheetApp.getActiveSpreadsheet();
    const sheet = ss && ss.getSheetByName("Sessions");
    if (!sheet || !sheet.getLastRow()) return reply("Missing Sessions header");
    const owned = (name, tab = ss.getSheetByName(name)) => {
      return tab && props.getProperty("tab." + name) === String(tab.getSheetId()) ? tab : null;
    };
    // Audits never create tabs, write headers, update versions or trigger repairs.
    let index = owned("Session Index");
    if (payload.audit) {
      const expected = payload.expected ?? [];
      if (!Array.isArray(expected)) return reply("Invalid");
      return reply(JSON.stringify(auditSessions(sheet, index, props.getProperties(), expected)));
    }

    const {sessionId: id, version, row, details} = payload;
    if (!/^[a-f0-9-]{36}$/.test(id) || !Array.isArray(row) || row.length !== 49 ||
        row[0] !== id || !row.every(v => typeof v === "string" || Number.isFinite(v)) ||
        !Number.isSafeInteger(version) || version < 0) return reply("Invalid");
    const matches = findRows(sheet, 1, id);
    const indexRows = index ? findRows(index, 1, id) : [];
    if (matches.length > 1 || indexRows.length > 1) return reply("Review duplicate rows");
    const offset = index ? metricColumn(index) : 0;
    const revision = offset && indexRows.length
      ? index.getRange(indexRows[0], offset + metricHeaders.length - 1).getValue() : 0;
    const prior = Math.max(Number(revision) || 0, Number(props.getProperty("v." + id)) || 0);
    if (prior > version) return reply("OK");

    const sheetFor = (name, headers) => {
      const existing = ss.getSheetByName(name);
      if (existing) return owned(name, existing);
      const tab = ss.insertSheet(name);
      tab.appendRow(headers);
      props.setProperty("tab." + name, String(tab.getSheetId()));
      return tab;
    };
    if (details && !index) {
      index = sheetFor("Session Index", indexHeaders);
      if (!index) return reply("Session Index is already in use");
    }
    if (matches.length && !prior && !props.getProperty("backup")) {
      const backup = sheet.copyTo(ss).setName("Sessions backup " + Date.now());
      props.setProperty("backup", String(backup.getSheetId()));
    }
    writeRow(sheet, matches[0] || sheet.getLastRow() + 1, 1, row);
    if (details) {
      const start = offset || ensureMetricHeaders(index);
      updateReports(sheetFor, id, details, start);
      const target = indexRows[0] || index.getLastRow() + 1;
      const values = details.excluded ? [id, "", "", "Excluded"]
        : [id, details.visitor || "", details.day || "", "Visitor"];
      const metrics = details.excluded ? Array(metricHeaders.length - 1).fill("")
        : [row[30], row[31], row[33], row[43], row[24], row[12], row[36], row[37], row[42], details.istDay || row[2]];
      // Write the revision last. Keep reading older Script Properties during migration.
      writeRow(index, target, 1, values);
      writeRow(index, target, start, [...metrics, version]);
    }
    SpreadsheetApp.flush();
    if (!details) props.setProperty("v." + id, String(version));
    return reply("OK");
  } finally {
    lock.releaseLock();
  }
}

function metricColumn(index) {
  const width = index.getLastColumn();
  if (width < indexHeaders.length + metricHeaders.length) return 0;
  const headers = index.getRange(1, 1, 1, width).getValues()[0];
  const offset = headers.findIndex((_, i) => i >= indexHeaders.length &&
    metricHeaders.every((label, j) => headers[i + j] === label));
  return offset + 1;
}

function findRows(tab, column, key) {
  const count = tab.getLastRow() - 1;
  if (count <= 0) return [];
  return tab.getRange(2, column, count, 1).createTextFinder(key).matchEntireCell(true)
    .findAll().map(cell => cell.getRow());
}

function writeRow(tab, r, c, values) {
  if (r > tab.getMaxRows()) tab.insertRowsAfter(tab.getMaxRows(), 1);
  const range = tab.getRange(r, c, 1, values.length);
  const formulas = range.getFormulas()[0];
  range.setValues([values.map((v, i) => formulas[i] ||
    (typeof v === "string" && /^\s*[=+@-]/.test(v) ? "'" + v : v))]);
}

function auditSessions(sheet, index, versions, expected) {
  const read = (tab, column, width = 1) => tab && tab.getLastRow() > 1
    ? tab.getRange(2, column, tab.getLastRow() - 1, width).getValues() : [];
  const duplicates = [], duplicateIndexRows = [], missingOrStale = [], missingIndex = [], mismatches = [];
  const sessions = new Map(), indexed = new Map(), browsers = new Set();
  const views = read(sheet, 31), statuses = read(sheet, 49);
  read(sheet, 1).forEach(([id], i) => {
    if (!id) return;
    if (sessions.has(id)) duplicates.push(i + 2);
    else sessions.set(id, {views: views[i][0], status: statuses[i][0]});
  });
  const start = index ? metricColumn(index) : 0;
  const counts = start ? read(index, start) : [];
  const revisions = start ? read(index, start + metricHeaders.length - 1) : [];
  let visits = 0, pageViews = 0;
  read(index, 1, 4).forEach(([id, browser, day, status], i) => {
    if (!id) return;
    if (indexed.has(id)) return duplicateIndexRows.push(i + 2);
    indexed.set(id, {status, views: counts[i]?.[0], revision: Number(revisions[i]?.[0]) || 0});
    if (status === "Visitor") {
      visits++;
      if (browser) browsers.add(browser);
      // Sessions!AE also covers old A:D index rows with no metric columns.
      pageViews += Number(sessions.get(id)?.views) || 0;
    }
  });
  for (const {id, version, pageViews: count, excluded} of expected) {
    const actual = sessions.get(id), item = indexed.get(id);
    const revision = Math.max(item?.revision || 0, Number(versions["v." + id]) || 0);
    if (actual && !item) missingIndex.push(id);
    const status = excluded ? "Excluded" : "Visitor";
    // Even the original version-only worker can detect a diverging projection.
    const wrong = actual && revision <= version && (
      (item && item.status !== actual.status) ||
      (item?.revision && item.status === "Visitor" && item.views !== actual.views) ||
      (typeof excluded === "boolean" && (actual.status !== status || (item && item.status !== status))) ||
      (!excluded && Number.isSafeInteger(count) && actual.views !== count)
    );
    if (wrong) mismatches.push(id);
    if (!actual || ((item || revision) && revision < version) || wrong) missingOrStale.push(id);
  }
  return {duplicates, duplicateIndexRows, missingOrStale, missingIndex, mismatches,
    summary: {visits, uniqueBrowsers: browsers.size, pageViews}};
}

function updateReports(sheetFor, id, details, start) {
  const upsert = (tab, key, values) => {
    if (!tab) return;
    writeRow(tab, findRows(tab, 1, key)[0] || tab.getLastRow() + 1, 1, values);
  };
  const projects = sheetFor("Project Analytics", ["Key", "Session", "Project", "Status"]);
  const conversions = sheetFor("Conversions", ["Event", "Session", "Action", "Status"]);
  const exclusions = sheetFor("Excluded Traffic", ["Session", "Status"]);
  const excludedRow = exclusions && findRows(exclusions, 1, id)[0];
  // Only touch existing status cells when traffic is excluded or restored.
  if (details.excluded || excludedRow) {
    for (const tab of [projects, conversions]) {
      if (!tab) continue;
      for (const r of findRows(tab, 2, id))
        writeRow(tab, r, 4, [details.excluded ? "Excluded" : "Visitor"]);
    }
    if (exclusions)
      writeRow(exclusions, excludedRow || exclusions.getLastRow() + 1, 1, [id, details.excluded ? "Excluded" : "Restored"]);
  }
  if (!details.excluded) {
    for (const path of details.projects || []) upsert(projects, id + path, [id + path, id, path, "Visitor"]);
    for (const [event, action] of details.conversions || []) upsert(conversions, event, [event, id, action, "Visitor"]);
  }
  installSummaries(sheetFor, start);
}

function installSummaries(sheetFor, start) {
  for (const [name, column] of [["Visitors", "B"], ["Daily Statistics", "C"]]) {
    const tab = sheetFor(name, [name, "Sessions"]);
    if (!tab) continue;
    if (tab.getLastRow() === 1)
      tab.getRange("A2").setFormula(`=IFERROR(QUERY('Session Index'!A2:D,"select ${column},count(A) where D='Visitor' group by ${column} label ${column} '',count(A) ''",0),"")`);
    // Keep the existing A:B UTC report. The IST series starts with upgraded rows.
    if (name === "Daily Statistics" && start === 5 && tab.getLastColumn() <= 2) {
      tab.getRange("D1").setFormula(`=IFERROR(QUERY('Session Index'!D2:N,"select N,count(D),sum(E),avg(F) where D='Visitor' and N is not null group by N order by N desc label N 'Start day (IST)',count(D) 'Visits',sum(E) 'Page views',avg(F) 'Avg active seconds'",0),"")`);
      styleHeader(tab, 4, 4);
    }
    if (name === "Visitors" && tab.getRange("D1:F2").isBlank()) {
      const eligible = column => `FILTER('Session Index'!${column}2:${column},'Session Index'!D2:D="Visitor",'Session Index'!${column}2:${column}<>"")`;
      const unique = column => `=IF(COUNTIFS('Session Index'!D2:D,"Visitor",'Session Index'!${column}2:${column},"<>")=0,0,COUNTUNIQUE(${eligible(column)}))`;
      tab.getRange("D1:F2").setValues([
        ["Indexed visits", "Unique browsers", "Page views"],
        [unique("A"), unique("B"),
          `=IFERROR(SUM(ARRAYFORMULA(IFNA(VLOOKUP(UNIQUE(${eligible("A")}),Sessions!A2:AE,31,FALSE),0))),0)`],
      ]);
      styleHeader(tab, 4, 3);
      tab.getRange(2, 4, 1, 3).setBackground("#e4f8f7").setFontColor("#0a3145")
        .setFontWeight("bold").setNumberFormat("#,##0");
    }
  }
}
