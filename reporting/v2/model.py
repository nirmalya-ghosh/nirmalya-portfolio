"""Read-only reconciliation. No source writer, mailer or production dependencies."""

from datetime import datetime, timezone, timedelta
import os, json, re, hashlib, hmac, secrets, statistics, collections
from pathlib import Path

ROOT = Path(os.environ["V2_HOME"])
IST = timezone(timedelta(hours=5, minutes=30))
NAMES = [
    "01 Dashboard",
    "02 Live Monitor",
    "03 Visitors",
    "04 Sessions",
    "05 Events",
    "06 Projects",
    "07 Resume",
    "08 Recruitment",
    "09 Acquisition",
    "10 Geography",
    "11 Technology",
    "12 Behaviour",
    "13 Funnel",
    "14 Retention",
    "15 Data Quality",
    "16 Daily Summary",
    "17 Filtered Data",
    "18 Settings",
]
HEAD = [
    "Session ID",
    "Visitor ID",
    "Date (IST)",
    "Timestamp (IST)",
    "Visitor Type",
    "Visit #",
    "Country",
    "Region / State",
    "Approx. City",
    "Time Zone",
    "Local Time",
    "Language",
    "Device Type",
    "OS",
    "Browser",
    "Screen",
    "Viewport",
    "Orientation",
    "DPR",
    "Color Mode",
    "Reduced Motion",
    "Touch",
    "Connection",
    "Cookies / PWA",
    "Source",
    "Medium",
    "Campaign",
    "Entry Page",
    "Exit Page",
    "Pages Visited",
    "Page Count",
    "Active Time (s)",
    "Session Duration (s)",
    "Max Scroll %",
    "Sections Viewed",
    "Projects Viewed",
    "Resume Opened",
    "Resume Downloaded",
    "GitHub Clicked",
    "Live Demo Clicked",
    "LinkedIn Clicked",
    "Email Copied",
    "Contact Sent",
    "Interest Score",
    "Interest Tier",
    "Actions Taken",
    "Device GPS (Consented)",
    "Timeline",
    "Traffic Class",
]
EXT = "Start IST|End IST|Last activity IST|State|Disposition|Reason|Duplicate status|Quality|Valid active s|Idle s|Engagement ratio|Unique routes|Projects|Actions|Conversion|First action s|Resume delay s|First source|Last source|Previous visit|Gap days|Referral|Finalised|Mail|Delivery IST|Sync|Last sync IST|Version|Review".split(
    "|"
)
WEIGHTS = [10, 5, 5, 15, 5, 10, 10, 10, 15, 10, 5]
MILESTONES = "60 active seconds|2 sections|Skills|2 projects|Research|Project GitHub|Demo|Preview|Download click|Copy or contact|Earlier visit".split(
    "|"
)
assert sum(WEIGHTS) == 100 and len(EXT) == 29


def get(name):
    return json.loads((ROOT / name).read_text(encoding="utf8"))


def key(kind, x):
    if not x:
        return ""
    return (
        kind
        + "-"
        + hmac.new(
            (ROOT / "salt").read_bytes(), str(x).encode(), hashlib.sha256
        ).hexdigest()[:16]
    )


def stamp(t):
    return datetime.fromisoformat(t.replace("Z", "+00:00")).astimezone(IST)


def serial(t):
    return (t - datetime(1899, 12, 30, tzinfo=IST)).total_seconds() / 86400


def clean(x):
    s = str(x or "").strip()
    return (
        s
        if re.fullmatch(r"[a-zA-Z0-9][\w .:/-]{0,60}", s)
        and not re.search(r"://|\d+\.\d+\.\d+\.\d+|[?@]", s)
        else "Unknown"
    )


def valid(x):
    return bool(re.fullmatch(r"[a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12}", str(x)))


def classify(s, v, classes, review=False):
    if (s == "VERIFY-SETUP-ROW") and (v == "testuser"):
        return "Test", "Excluded"
    if review:
        return "Owner", "Excluded"
    if s == "VERIFY-SETUP-ROW" or v == "testuser" or not valid(s):
        return "Unknown", "Review"
    known = set(filter(None, classes))
    if len(known) != 1:
        return "Unknown", "Review"
    c = known.pop()
    if c == "Visitor":
        return c, "Eligible"
    if c in (
        "Owner",
        "Bot",
        "Test",
        "Link Preview",
        "Monitoring",
        "Development",
        "Duplicate",
    ):
        return c, "Excluded"
    return (c if c in ("Likely Owner", "Suspected automation") else "Unknown"), "Review"


def project(path, catalog):
    if not path.startswith("/projects/"):
        return ""
    slug = path[10:]
    return slug if slug in catalog else ""


def ordered(seq, steps):
    last = -1
    out = []
    for step in steps:
        match = next((t for t, k in seq if t > last and k in step), None)
        if match is None:
            break
        out.append(match)
        last = match
    return out


def union(intervals):
    end = total = 0
    for a, b in sorted(intervals):
        total += max(0, b - max(a, end))
        end = max(end, b)
    return total


def load():
    if not (ROOT / "salt").exists():
        (ROOT / "salt").write_bytes(secrets.token_bytes(32))
    x = get("snapshot.json")
    if x["headers"] != HEAD:
        raise ValueError("Source schema drift. Retain last good report.")
    cut = stamp(x["cut"])
    catalog = {
        p["slug"]: (p["title"] if re.match(r"^[A-Za-z0-9]", p["title"]) else p["slug"])
        for p in get("projects.json")
        if re.fullmatch(r"[\w.-]+", p["slug"])
    }

    def path(p):
        return (
            p
            if p
            in (
                "/",
                "/research",
                "/writing",
                "/achievements",
                "/projects",
                "/recruiter",
                "/projects/stories",
            )
            or project(p, catalog)
            else "Other"
        )

    groups = collections.defaultdict(list)
    seen = {}
    conflicts = set()
    duplicates = 0
    for e in x["data"]:
        if e.get("event") in seen:
            duplicates += 1
            if e != seen[e["event"]]:
                conflicts.update((e["session"], seen[e["event"]]["session"]))
            continue
        if e.get("event"):
            seen[e["event"]] = e
        groups[e["session"]].append(e)
    modern = {s["id"]: s for s in x["modern"]}
    for sid, s in modern.items():
        groups[sid] = s["history"]
    sheets = collections.defaultdict(list)
    for i, r in enumerate(x["rows"]):
        if r:
            sheets[r[0] or "missing-" + str(i)].append(r)
    reviewed = {r["session"]: r["excluded"] for r in x["reviews"]}
    result = []
    facts = []
    issues = []
    for sid in sorted(groups.keys() | sheets.keys()):
        es = sorted(groups.get(sid, []), key=lambda e: stamp(e["at"]))
        rows = sheets.get(sid, [])
        r = rows[-1] if rows else [None] * 49
        m = modern.get(sid, {})
        first = es[0] if es else {}
        tech = next((e["tech"] for e in es if e.get("tech")), {})
        ids = {e["visitor"] for e in es if valid(e.get("visitor"))}
        v = key("B", next(iter(ids))) if len(ids) == 1 else ""
        s = key("S", sid)
        alerts = []
        cat, status = classify(
            sid,
            r[1],
            [r[48], m.get("category")] + [e.get("trafficClass") for e in es],
            reviewed.get(sid) or m.get("state") == "EXCLUDED",
        )
        if (
            sid in conflicts
            or len(ids) > 1
            or len(rows) > 1
            and any(i != r for i in rows)
        ):
            status = "Review"
            alerts.append("Conflicting evidence")
        if len(ids) == 1 and r[1] and not next(iter(ids)).startswith(str(r[1])):
            alerts.append("Short ID mismatch")
        try:
            start = (
                stamp(m.get("started") or first["at"])
                if es
                else datetime.strptime(
                    r[3].upper(), "%d %b %Y, %I:%M:%S %p IST"
                ).replace(tzinfo=IST)
                - timedelta(seconds=r[32] or 0)
            )
            end = (
                stamp(m.get("seen") or es[-1]["at"])
                if es
                else start + timedelta(seconds=r[32] or 0)
            )
            if end > cut or start > end:
                raise ValueError()
        except (ValueError, KeyError, TypeError):
            start = end = None
            alerts.append("Invalid time")
            status = "Review" if status != "Excluded" else status
        elapsed = round((end - start).total_seconds()) if start else None
        times = collections.Counter(m.get("totals", {}))
        clicks = []
        views = []
        seq = []
        events = []
        for e in es:
            if not m:
                times.update(e.get("times") or {})
            p = path(e["path"])
            slug = project(p, catalog)
            when = stamp(e["at"])
            acts = e.get("clicks", [])
            clicks.extend(acts)
            isview = e["kind"] in ("start", "page")
            if isview:
                views.append(p)
            for a in (["Project open" if slug else "Page"] if isview else []) + acts:
                seq.append((when.timestamp(), a))
            events.append(
                [
                    s,
                    key("E", e.get("event")),
                    serial(when),
                    e["kind"],
                    p,
                    slug,
                    ", ".join(clean(a) for a in acts),
                    sum(e.get("times", {}).values()) if not m else None,
                    "Server receipt",
                    status,
                    key("T", e.get("tab")),
                    key("P", e.get("pageView")),
                ]
            )
        active = sum(times.values()) if es else r[31]
        if active is not None and elapsed is not None and not 0 <= active <= elapsed:
            alerts.append("Clock mismatch")
        validated = (
            min(elapsed, max(0, active))
            if active is not None and elapsed is not None
            else None
        )
        depth = m.get("depth", max([e.get("depth", 0) for e in es], default=r[33]))
        if depth is not None and not 0 <= depth <= 100:
            alerts.append("Invalid depth")
            depth = None
        if depth and depth >= 90 and validated != None and validated < 10:
            alerts.append("Rapid scroll")
        if r[43] is not None and (
            not isinstance(r[43], (int, float)) or not 0 <= r[43] <= 100
        ):
            alerts.append("Score range")
        if not r[48] and not m:
            alerts.append("Legacy class absent")
        if not rows:
            alerts.append("DB only")
        if not es:
            alerts.append("Sheet only")
        if len(rows) > 1:
            alerts.append("Repeated sheet ID")
        if rows and es and (len(views) != r[30] or active != r[31]):
            alerts.append("Snapshot differs")
        if not v:
            alerts.append("Unresolved browser")
        if rows and any(
            isinstance(r[j], str) and r[j].lstrip().startswith(("=", "+", "-", "@"))
            for j in (5, 30, 31, 32, 33, 43)
        ):
            raise ValueError("Untrusted numeric field")
        if not es:
            views = [path(r[27] or "")]
        projects = {project(p, catalog) for p in views} - {""}
        source = clean(first.get("source") or r[24])
        medium = clean(first.get("medium") or r[25])
        campaign = clean(first.get("campaign") or r[26])
        if campaign == "Unknown":
            alerts.append("No campaign")
        country = clean(first.get("country") or r[6]).upper()
        country = {"INDIA": "IN", "UNITED STATES": "US"}.get(country, country)
        if len(country) != 2:
            country = "Unknown"
        base = [None] * 49
        base[:9] = [
            s,
            v,
            serial(start) // 1 if start else None,
            serial(start) if start else None,
            "Unknown",
            r[5],
            country,
            clean(first.get("region") or r[7]),
            "Suppressed",
        ]
        base[12:15] = [
            clean(first.get(k) or r[i])
            for i, k in enumerate(["device", "os", "browser"], 12)
        ]
        base[17] = clean(tech.get("orientation") or r[17])
        base[19:23] = [
            clean(tech.get(k) or r[i])
            for i, k in enumerate(
                ["colorScheme", "reducedMotion", "touch", "connection"], 19
            )
        ]
        base[24:30] = [
            source,
            medium,
            campaign,
            views[0] if views else "",
            views[-1] if views else "",
            " → ".join(views)[:2000],
        ]
        base[30:36] = [
            len(views) if es else r[30],
            active,
            elapsed,
            depth / 100 if depth != None else None,
            ", ".join(clean(k) if not k.startswith("/") else path(k) for k in times),
            ", ".join(sorted(projects)),
        ]
        for i, a in enumerate(
            [
                "Resume",
                "Download",
                "GitHub",
                "Live demo",
                "LinkedIn",
                "Copy email",
                "Contact sent",
            ],
            36,
        ):
            base[i] = (
                "Yes"
                if a in clicks or r[i] == "Yes"
                else "No" if es or r[i] == "No" else None
            )
        base[43:49] = [
            r[43],
            clean(r[44]) if r[44] else "",
            ", ".join(map(clean, clicks)),
            "Redacted",
            " → ".join(a for _, a in seq)[:2000],
            cat,
        ]
        final = m.get("state", "Legacy checkpoint" if es else "Sheet snapshot")
        tofirst = lambda kinds: next(
            (round(t - start.timestamp()) for t, a in seq if a in kinds and start), None
        )
        ext = [
            serial(start) if start else None,
            serial(end) if end else None,
            serial(end) if end else None,
            final,
            status,
            cat if status != "Eligible" else "",
            "Matched" if es and rows else "Single source",
            "",
            validated,
            elapsed - validated if validated != None else None,
            validated / elapsed if elapsed and validated != None else None,
            len(set(views)),
            len(projects),
            len(clicks) if es else None,
            "Contact" if base[42] == "Yes" else "",
            tofirst(clicks),
            tofirst(["Resume", "Download"]),
            source,
            source,
            None,
            None,
            None,
            "Yes" if final == "FINALISED" else "Unknown",
            "Unknown",
            None,
            "Observed" if rows else "Unknown",
            None,
            m.get("version", "Legacy"),
            status,
        ]
        facts.extend(events)
        result.append(
            dict(
                row=base + ext,
                seq=seq,
                times=times,
                alerts=alerts,
                projects=projects,
                clicks=clicks,
                city=clean(first.get("city") or r[8]),
                events=len(es),
            )
        )
    result.sort(key=lambda a: a["row"][49] or 0)
    prior = {}
    cities = collections.Counter(
        a["city"] for a in result if a["row"][53] == "Eligible"
    )
    for a in result:
        b = a["row"]
        v = b[1]
        prev = prior.get(v)
        if cities[a["city"]] >= 5:
            b[8] = a["city"]
        if v and b[53] == "Eligible":
            b[4] = "Returning" if prev else "First observed"
            if prev:
                b[68] = prev[49]
                b[69] = b[49] - prev[49]
                b[66] = prev[66]
            prior[v] = b
        if b[5] and b[5] > 1 and not prev:
            a["alerts"].append("Incomplete eligible history")
        b[56] = " · ".join(a["alerts"])
        for flag in a["alerts"]:
            issues.append(
                [b[0], flag, b[53], "Review" if flag != "No campaign" else "Info"]
            )
    return result, facts, issues, catalog, cut, duplicates
