"""Private reporting only. Run in the same private workspace as model.py."""

from model import ROOT, HEAD, load, stamp, serial, key, get, NAMES
import argparse, sqlite3, os, sys, hashlib, json, subprocess, time, random, urllib.request, urllib.parse, urllib.error, shutil, tempfile
from datetime import datetime, timezone
from pathlib import Path


def request(url, headers, body=None):
    for i in range(4):
        try:
            with urllib.request.urlopen(
                urllib.request.Request(
                    url,
                    headers=headers,
                    data=json.dumps(body).encode() if body else None,
                ),
                timeout=30,
            ) as r:
                return json.load(r)
        except (TimeoutError, urllib.error.URLError) as ex:
            if getattr(ex, "code", 429) not in (429, 500, 502, 503, 504) or i == 3:
                raise RuntimeError("Provider unavailable") from None
            time.sleep(2**i + random.random())


def dbread(table, query):
    url = os.environ["SUPABASE_URL"].rstrip("/")
    if not url.startswith("https://") or not url.endswith(".supabase.co"):
        raise ValueError("Expected hosted database")
    token = os.environ["SUPABASE_SERVICE_ROLE_KEY"]
    rows = []
    while True:
        items = request(
            url
            + "/rest/v1/"
            + table
            + "?"
            + query
            + "&limit=500&offset="
            + str(len(rows)),
            {"apikey": token, "Authorization": "Bearer " + token},
        )
        rows += items
        if len(items) < 500:
            return rows


def api(book, path="", body=None):
    if body and (book == os.environ["SOURCE_ID"] or book != os.environ["COMPANION_ID"]):
        raise ValueError("Destination mismatch")
    if not book.replace("_", "").replace("-", "").isalnum():
        raise ValueError("Invalid id")
    token = os.environ["V2_WRITE_TOKEN" if body else "V2_READ_TOKEN"]
    return request(
        "https://sheets.googleapis.com/v4/spreadsheets/" + book + path,
        {"Authorization": "Bearer " + token, "Content-Type": "application/json"},
        body,
    )


def capture():
    source = os.environ["SOURCE_ID"]
    cut = datetime.now(timezone.utc).isoformat()
    parts = api(
        source,
        "/values:batchGet?valueRenderOption=UNFORMATTED_VALUE&ranges=Sessions!A1:AT1&ranges=Sessions!AV1:AW1&ranges=Sessions!A2:AT&ranges=Sessions!AV2:AW",
    )["valueRanges"]
    head = parts[0]["values"][0] + [HEAD[46]] + parts[1]["values"][0]
    if head != HEAD:
        raise ValueError("Header drift")
    right = parts[3].get("values", [])
    rows = [
        (a + [None] * 46)[:46]
        + [None]
        + ((right[i] if i < len(right) else []) + [None, None])[:2]
        for i, a in enumerate(parts[2].get("values", []))
        if a
    ]
    fields = "visitor,session,event,at,kind,clicks,path,source,medium,campaign,country,city,region,os,device,browser,depth,times,trafficClass,tech"
    old = dbread(
        "nirmalya_portfolio_store",
        "id=like.visit-*&select=data&order=updated_at,id&updated_at=lte."
        + urllib.parse.quote(cut),
    )
    data = [{k: e["data"][k] for k in fields.split(",") if k in e["data"]} for e in old]
    modern = dbread(
        "ng_sessions",
        "select=id,visitor,started,seen,state,category,version,history,totals,active,depth,duplicates&order=id",
    )
    reviews = dbread("ng_review", "select=session,excluded,changed&order=changed")
    projects = request("https://nirmalya-portfolio.vercel.app/api/projects", {})[
        "projects"
    ]
    return dict(
        headers=head, rows=rows, data=data, modern=modern, reviews=reviews, cut=cut
    ), [dict(slug=p["slug"], title=p["title"]) for p in projects]


def sql():
    c = sqlite3.connect(ROOT / "private.sqlite", timeout=3)
    c.executescript("""
 create table if not exists revisions(id text primary key,cut real,records int,events int);
 create table if not exists current(id integer primary key check(id=1),revision text references revisions);
 create table if not exists log(at real,revision text,state text,seconds real);
 create table if not exists overlays(id text primary key,session text,author text,reason text,evidence text,effective real,disposition text,undo text);
 create table if not exists outbox(session text,kind text,revision text,status text,attempts int default 0,lease real,primary key(session,kind));
 """)
    return c


def shadow(c, s, now, rev):
    if os.getenv("V2_FINALISER") != "1":
        return
    c.execute(
        "insert into outbox(session,kind,revision,status) values(?,?,?,?) on conflict(session,kind) do update set revision=excluded.revision,status=excluded.status where status not in ('CLAIMED','DELIVERY_UNKNOWN')",
        (
            s[0],
            "summary",
            rev,
            (
                "CANCELLED"
                if s[53] != "Eligible"
                else "PENDING" if now - s[51] >= 30 / 1440 else "WAITING"
            ),
        ),
    )


def claim(c, now):
    c.execute(
        "update outbox set status='DELIVERY_UNKNOWN' where status='CLAIMED' and lease<?",
        (now,),
    )
    return c.execute(
        "update outbox set status='CLAIMED',lease=?,attempts=attempts+1 where rowid=(select rowid from outbox where status in ('PENDING','RETRY_PENDING') and attempts<4 limit 1) returning session",
        (now + 300,),
    ).fetchone()


def activate(c, rev):
    if (
        not c.execute("select 1 from revisions where id=?", (rev,)).fetchone()
        or not (ROOT / (rev + ".xlsx")).exists()
    ):
        raise ValueError("Unknown revision")
    c.execute("insert or replace into current values(1,?)", (rev,))


def stage(refresh=False):
    if ROOT.resolve().is_relative_to(Path(__file__).resolve().parents[2]):
        raise RuntimeError("Use private storage")
    c = sql()
    start = time.time()
    rev = "unknown"
    try:
        c.execute("begin immediate")
        if refresh:
            if os.getenv("V2_REPORTING") != "1":
                raise ValueError("Refresh disabled")
            x, p = capture()
        else:
            x, p = get("snapshot.json"), get("projects.json")
        rev = hashlib.sha256(
            json.dumps(
                [{k: v for k, v in x.items() if k != "cut"}, p], sort_keys=True
            ).encode()
            + b"V2.1"
        ).hexdigest()[:20]
        cutoff = stamp(x["cut"]).timestamp()
        if c.execute("select 1 from revisions where cut>?", (cutoff,)).fetchone():
            raise ValueError("Stale revision")
        if c.execute("select 1 from revisions where id=?", (rev,)).fetchone():
            c.rollback()
            return rev
        with tempfile.TemporaryDirectory(dir=ROOT) as tmp:
            t = Path(tmp)
            shutil.copy(ROOT / "salt", t / "salt")
            for name, value in [("snapshot", x), ("projects", p)]:
                (t / (name + ".json")).write_text(json.dumps(value), encoding="utf8")
            subprocess.run(
                [sys.executable, str(Path(__file__).with_name("build.py"))],
                env={**os.environ, "V2_HOME": tmp},
                check=True,
                capture_output=True,
            )
            old = os.environ["V2_HOME"]
            import model

            try:
                model.ROOT = t
                sessions, events, issues, catalog, cut, dups = load()
            finally:
                model.ROOT = ROOT
            if len({a["row"][0] for a in sessions}) != len(sessions) or any(
                a["row"][46] != "Redacted" for a in sessions
            ):
                raise ValueError("Integrity")
            c.execute(
                "insert into revisions values(?,?,?,?)",
                (rev, cutoff, len(sessions), len(events)),
            )
            for a in sessions:
                shadow(c, a["row"], serial(cut), rev)
            os.replace(t / "companion.xlsx", ROOT / (rev + ".xlsx"))
            activate(c, rev)
            c.execute(
                "insert into log values(?,?,?,?)",
                (start, rev, "VALIDATED", time.time() - start),
            )
            c.commit()
            return rev
    except Exception as exc:
        c.rollback()
        c.execute(
            "insert into log values(?,?,?,?)",
            (start, rev, "FAILED " + type(exc).__name__, time.time() - start),
        )
        c.commit()
        raise RuntimeError("Snapshot not promoted. See private log.") from None
    finally:
        c.close()


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("--refresh", action="store_true")
    parser.add_argument("--restore")
    args = parser.parse_args()
    if args.restore:
        with sql() as c:
            activate(c, args.restore)
    else:
        stage(args.refresh)
    print("Private revision ready")
