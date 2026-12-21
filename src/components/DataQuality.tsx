"use client";
import { useEffect, useState } from "react";
type Report = {
  metrics: Record<string, string | number>;
  diagnostics: Record<string, string>;
  records: { session: string; visitorId: string; at: string; label: string; excluded: boolean }[];
  issues: string[][];
  delivery?: {
    day: string; visits: number; browsers: number; views: number;
    accepted: number; lastAccepted: string; current: number; eligible: number; issues: number;
  };
  audit?: {
    checkedAt: string;
    aggregation: string;
    sheets: string | {
      checkedVersions: number;
      missingOrStale: number;
      duplicateRows: number[];
      missingIndex?: number;
      mismatches?: number;
      duplicateIndexRows?: number[];
      indexedTotals?: { visits: number; uniqueBrowsers: number; pageViews: number };
    };
  };
};

function SyncPreview({ audit }: { audit: NonNullable<Report["audit"]> }) {
  const sheet = audit.sheets;
  const stamp = new Date(audit.checkedAt).toLocaleString("en-IN", { timeZone: "Asia/Kolkata" });
  return (
    <section aria-label="Reporting checks" className="rounded-2xl border border-current/15 p-4 space-y-3">
      <h3 className="font-bold">Reporting checks</h3>
      <p className="text-xs">{stamp} IST · {audit.aggregation}</p>
      {typeof sheet === "string" ? <p role="alert">{sheet}. Retry the read-only check.</p> : (
        <>
          <p>Checked {sheet.checkedVersions} acknowledged Sheet versions.
            {" "}{sheet.missingOrStale} missing or stale · {sheet.duplicateRows.length} duplicate rows</p>
          {sheet.indexedTotals ? (
            <>
              <p className="font-semibold">Indexed history</p>
              <p>{sheet.indexedTotals.visits} visits · {sheet.indexedTotals.uniqueBrowsers} unique browsers · {sheet.indexedTotals.pageViews} page views</p>
              <p>{sheet.missingIndex} missing from the index · {sheet.mismatches} count or status mismatches · {sheet.duplicateIndexRows?.length ?? 0} duplicate index rows</p>
            </>
          ) : <p>The connected script checks row versions. Update Apps Script to compare recorded page views and indexed totals.</p>}
        </>
      )}
      <details>
        <summary className="cursor-pointer">Technical details</summary>
        <pre className="overflow-auto max-h-56 text-xs">{JSON.stringify(audit, null, 2)}</pre>
      </details>
    </section>
  );
}

export function DataQuality() {
  const [data, set] = useState<Report>(),
    [status, message] = useState(""),
    [test, testing] = useState(false);
  const [sample, observe] = useState({ clicks: 0, visible: 0 });
  useEffect(() => {
    if (!test) return;
    const click = () => observe((old) => ({ ...old, clicks: old.clicks + 1 }));
    const timer = setInterval(() => {
      if (document.hasFocus() && !document.hidden) observe((old) => ({ ...old, visible: old.visible + 1 }));
    }, 1000);
    const end = setTimeout(() => testing(false), 60000);
    document.addEventListener("click", click);
    return () => {
      document.removeEventListener("click", click);
      clearInterval(timer);
      clearTimeout(end);
    };
  }, [test]);
  async function load(audit = false) {
    message("Checking…");
    try {
      const r = await fetch("/api/quality" + (audit ? "?audit=1" : ""), { cache: "no-store" });
      if (!r.ok) throw Error();
      set(await r.json());
      message("");
    } catch {
      message("Could not load private analytics. Check sign-in and database availability.");
    }
  }
  async function review(row: Report["records"][number]) {
    if (!confirm((row.excluded ? "Restore" : "Exclude") + " this session?")) return;
    const r = await fetch("/api/auth/owner-devices", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        ...row,
        operation: crypto.randomUUID(),
        action: row.excluded ? "restore" : "exclude",
      }),
    });
    if (r.ok) await load();
    else message("Review could not be saved.");
  }
  return (
    <details
      className="rounded-2xl border border-current/15 p-4 text-sm space-y-3"
      onToggle={(e) => {
        if (e.currentTarget.open && !data) void load();
      }}
    >
      <summary className="font-bold cursor-pointer">Data Quality &amp; Exclusions</summary>
      <div className="flex flex-wrap gap-3 underline">
        <button onClick={() => load()}>Test exclusion</button>
        <button onClick={() => load(true)}>Preview reconciliation</button>
        <button
          onClick={() => {
            testing(!test);
            observe({ clicks: 0, visible: 0 });
          }}
        >
          Local diagnostics
        </button>
      </div>
      {test && (
        <p>
          Local test · {sample.visible}s focused · {sample.clicks} clicks ·{" "}
          {navigator.onLine ? "Online" : "Offline"} · {document.visibilityState} · No visitor events sent.
        </p>
      )}
      <p role="status">{status}</p>
      {data && (
        <>
          {data.delivery && (
            <section className="rounded-2xl border border-current/15 bg-sky-500/10 p-4 space-y-3">
              <h3 className="font-bold">Visits starting on {data.delivery.day} IST</h3>
              <dl className="grid grid-cols-3 gap-2">
                {[
                  ["Visits", data.delivery.visits],
                  ["Unique browsers", data.delivery.browsers],
                  ["Page views", data.delivery.views],
                ].map(([name, value]) => (
                  <div key={name}><dt className="text-xs">{name}</dt>
                    <dd className="text-xl font-bold tabular-nums">{value}</dd></div>
                ))}
              </dl>
              <h3 className="font-bold">Delivery history</h3>
              <p>Sheets acknowledged the latest version of {data.delivery.current} of {data.delivery.eligible} eligible visits.</p>
              <p>Gmail accepted {data.delivery.accepted} reports. Latest acceptance ? {data.delivery.lastAccepted}</p>
              {data.delivery.issues > 0 && <p role="alert">{data.delivery.issues} deliveries need review. Check the inbox before retrying uncertain mail.</p>}
              <p className="text-xs">Counts cover tracked sessions since the reporting queue started. Browser IDs can reset or be shared. Use Preview reconciliation to check saved rows.</p>
              <div className="flex flex-wrap gap-4 font-semibold underline">
                <button onClick={() => load()}>Refresh</button>
                <a href="https://docs.google.com/spreadsheets/d/1KS86mqKoQDoF0pAEnfqQvZ-Jr_mNh-SdGfQO2sAUuVw/edit" target="_blank" rel="noreferrer">Open Google Sheet</a>
              </div>
            </section>
          )}
          {data.audit && <SyncPreview audit={data.audit} />}
          {[data.diagnostics, data.metrics].map((group, i) => (
            <section key={i} className="space-y-2">
            <h3 className="font-bold">{i === 0 ? "This owner browser" : "Portfolio totals and delivery"}</h3>
            <dl className="grid grid-cols-2 gap-2">
              {Object.entries(group).map(([key, value]) => (
                <div key={key} className="bg-blue-500/10 rounded-xl p-2 break-words">
                  <dt className="text-xs">{key}</dt>
                  <dd className="font-semibold">{value}</dd>
                </div>
              ))}
            </dl>
            </section>
          ))}
          {data.issues.map((row) => (
            <p key={row.join()}>{row.join(" · ")}</p>
          ))}
          <p>Review sessions · Changes are reversible. Delivered email cannot be recalled.</p>
          <div className="max-h-60 overflow-auto divide-y divide-current/10">
            {data.records.map((r) => (
              <div key={r.session} className="py-2 text-xs">
                <button className="float-right underline" onClick={() => review(r)}>
                  {r.excluded ? "Restore" : "Exclude"}
                </button>
                {r.session.slice(0, 8)} · {r.label}
                <br />
                {new Date(r.at).toLocaleString()}
              </div>
            ))}
          </div>
        </>
      )}
    </details>
  );
}
