"use client";

import { useEffect, useState } from "react";
import { duration, ist, ranked, type Entry } from "@/lib/insights";

function times(events: Entry[]) {
  const totals: Record<string, number> = {};
  for (const event of events) {
    for (const [name, seconds] of Object.entries(event.times))
      totals[name] = (totals[name] || 0) + seconds;
  }
  return totals;
}

function Counts({ title, items }: { title: string; items: string[] }) {
  const counts = new Map<string, number>();
  items.filter(Boolean).forEach((item) => counts.set(item, (counts.get(item) || 0) + 1));
  return (
    <div className="rounded-2xl bg-current/5 p-4">
      <h4 className="font-bold mb-2">{title}</h4>
      <div className="max-h-36 overflow-auto">
        {ranked(Object.fromEntries(counts)).map(([key, count]) => (
          <p key={key} className="flex justify-between gap-2 break-all">
            <span>{key}</span>
            <b>{count}</b>
          </p>
        ))}
        {!counts.size && "No data yet"}
      </div>
    </div>
  );
}

function Sections({ events }: { events: Entry[] }) {
  const entries = ranked(times(events));
  return (
    <div className="space-y-2">
      {entries.map(([name, seconds]) => (
        <div key={name} className="grid grid-cols-[minmax(0,1fr)_2fr_auto] items-center gap-3">
          <span className="break-all">{name}</span>
          <div className="rounded-full bg-current/10">
            <div
              className="rounded-full bg-blue-500 h-1.5"
              style={{ width: (100 * seconds) / entries[0][1] + "%" }}
            />
          </div>
          <span>{duration(seconds)}</span>
        </div>
      ))}
    </div>
  );
}

export function Insights() {
  const [events, setEvents] = useState<Entry[]>([]);
  const [status, setStatus] = useState("Loading visits…");
  const [refresh, setRefresh] = useState(0);
  const [filter, setFilter] = useState("");
  useEffect(() => {
    const controller = new AbortController();
    async function load() {
      setStatus("Loading visits…");
      const all = new Map<string, Entry>();
      for (let offset = 0; ; offset += 500) {
        const res = await fetch("/api/insights?offset=" + offset, {
          signal: controller.signal,
          cache: "no-store",
        });
        if (!res.ok) throw new Error();
        const page: Entry[] = await res.json();
        page.forEach((event) => all.set(event.event, event));
        if (page.length < 500) break;
      }
      setEvents([...all.values()]);
      setStatus(all.size ? "" : "No visits recorded yet.");
    }
    load().catch(() => {
      if (!controller.signal.aborted) {
        setEvents([]);
        setStatus("Unable to load visits. Check your owner session and retry.");
      }
    });
    return () => controller.abort();
  }, [refresh]);

  const visitors = new Map<string, Map<string, Entry[]>>();

  for (const event of events) {
    const sessions = visitors.get(event.visitor) || new Map<string, Entry[]>();
    if (!sessions.has(event.session)) {
      sessions.set(event.session, []);
    }
    sessions.get(event.session)!.push(event);
    visitors.set(event.visitor, sessions);
  }
  const starts = [...visitors.values()].flatMap((sessions) =>
    [...sessions.values()].map((rows) => rows[rows.length - 1]),
  );
  const pages = events.filter((e) => e.kind === "page" || e.kind === "start");
  const returning = [...visitors.values()].filter((v) => v.size > 1).length;
  return (
    <section className="space-y-5 text-sm tabular-nums">
      <div className="flex justify-between items-center">
        <h3 className="text-xl font-bold">Portfolio insights</h3>
        <button
          type="button"
          className="px-4 py-2 rounded-full bg-blue-600 text-white"
          onClick={() => setRefresh(refresh + 1)}
        >
          Refresh
        </button>
      </div>
      <p className="opacity-70 text-xs">
        All recorded visits · IST · Each visitor ID represents one consenting browser. Visits restart
        after 10 minutes of inactivity.
      </p>
      {status && <p role="status">{status}</p>}
      {!!events.length && (
        <>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
            {Object.entries({
              Browsers: visitors.size,
              Returning: returning,
              Visits: starts.length,
              "Page views": pages.length,
            }).map(([title, count]) => (
              <div className="rounded-2xl p-4 bg-blue-500/10" key={title}>
                <b className="text-2xl block">{count}</b>
                {title}
              </div>
            ))}
          </div>
          <h4 className="font-bold">Active time by section</h4>
          <Sections events={events} />
          <div className="grid sm:grid-cols-2 gap-3">
            <Counts title="Visit sources" items={starts.map((e) => e.source)} />
            <Counts title="Campaigns" items={starts.map((e) => e.campaign)} />
            <Counts title="Countries" items={starts.map((e) => e.country)} />
            <Counts title="Device and browser" items={starts.map((e) => e.device + " · " + e.browser)} />
            <Counts title="Page views" items={pages.map((e) => e.path)} />
            <Counts title="Actions" items={events.flatMap((e) => e.clicks)} />
          </div>
          <h4 className="font-bold">Visitor history</h4>
          <input
            aria-label="Find visitor ID"
            placeholder="Find visitor ID from email"
            className="rounded-xl p-3 bg-current/5 w-full"
            value={filter}
            onChange={(e) => setFilter(e.target.value)}
          />
          {[...visitors]
            .filter(([id]) => id.startsWith(filter.trim().toLowerCase()))
            .map(([id, sessions]) => {
              const visits = [...sessions.values()];
              const history = visits.flat();
              return (
                <details key={id} className="border-t border-current/10 py-3">
                  <summary className="cursor-pointer">
                    <b>{id.slice(0, 8)}</b> · {sessions.size} visits · Last seen {ist(history[0].at)}
                  </summary>
                  <div className="p-3 space-y-3">
                    <Sections events={history} />
                    {visits.map((visit) => {
                      const first = visit[visit.length - 1];
                      return (
                        <details key={first.session} className="rounded-xl bg-current/5 p-3 space-y-2">
                          <summary className="cursor-pointer">
                            {ist(first.at)} · {first.country} · {first.device} · {first.browser}
                          </summary>
                          <p className="break-all">
                            {first.source} {first.campaign} · Maximum scroll{" "}
                            {Math.max(...visit.map((e) => e.depth))}%
                          </p>
                          <Sections events={visit} />
                          {visit
                            .slice()
                            .reverse()
                            .filter((e) => e.clicks.length || ["start", "page"].includes(e.kind))
                            .map((e) => (
                              <p key={e.event} className="text-xs break-all">
                                {ist(e.at)} · {e.path} {e.clicks.join(", ")}
                              </p>
                            ))}
                        </details>
                      );
                    })}
                  </div>
                </details>
              );
            })}
        </>
      )}
    </section>
  );
}
