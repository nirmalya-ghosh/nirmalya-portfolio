import assert from "node:assert/strict";
import fs from "node:fs";
import vm from "node:vm";
const rows = [],
  props = { SECRET: "local-test" };
let locked = false;
const sheet = {
  getLastRow: () => rows.length + 1,
  getRange: (i) => ({
    getValues: () => rows.map((r) => [r[0]]),
    getFormulas: () => [[]],
    setValues: ([row]) => {
      assert.ok(locked);
      rows[i - 2] = row;
    },
  }),
};
const env = {
  LockService: {
    getScriptLock: () => ({
      waitLock() {
        assert.equal(locked, false);
        locked = true;
      },
      releaseLock() {
        locked = false;
      },
    }),
  },
  SpreadsheetApp: { getActiveSpreadsheet: () => ({ getSheetByName: () => sheet }), flush() {} },
  ContentService: { createTextOutput: (x) => x },
  PropertiesService: {
    getScriptProperties: () => ({
      getProperty: (k) => props[k],
      setProperty: (k, v) => {
        props[k] = v;
      },
      getProperties: () => props,
    }),
  },
};
vm.runInNewContext(fs.readFileSync("integrations/Sheets.gs", "utf8"), env);
const sessionId = crypto.randomUUID();
function post(data) {
  return env.doPost({ postData: { contents: JSON.stringify({ secret: props.SECRET, sessionId, ...data }) } });
}
for (const version of [1, 1, 3, 2])
  assert.equal(post({ version, row: [sessionId, version, ...Array(47).fill("")] }), "OK");
assert.equal(rows.length, 1);
assert.equal(rows[0][1], 3);
rows.push(rows[0]);
const result = JSON.parse(post({ audit: true, expected: [{ id: sessionId, version: 4 }] }));
assert.deepEqual(result.duplicates, [3]);
assert.deepEqual(result.missingOrStale, [sessionId]);
assert.equal(rows.length, 2);
console.log("PASS locked upsert, stale version rejection, read-only duplicate preview");
