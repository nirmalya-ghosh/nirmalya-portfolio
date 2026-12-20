from model import *
from openpyxl import Workbook, load_workbook
from openpyxl.styles import Font, PatternFill, Alignment
from openpyxl.utils import get_column_letter as col
from openpyxl.worksheet.datavalidation import DataValidation
from openpyxl.formatting.rule import ColorScaleRule, DataBarRule
from openpyxl.chart import (
    LineChart,
    BarChart,
    AreaChart,
    DoughnutChart,
    Reference,
    ScatterChart,
    Series,
)
import sys

records, events, issues, projects, cut, dups = load()
end = len(records) + 5
wb = Workbook()
wb.remove(wb.active)
ws = [None] + [wb.create_sheet(n) for n in NAMES]
navy, card, slate, cyan, white, muted, gold, green, purple, red = (
    "0B1120 111827 1E293B 38BDF8 F8FAFC 94A3B8 F59E0B 22C55E A78BFA EF4444".split()
)
dt = "dd mmm yyyy hh:mm"
date = "dd mmm yy"
percent = "0.0%"
dur = "[h]:mm:ss"


def ref(i):
    return "'" + NAMES[i - 1] + "'!"


def rg(i, c):
    return ref(i) + c + "6:" + c + str(end)


def cell(i, r, c, v, bg=None, fg=white, size=10, bold=False, fmt=None, width=1):
    w = ws[i]
    a = w.cell(r, c)
    if width > 1:
        w.merge_cells(start_row=r, start_column=c, end_row=r, end_column=c + width - 1)
    a.value = v
    a.fill = PatternFill("solid", fgColor=bg or (card if r % 2 else navy))
    a.font = Font(name="Arial", size=size, bold=bold, color=fg)
    a.alignment = Alignment(vertical="center", wrap_text=True, indent=1)
    if fmt:
        a.number_format = fmt
    return a


def row(i, r, values, header=False):
    for j, v in enumerate(values, 1):
        cell(
            i, r, j, v, slate if header else None, cyan if header else white, 10, header
        )
    ws[i].row_dimensions[r].height = 38 if header else 30


def band(i, r, label, n=7):
    cell(i, r, 1, label, slate, cyan, 11, True, width=n)
    ws[i].row_dimensions[r].height = 31


def inputs(i, r, c, v, options=None):
    cell(i, r, c, v, "16465D", white, 10, True)
    if options and len(",".join(options)) < 252:
        dv = DataValidation(
            type="list",
            formula1='"' + ",".join(options) + '"',
            allow_blank=False,
            showErrorMessage=True,
        )
        ws[i].add_data_validation(dv)
        dv.add(col(c) + str(r))


def table(i, caption, heads, widths=None):
    w = ws[i]
    n = len(heads)
    w.sheet_view.showGridLines = i in (4, 5, 17, 18)
    w.sheet_view.zoomScale = 80
    w.freeze_panes = "B6" if i != 1 else "A4"
    w.sheet_properties.tabColor = cyan if i < 8 else purple if i < 15 else gold
    for c in range(1, max(n, 10) + 1):
        w.column_dimensions[col(c)].width = (
            widths[c - 1] if widths and len(widths) >= c else 20
        )
    cell(
        i,
        1,
        1,
        "NIRMALYA GHOSH     /     ANALYTICS V2                                          "
        + w.title.upper(),
        navy,
        white,
        16,
        True,
        width=min(8, n),
    )
    cell(i, 2, 1, caption, card, muted, 10, width=min(8, n))
    w.row_dimensions[1].height = 43
    w.row_dimensions[2].height = 40
    cell(i, 3, 1, "Overview", slate, cyan)
    cell(i, 3, 2, "Settings", slate, cyan)
    cell(i, 3, 3, "Quality", slate, gold)
    if i != 1:
        row(i, 5, heads, True)


def ratio(n, d):
    return f'=IF(({d})>0,({n})/({d}),"—")'


def sumif(k, f="D"):
    return f"SUMIF({rg(17,f)},1,{rg(17,k)})"


def count(f="D"):
    return f"SUM({rg(17,f)})"


def ndiv(n, d):
    return n / d if d else None


def heat(i, area):
    ws[i].conditional_formatting.add(
        area,
        ColorScaleRule(
            start_type="min", start_color=slate, end_type="max", end_color="036290"
        ),
    )


def bars(i, area):
    ws[i].conditional_formatting.add(
        area, DataBarRule(start_type="num", start_value=0, end_type="max", color=cyan)
    )


def chart(i, kind, title, start, stop, label, first, last, pos, stack=False):
    w = ws[i]
    ch = kind()
    ch.title = title
    ch.width = 13.2
    ch.height = 7.1
    if kind == BarChart:
        ch.type = "col" if stack else "bar"
        if stack:
            ch.grouping = "stacked"
            ch.overlap = 100
    if kind == ScatterChart:
        ch.series.append(
            Series(
                Reference(w, min_col=first, min_row=start + 1, max_row=stop),
                Reference(w, min_col=label, min_row=start + 1, max_row=stop),
                title="Scroll",
            )
        )
    else:
        ch.add_data(
            Reference(w, min_col=first, max_col=last, min_row=start, max_row=stop),
            titles_from_data=True,
        )
        ch.set_categories(Reference(w, min_col=label, min_row=start + 1, max_row=stop))
    if first == last and kind != DoughnutChart:
        ch.legend = None
    w.add_chart(ch, pos)


table(
    18,
    "Blue cells are controls. Filters apply to the overview and scoped summaries. Source and review ledgers retain all evidence.",
    [
        "Filter",
        "Selection",
        "Model",
        "Value",
        "Milestone",
        "Weight",
        "Directory",
        "Definition",
    ],
    [23, 26, 23, 25, 32, 15, 26, 50],
)
periods = [
    "All time",
    "Today",
    "Yesterday",
    "Last 24 hours",
    "Last 7 days",
    "Last 30 days",
    "Last 90 days",
    "This month",
    "Previous month",
    "This year",
    "Custom",
]
filters = [
    "Period",
    "Country",
    "City",
    "Device",
    "Browser",
    "Source",
    "Project",
    "Campaign",
    "Interest tier",
    "Visitor type",
    "Class",
    "Population",
]


def choices(k):
    return ["All"] + sorted(set(str(a["row"][k]) for a in records if a["row"][k]))


tiers = ["Casual", "Exploring", "Engaged", "Highly interested", "High intent"]
for j, opts in enumerate(
    [
        periods,
        choices(6),
        choices(8),
        choices(12),
        choices(14),
        choices(24),
        ["All"]
        + sorted(
            set.union(
                set(["pransetu", "structure-x", "vitalis"]),
                *(a["projects"] for a in records),
            )
        ),
        choices(26),
        ["All"] + tiers,
        choices(4),
        choices(48),
        ["Eligible only", "Include unresolved"],
    ],
    6,
):
    cell(18, j, 1, filters[j - 6])
    inputs(18, j, 2, opts[0], opts)
for j, v in enumerate([serial(cut) // 1 - 6, serial(cut) // 1], 18):
    cell(18, j, 1, ["Custom start", "Through"][j - 18])
    inputs(18, j, 2, v)
    ws[18]["B" + str(j)].number_format = date
cell(18, 20, 1, "Bypass filters")
inputs(18, 20, 2, "No", ["No", "Yes"])
for j, (name, val) in enumerate(zip(MILESTONES, WEIGHTS), 6):
    cell(18, j, 5, name)
    inputs(18, j, 6, val)
cell(18, 17, 5, "Must total 100")
cell(18, 17, 6, "=SUM(F6:F16)", slate, gold)
for j, (label, v) in enumerate(
    [
        ("As of IST", serial(cut)),
        ("Timezone", "Asia/Kolkata"),
        ("Min. sample", 20),
        ("Section seconds", 3),
        ("Freshness hours", 24),
        ("Score version", "V2.1 · partial"),
        (
            "Start",
            '=IF(B20="Yes",0,CHOOSE(MATCH(B6,{"'
            + '","'.join(periods)
            + '"},0),0,INT(D6),INT(D6)-1,D6-1,INT(D6)-6,INT(D6)-29,INT(D6)-89,DATE(YEAR(D6),MONTH(D6),1),DATE(YEAR(D6),MONTH(D6)-1,1),DATE(YEAR(D6),1,1),B18))',
        ),
        (
            "Exclusive end",
            '=IF(B20="Yes",D6,IF(B6="Yesterday",INT(D6),IF(B6="Previous month",DATE(YEAR(D6),MONTH(D6),1),IF(B6="Custom",MIN(B19+1,D6),D6))))',
        ),
        ("Prior start", "=IF(D12=0,0,D12-(D13-D12))"),
        ("Comparison", "Equal duration"),
        ("Refresh", "Manual snapshot"),
        ("Genuine minimum", 61),
        ("Data lag h", "=MAX(0,(NOW()-D6)*24)"),
    ],
    6,
):
    cell(18, j, 3, label)
    cell(
        18,
        j,
        4,
        v,
        "16465D" if j in [8, 9, 10] else card,
        fmt=dt if j in (6, 12, 13, 14) else None,
    )
for i, n in enumerate(NAMES, 6):
    cell(18, i, 7, n, slate, cyan)
for i, t in enumerate(
    [
        "Each visitor is one resolved browser.",
        "Previous means an earlier eligible session.",
        "No reliable CTA impressions. CTR unavailable.",
        "Session cohorts use start, in IST.",
        "One contribution per milestone.",
        "Missing evidence yields a partial score.",
        "Well-measured sections require dwell.",
        "A click does not establish file delivery.",
        "Review rows stay separate by default.",
        "Raw evidence is outside filter scope.",
        "Unclassified traffic is not fake.",
        "Source time is receipt time.",
        "Legacy checkpoints do not prove departure.",
        "Reset bypasses filters without deleting them.",
        "Daily distinct counts are not additive.",
        "Click share uses sessions as denominator.",
        "Review evidence before any exclusion.",
        "No external messages or automatic AI.",
    ],
    6,
):
    cell(18, i, 8, t)
table(
    4,
    "Canonical ledger • 49 legacy positions plus extensions. Blank means unavailable. Location links omitted. Duration fields are seconds.",
    HEAD + EXT + [*MILESTONES, "Partial V2", "Band"],
    [26, 26, 17, 24],
)
st = ref(18)
ss = ref(4)
for r, a in enumerate(records, 6):
    b = a["row"]
    t = a["times"]
    c = a["clicks"]
    evidence = [
        f"=--(BF{r}>=60)" if b[57] != None else None,
        "=--(("
        + "+".join(
            f"({v}>={st}D9)"
            for k, v in t.items()
            if not k.startswith("/") and k != "Other"
        )
        + "+0)>=2)",
        f'=--({t.get("skills",0)}>={st}D9)',
        int(len(a["projects"]) >= 2),
        int("/research" in b[29].split(" → ")),
        None,
        int("Live demo" in c),
        int(b[36] == "Yes"),
        int(b[37] == "Yes"),
        int("Contact opened" in c),
        int(bool(b[68])),
    ]
    score = (
        "=IF("
        + st
        + "F17=100,"
        + "+".join(f"N({col(j)}{r})*{st}F{j-73}" for j in range(79, 90))
        + ',"Check weights")'
    )
    row(
        4,
        r,
        b
        + evidence
        + [
            score,
            f'=IF(ISNUMBER(CL{r}),LOOKUP(CL{r},{{0,21,41,61,81}},{{"Casual","Exploring","Engaged","Highly interested","High intent"}}),"Unknown")',
        ],
    )
    for k in ("D", "AX", "AY", "AZ", "BQ"):
        ws[4][k + str(r)].number_format = dt
    ws[4]["C" + str(r)].number_format = date
    for k in ("AH", "BH"):
        ws[4][k + str(r)].number_format = percent
ws[4].auto_filter.ref = f"A5:CM{end}"
table(
    17,
    "One row per canonical session • D and E indicate current and comparison membership. Aggregate this table using membership flags.",
    "Session|Browser|Start|In scope|Prior|Unique|Prior unique|Return|Returning ID|Prior return ID|Views|Active s|V2 score|61+|Download|Contact|Project|GitHub|Known country|International|Completed|Short|Depth|Copy|LinkedIn|Demo|Preview|Source|Day|Device|Country|Browser|Campaign|City|Medium|Tier|Hour|Weekday|Class|Entry|Elapsed s|State|Measurable|Prior visit|Path list|Match|Disposition".split(
        "|"
    ),
)
for r, a in enumerate(records, 6):
    s = lambda k: ss + k + str(r)

    def test(k, v):
        return f'OR({st}B{k}="All",{st}B{k}={s(v)})'

    conditions = [
        test(k, v)
        for k, v in [
            (7, "G"),
            (8, "I"),
            (9, "M"),
            (10, "O"),
            (11, "Y"),
            (13, "AA"),
            (14, "CM"),
            (15, "E"),
            (16, "AW"),
        ]
    ]
    conditions.append(
        f'OR({st}B12="All",ISNUMBER(FIND(","&{st}B12&",",","&SUBSTITUTE({s("AJ")},", ",",")&",")))'
    )
    match = (
        f'=--AND(OR(BA{r}="Eligible",AND(BA{r}="Review",{st}B17="Include unresolved",{st}B20="No")),OR({st}B20="Yes",AND('
        + ",".join(conditions)
        + ")))"
    )
    unique = (
        lambda k, ret: f'=--AND(B{r}<>"",{k}{r}=1,COUNTIFS(B$6:B{r},B{r},{k}$6:{k}{r},1'
        + (f",H$6:H{r},1)=1,H{r}=1)" if ret else ")=1)")
    )
    flag = lambda k: f'=--({s(k)}="Yes")'
    vals = [
        "=" + s("A"),
        a["row"][1],
        a["row"][49],
        f"=--AND(AT{r}=1,C{r}>={st}D12,C{r}<{st}D13)",
        f"=--AND(AT{r}=1,C{r}>={st}D14,C{r}<{st}D12)",
        unique("D", False),
        unique("E", False),
        f'=--({s("E")}="Returning")',
        unique("D", True),
        unique("E", True),
        "=" + s("AE"),
        a["row"][57],
        "=" + s("CL"),
        f"=--AND(ISNUMBER(M{r}),M{r}>={st}D17)",
        flag("AL"),
        flag("AQ"),
        f'=--({s("BJ")}>0)',
        flag("AM"),
        f'=--(AE{r}<>"Unknown")',
        f'=--AND(S{r}=1,AE{r}<>"IN")',
        f'=--AND(AP{r}="FINALISED",ISNUMBER(L{r}))',
        f"=--AND(U{r}=1,L{r}<15)",
        a["row"][33],
        flag("AP"),
        flag("AO"),
        flag("AN"),
        flag("AK"),
        "=" + s("Y"),
        f"=INT(C{r})",
        "=" + s("M"),
        "=" + s("G"),
        "=" + s("O"),
        "=" + s("AA"),
        "=" + s("I"),
        "=" + s("Z"),
        "=" + s("CM"),
        f"=HOUR(C{r})",
        f"=WEEKDAY(C{r},2)",
        "=" + s("AW"),
        "=" + s("AB"),
        a["row"][32],
        "=" + s("BA"),
        f"=--ISNUMBER(L{r})",
        "=" + s("E"),
        "=" + s("AJ"),
        match,
        "=" + s("BB"),
    ]
    vals[-2] = vals[-2].replace("BA" + str(r), "AU" + str(r))
    row(17, r, vals)
    ws[17]["C" + str(r)].number_format = dt
table(
    1,
    "Private companion   /   India Standard Time   /   Use Settings to change the reporting window or reset filters.",
    [""] * 8,
    [20] * 8,
)
ws[1].freeze_panes = "A4"
cell(1, 3, 4, f'={st}B6&"   ·   "&{st}B17', slate, white, width=3)
cell(
    1,
    3,
    7,
    f'=IF({st}D18>{st}D10,"STALE  ·  refresh due","Snapshot")',
    slate,
    gold,
    width=2,
)
band(1, 4, "", 8)
ws[1][
    "A4"
] = f'="As of "&TEXT({st}D6,"dd mmm yyyy hh:mm")&" IST     /     "&{count()}&" in scope     /     "&COUNTIF({rg(17,"AU")},"Review")&" pending review     /     "&COUNTIF({rg(17,"AU")},"Excluded")&" excluded"'
cards = [
    ("Recognised browsers", "F", None),
    ("Sessions", "D", None),
    ("Page views", "K", None),
    ("Returning visitors", "I", "F"),
    ("Average active time", "L", "AQ"),
    ("High interest · 61+", "N", None),
    ("Download sessions", "O", None),
    ("Enquiry sessions", "P", None),
    ("Project visits", "Q", "D"),
    ("GitHub CTR", None, None),
    ("International", "T", "S"),
    ("Short sessions", "V", "U"),
]
for j, (name, k, den) in enumerate(cards):
    r = 6 + 4 * (j // 4)
    c = 1 + j % 4 * 2
    cell(1, r, c, name, slate, cyan if j != 5 else purple, 11, True, width=2)
    fmt = dur if j == 4 else percent if den else "0"

    def value(f):
        if not k:
            return "—"
        num = sumif(k, f) if k != "D" else count(f)
        if den:
            return ratio(
                num + ("/86400" if j == 4 else ""),
                sumif(den, f) if den != "D" else count(f),
            )
        return "=" + num

    cell(1, r + 1, c, value("D"), card, white, 19, True, fmt, 2)
    ws[1].row_dimensions[r + 1].height = 39
    cell(1, r + 2, c, value("E") if k else "No impressions", card, muted, 9, False, fmt)
    cur = col(c) + str(r + 1)
    pr = col(c) + str(r + 2)
    delta = f'=IF(AND(ISNUMBER({cur}),ISNUMBER({pr}),{pr}>0),TEXT(({cur}-{pr})*{86400 if j==4 else 100 if den else 1},"+0.0;-0.0;0")&"{("s" if j==4 else " pp" if den else "")} · "&TEXT({cur}/{pr}-1,"+0%;-0%;0%"),"No baseline")'
    cell(1, r + 2, c + 1, delta if k else "Unavailable", card, muted, 9)
    ws[1].row_dimensions[r + 2].height = 30
band(
    1,
    18,
    "Below each value    /    Previous period     •     Change and relative change     /     — means insufficient coverage",
    8,
)
band(1, 19, "", 8)
ws[1][
    "A19"
] = f'=IF({count()}<{st}D8,"Small sample   /   Read counts only. No ranking or causal claims.","Check coverage before comparing periods.")'
row(
    1,
    20,
    [
        "Pages / visit",
        "GitHub share",
        "LinkedIn",
        "Demo",
        "Copy signal",
        "Unknown geo",
        "Preview",
        "Returning visits",
    ],
    True,
)
row(
    1,
    21,
    [
        ratio(sumif("K"), count()),
        ratio(sumif("R"), count()),
        "=" + sumif("Y"),
        "=" + sumif("Z"),
        "=" + sumif("X"),
        ratio(count() + "-" + sumif("S"), count()),
        "=" + sumif("AA"),
        ratio(sumif("H"), count()),
    ],
)
for k in "BFH":
    ws[1][k + "21"].number_format = percent
band(1, 36, "Current window   /   Activity, projects and conversion signals", 8)
row(
    1,
    37,
    [
        "Project visits",
        "61+ returning",
        "Contacts",
        "Downloads",
        "Source events",
        "Review",
        "Excluded",
        "No browser ID",
    ],
    True,
)
row(
    1,
    38,
    [
        "=" + sumif("Q"),
        f'=SUMIFS({rg(17,"N")},{rg(17,"D")},1,{rg(17,"H")},1)',
        "=" + sumif("P"),
        "=" + sumif("O"),
        len(events),
        f'=COUNTIF({rg(17,"AU")},"Review")',
        f'=COUNTIF({rg(17,"AU")},"Excluded")',
        f'=COUNTIFS({rg(17,"D")},1,{rg(17,"B")},"")',
    ],
)
band(
    1,
    40,
    "Seven-day review   /   Fixed IST window ending at the snapshot. Independent of the dashboard filters.",
    8,
)
weekly = [
    a
    for a in records
    if a["row"][53] == "Eligible" and serial(cut) - 7 <= a["row"][49] < serial(cut)
]
previous = [
    a
    for a in records
    if a["row"][53] == "Eligible" and serial(cut) - 14 <= a["row"][49] < serial(cut) - 7
]
for i, line in enumerate(
    [
        f"{len(weekly)} eligible sessions in the last 168 hours and {len(previous)} in the previous 168 hours. "
        + ("No baseline." if not previous else "Compare coverage first."),
        f'{sum(bool(a["projects"]) for a in weekly)} of {len(weekly)} opened project details. {sum(a["row"][37]=="Yes" for a in weekly)} sessions recorded a download click.',
        f'{sum(a["row"][42]=="Yes" for a in weekly)} of {len(weekly)} recorded an enquiry. {sum(a["row"][4]=="Returning" for a in weekly)} had a verified previous visit.',
        f'{sum("Rapid scroll" in a["alerts"] for a in weekly)} of {len(weekly)} had high scroll in under ten active seconds. Check restored position before drawing conclusions.',
        f'{sum(a["row"][26]!="Unknown" for a in weekly)} of {len(weekly)} have campaign labels. Insufficient evidence for employer attribution, spikes or posting-time recommendations.',
        "Next check   /   Confirm classification coverage and instrument CTA exposure before interpreting a rate.",
    ],
    41,
):
    cell(1, i, 1, line, card, white, 10, width=8)
    ws[1].row_dimensions[i].height = 32
table(
    5,
    "Receipt time is not exact click time. Events are deltas. The last column follows the selected session window.",
    [
        "Session",
        "Event",
        "Observed IST",
        "Kind",
        "Route",
        "Project",
        "Action",
        "Active delta s",
        "Clock",
        "Disposition",
        "Tab",
        "View",
        "In scope",
    ],
    [26, 26, 24, 17, 34, 23, 26],
)


def lookup(r):
    return f'=SUMIF({rg(17,"A")},A{r},{rg(17,"D")})'


for r, e in enumerate(sorted(events, key=lambda x: x[2]), 6):
    row(5, r, e + [lookup(r)])
    ws[5]["C" + str(r)].number_format = dt
ws[5].auto_filter.ref = f"A5:M{5+len(events)}"
table(
    2,
    "Recently observed only. Historical checkpoints cannot confirm current activity. Use In scope = 1 for the dashboard population.",
    [
        "Session",
        "Last observation",
        "Last path",
        "Region",
        "Source",
        "Device",
        "Active s",
        "Projects",
        "State",
        "In scope",
    ],
    [26, 24, 30],
)
for r, a in enumerate(reversed(records), 6):
    b = a["row"]
    row(2, r, [b[j] for j in [0, 51, 28, 7, 24, 12, 57, 35, 52]] + [lookup(r)])
    ws[2]["B" + str(r)].number_format = dt
table(
    3,
    "Resolved browsers only. Identity does not follow people across devices. First and last dates refer to full recorded history.",
    [
        "Browser",
        "First observed",
        "Last observed",
        "Sessions",
        "Active s",
        "Average s",
        "Pages",
        "Download visits",
        "GitHub visits",
        "Contacts",
        "First source",
        "Last source",
        "Days since",
        "Review rows",
    ],
    [27, 24, 24],
)


def seg(code, criterion, key="D"):
    return f'SUMIFS({rg(17,key)},{rg(17,"D")},1,{rg(17,code)},{criterion})'


browsers = sorted({a["row"][1] for a in records if a["row"][1]})
for r, v in enumerate(browsers, 6):
    a = [x["row"] for x in records if x["row"][1] == v]
    row(
        3,
        r,
        [
            v,
            a[0][49],
            a[-1][51],
            "=" + seg("B", f"A{r}"),
            "=" + seg("B", f"A{r}", "L"),
            ratio(f"E{r}", f"D{r}"),
            *["=" + seg("B", f"A{r}", k) for k in ["K", "O", "R", "P"]],
            a[0][24],
            a[-1][24],
            int(serial(cut) - a[-1][51]),
            sum(b[53] == "Review" for b in a),
        ],
    )
    for k in "BC":
        ws[3][k + str(r)].number_format = dt


def scoped(indices):
    return "=" + "+".join(ref(17) + "D" + str(i) for i in indices) if indices else 0


table(
    6,
    "Only exact project paths count. Missing impressions, CTA identity and media events prevent CTR and ranking. Dwell is route-specific.",
    [
        "Project",
        "Slug",
        "Detail sessions",
        "Opens",
        "Known dwell s",
        "Later preview",
        "Later download",
        "Later enquiry",
        "CTA exposures",
        "Repository CTR",
        "Sample",
    ],
    [34, 34],
)
ordered_projects = sorted(
    projects, key=lambda x: (x not in ("structure-x", "pransetu", "vitalis"), x)
)
for r, p in enumerate(ordered_projects, 6):
    linked = [(i, a) for i, a in enumerate(records, 6) if p in a["projects"]]
    opens = []
    dwell = []
    after = [[], [], []]
    for i, a in linked:
        path = "/projects/" + p
        opens.extend([i] * a["row"][29].split(" → ").count(path))
        if path in a["times"]:
            dwell.append(f'{ref(17)}D{i}*{a["times"][path]}')
        trail = [e for e in events if e[0] == a["row"][0]]
        for t, action in enumerate(["Resume", "Download", "Contact sent"]):
            for e in trail:
                if action not in e[6].split(", "):
                    continue
                eligible = [
                    x
                    for x in trail
                    if x[3] in ("start", "page") and x[5] and x[2] < e[2]
                ]
                if eligible and eligible[-1][5] == p:
                    after[t].append(i)
                    break
    row(
        6,
        r,
        [
            projects[p],
            p,
            scoped(i for i, a in linked) if linked else 0,
            scoped(opens),
            "=" + "+".join(dwell) if dwell else "—",
            *[scoped(i) for i in after],
            "—",
            "—",
            f'=IF(C{r}<{st}D8,"Small sample","Review")',
        ],
    )
bars(6, "C6:C" + str(len(projects) + 5))
table(
    7,
    "Preview and download are separate actions. Responses, PDF reading, CTA exposure and file version were not observed.",
    [
        "Session",
        "Preview",
        "Download click",
        "First action s",
        "Source",
        "Device",
        "Country",
        "Subsequent contact",
        "In scope",
        "Response",
    ],
    [26],
)
table(
    8,
    "Partial score V2.1. Each milestone contributes at most once. Sessions at or above 61 signal interest only.",
    [
        "Session",
        "Points",
        "Tier",
        "Earlier ≤48h",
        "Project breadth",
        "Research",
        "Campaign",
        "Resume delay s",
        "In scope",
        "Evidence",
    ],
    [26, 14, 22, 16, 17, 18, 24, 18, 14, 44],
)
table(
    12,
    "Visible dwell is limited to measured sections. A high depth in a short visit is a review signal. Scroll origin is unavailable.",
    [
        "Session",
        "Entry",
        "Exit",
        "Active s",
        "Elapsed s",
        "Idle s",
        "Depth",
        "First action s",
        "Projects",
        "Flag",
        "In scope",
        "Scoped active",
        "Scoped depth",
    ],
    [26, 28, 28],
)
table(
    13,
    "Strict ordering uses later receipt times within one session. A tie without a sequence never advances a step.",
    [
        "Stage",
        "Sessions",
        "Start share",
        "Step rate",
        "Drop-off",
        "Median gap s",
        "Evidence",
    ],
    [42],
)
paths = [
    [["Project open"], ["Project GitHub", "Project demo"]],
    [["Project open"], ["Resume"], ["Download"]],
    [["Resume", "Download"], ["Contact opened"], ["Contact sent"]],
    [["Contact opened"], ["Contact sent"]],
]
table(
    14,
    "Exact IST return days. First eligible observation is a lower bound. Immature dates show —. First visit history may be incomplete.",
    [
        "Browser",
        "First eligible",
        "Sessions",
        "48h repeat",
        "Day 1",
        "Day 7",
        "Day 30",
        "Observed gap d",
        "History",
    ],
    [26, 24],
)
for r, a in enumerate(records, 6):
    b = a["row"]
    row(
        7,
        r,
        [
            b[0],
            b[36],
            b[37],
            b[65],
            b[24],
            b[12],
            b[6],
            "Yes" if len(ordered(a["seq"], paths[2][:2])) == 2 else "Unverified",
            lookup(r),
            "—",
        ],
    )
    row(
        8,
        r,
        [
            b[0],
            f"={ss}CL{r}",
            f"={ss}CM{r}",
            "Yes" if b[69] and b[69] <= 2 else "—",
            b[61],
            int("/research" in b[29]),
            b[26],
            b[65],
            lookup(r),
            ", ".join(a["clicks"]) or "Partial section coverage",
        ],
    )
    row(
        12,
        r,
        [
            b[0],
            b[27],
            b[28],
            b[57],
            b[32],
            b[58],
            b[33],
            b[64],
            b[61],
            "Review" if "Rapid scroll" in a["alerts"] else "",
            lookup(r),
            f'=IF(K{r}=1,D{r},"")',
            f'=IF(K{r}=1,G{r},"")',
        ],
    )
    ws[12]["G" + str(r)].number_format = percent
for r, v in enumerate(browsers, 6):
    pop = [a["row"] for a in records if a["row"][1] == v and a["row"][53] == "Eligible"]
    vals = [v, None, f"={ref(3)}D{r}"]
    if pop:
        d = pop[0][49]
        gaps = [b[49] - d for b in pop[1:]]
        days = [int(b[49]) - int(d) for b in pop[1:]]
        vals[1] = d
        vals += (
            [int(any(g <= 2 for g in gaps)) if serial(cut) >= d + 2 else "—"]
            + [
                int(k in days) if int(serial(cut)) > int(d) + k else "—"
                for k in [1, 7, 30]
            ]
            + [
                min(gaps) if gaps else None,
                "Partial" if pop[0][5] and pop[0][5] > 1 else "Observed",
            ]
        )
    row(14, r, vals)
    ws[14]["B" + str(r)].number_format = dt
for j, steps in enumerate(paths):
    r = 6 + j * 6
    band(
        13,
        r,
        [
            "Project to repository or demo",
            "Project to preview to download",
            "Resume to contact to enquiry",
            "Contact to enquiry",
        ][j],
    )
    row(
        13,
        r + 1,
        [
            "Eligible session",
            "=" + count(),
            ratio(f"B{r+1}", f"B{r+1}"),
            "—",
            "—",
            "—",
            "Start",
        ],
    )
    for step, names in enumerate(steps, 1):
        validrows = []
        gaps = []
        for i, a in enumerate(records, 6):
            order = ordered(a["seq"], steps)
            if len(order) >= step:
                validrows.append(i)
                if step > 1 and a["row"][53] == "Eligible":
                    gaps.append(order[step - 1] - order[step - 2])
        k = r + 1 + step
        unknown = "Project GitHub" in names
        row(
            13,
            k,
            [
                " / ".join(names),
                "—" if unknown else scoped(validrows),
                ratio("N(B" + str(k) + ")", f"B{r+1}") if not unknown else "—",
                ratio(f"B{k}", f"B{k-1}") if not unknown else "—",
                f"=B{k-1}-B{k}" if not unknown else "—",
                statistics.median(gaps) if gaps else "—",
                "No CTA identity" if unknown else "Strict",
            ],
        )
        for z in "CD":
            ws[13][z + str(k)].number_format = percent
bars(13, "B7:B28")
table(
    9,
    "Source, medium and campaign must all match. An application link visit cannot verify the visitor's employer.",
    [
        "Source",
        "Medium",
        "Campaign",
        "Sessions",
        "Active s",
        "Downloads",
        "Contacts",
        "Returning",
    ],
    [25, 25, 27, 20, 18, 20, 20, 20, 24, 25],
)
dims = sorted(set(tuple(a["row"][24:27]) for a in records))


def campaign(r, k):
    return f'=SUMIFS({rg(17,k)},{rg(17,"D")},1,{rg(17,"AB")},A{r},{rg(17,"AI")},B{r},{rg(17,"AG")},C{r})'


for r, triple in enumerate(dims, 6):
    row(9, r, list(triple) + [campaign(r, k) for k in ["D", "L", "O", "P", "H"]])
base = max(15, 7 + len(dims))
band(
    9,
    base,
    "Private application register   /   Enter lowercase codes only. Do not put personal information into parameters.",
    8,
)
row(
    9,
    base + 1,
    [
        "Source",
        "Medium",
        "Campaign",
        "Application ID",
        "Company",
        "Role",
        "Posting HTTPS",
        "Applied",
        "Generated link",
        "Sessions",
        "Repeat",
        "Active s",
        "Downloads",
        "Contacts",
        "Status",
        "Interview",
        "Follow-up",
        "Private notes",
    ],
    True,
)
for r in range(base + 2, base + 22):
    for c in [1, 2, 3, 5, 6, 7, 8, 15, 16, 17, 18]:
        inputs(9, r, c, None)
    cell(9, r, 4, "APP-%03d" % (r - base - 1))
    if r < base + 7:
        ws[9]["E" + str(r)] = ["Google", "Microsoft", "Amazon", "Adobe", "Atlassian"][
            r - base - 2
        ]
    cell(
        9,
        r,
        9,
        f'=IF(COUNTA(A{r}:C{r})<3,"",IF(AND(ISERROR(SEARCH("&",A{r}&B{r}&C{r})),ISERROR(SEARCH(" ",A{r}&B{r}&C{r}))),"https://nirmalya-portfolio.vercel.app/?utm_source="&A{r}&"&utm_medium="&B{r}&"&utm_campaign="&C{r},"Check codes"))',
    )
    for j, k in enumerate(["D", "H", "L", "O", "P"], 10):
        cell(9, r, j, f'=IF(I{r}="","",' + campaign(r, k)[1:] + ")")
    for k in "HQ":
        ws[9][k + str(r)].number_format = date


def segments(i, caption, defs):
    table(
        i,
        caption,
        [
            "Segment",
            "Value",
            "Sessions",
            "Active s",
            "Average s",
            "Downloads",
            "Enquiries",
            "Share",
        ],
        [23, 25],
    )
    rr = 6
    bounds = {}
    for name, k, idx in defs:
        labels = sorted(set((a["row"][idx] or "Unknown") for a in records))
        bounds[k] = (rr, rr + len(labels) - 1)
        for label in labels:
            b = f"B{rr}"
            row(
                i,
                rr,
                [
                    name,
                    label,
                    "=" + seg(k, b),
                    "=" + seg(k, b, "L"),
                    ratio(f"D{rr}", f"C{rr}"),
                    "=" + seg(k, b, "O"),
                    "=" + seg(k, b, "P"),
                    ratio(f"C{rr}", count()),
                ],
            )
            ws[i]["H" + str(rr)].number_format = percent
            rr += 1
    bars(i, "C6:C" + str(rr - 1))
    return bounds


geo = segments(
    10,
    "Estimated geography. Country codes only for small samples. Unknown locations stay in the denominator for share.",
    [("Country", "AE", 6), ("City", "AH", 8)],
)
tech = segments(
    11,
    "Each category is independent. Device capabilities have incomplete historical coverage.",
    [("Device", "AD", 12), ("Browser", "AF", 14)],
)
for j, (name, index) in enumerate(
    [
        ("Operating system", 13),
        ("Orientation", 17),
        ("Colour mode", 19),
        ("Reduced motion", 20),
        ("Touch", 21),
        ("Connection", 22),
    ]
):
    for label in sorted(set(a["row"][index] for a in records)):
        ids = [i for i, a in enumerate(records, 6) if a["row"][index] == label]
        row(11, ws[11].max_row + 1, [name, label, scoped(ids)])
table(
    15,
    "All evidence • independent of dashboard filters. No source edits. Review notes are private and do not change source classifications.",
    [
        "Session",
        "Condition",
        "Disposition",
        "Severity",
        "Reviewer",
        "Decision",
        "Effective IST",
        "Reason / evidence",
        "Undo reference",
    ],
    [26, 32, 20, 18, 21, 24, 22, 35, 25],
)
for r, issue in enumerate(issues, 6):
    row(15, r, issue)
    for j in range(5, 10):
        inputs(15, r, j, None)
for r, (name, val) in enumerate(
    [
        ("Sheet rows", len(get("snapshot.json")["rows"])),
        ("Database sessions", sum(a["events"] > 0 for a in records)),
        ("Matched", sum(a["row"][55] == "Matched" for a in records)),
        ("Canonical", len(records)),
        ("Eligible", sum(a["row"][53] == "Eligible" for a in records)),
        ("Review", sum(a["row"][53] == "Review" for a in records)),
        ("Excluded", sum(a["row"][53] == "Excluded" for a in records)),
        ("Event receipts", len(events)),
        ("Exact retries", dups),
        ("Unresolved browser", sum(not a["row"][1] for a in records)),
    ],
    5,
):
    cell(15, r, 11, name, slate, cyan)
    cell(15, r, 12, val)
table(
    16,
    "IST start-date cohorts. Daily browsers are distinct within the day. Use Dashboard for period-wide unique counts.",
    [
        "Date",
        "Sessions",
        "Browsers",
        "First",
        "Return",
        "Unknown",
        "Views",
        "Active s",
        "Measured",
        "Downloads",
        "Enquiries",
        "Excluded",
        "Review",
        "61+",
        "Click share",
        "Source",
    ],
    [19],
)
lo = (
    int(min(a["row"][49] for a in records if a["row"][49]))
    if records
    else int(serial(cut))
)
days = list(range(lo, int(serial(cut)) + 1))
for r, day in enumerate(days, 6):

    def by(k):
        return "=" + seg("AC", f"A{r}", k)

    def disp(label):
        return f'=COUNTIFS({rg(17,"AC")},A{r},{rg(17,"AU")},"{label}")'

    uniq = {
        a["row"][1] for a in records if a["row"][1] and int(a["row"][49] or 0) == day
    }
    uniqf = (
        "="
        + "+".join(
            f'--(SUMIFS({rg(17,"D")},{rg(17,"AC")},A{r},{rg(17,"B")},"{v}")>0)'
            for v in uniq
        )
        if uniq
        else 0
    )
    row(
        16,
        r,
        [
            day,
            by("D"),
            uniqf,
            f"=B{r}-E{r}-F{r}",
            by("H"),
            f'=SUMIFS({rg(17,"D")},{rg(17,"AC")},A{r},{rg(17,"AR")},"Unknown")',
            *[by(k) for k in ["K", "L", "AQ", "O", "P"]],
            disp("Excluded"),
            disp("Review"),
            by("N"),
            ratio(f"J{r}", f"B{r}"),
            "IST",
        ],
    )
    ws[16]["A" + str(r)].number_format = date
    ws[16]["O" + str(r)].number_format = percent
last = 5 + len(days)
for k, t in [(1, "Daily sessions"), (2, "Recognised browsers")]:
    start = 49 if k == 1 else 49
    cell(1, start, (k - 1) * 4 + 1, "Day", slate, cyan)
    cell(1, start, (k - 1) * 4 + 2, t, slate, cyan)
    for rr in range(6, last + 1):
        cell(1, start + rr - 5, (k - 1) * 4 + 1, f'=TEXT({ref(16)}A{rr},"dd mmm")')
        cell(1, start + rr - 5, (k - 1) * 4 + 2, f"={ref(16)}{col(k+1)}{rr}")
    chart(
        1,
        LineChart if k == 1 else AreaChart,
        t,
        start,
        start + len(days),
        (k - 1) * 4 + 1,
        (k - 1) * 4 + 2,
        (k - 1) * 4 + 2,
        "A23" if k == 1 else "E23",
    )
chart(16, LineChart, "Download sessions vs measured", 5, last, 1, 9, 10, "A16")
chart(16, BarChart, "Exclusions and review", 5, last, 1, 12, 13, "F16", True)
chart(
    9, BarChart, "Sessions by campaign", 5, len(dims) + 5, 3, 4, 4, "A" + str(base + 24)
)
chart(9, BarChart, "Campaign actions", 5, len(dims) + 5, 3, 6, 7, "F" + str(base + 24))
chart(11, DoughnutChart, "Device mix", 5, tech["AD"][1], 2, 3, 3, "J5")
chart(11, BarChart, "Browsers", tech["AF"][0] - 1, tech["AF"][1], 2, 3, 3, "J19")
chart(12, ScatterChart, "Active seconds vs depth", 5, end, 12, 13, 13, "O5")
chart(6, BarChart, "Project visits", 5, min(15, len(projects) + 5), 1, 3, 3, "M5")
row(2, end + 3, ["Visitor type", "Sessions"], True)
for j, k in enumerate(["First observed", "Returning", "Unknown"], end + 4):
    row(2, j, [k, "=" + seg("AR", f"A{j}")])
chart(2, DoughnutChart, "Visit history", end + 3, end + 6, 1, 2, 2, "D" + str(end + 3))
row(12, end + 3, ["Duration", "Sessions"], True)
for j, (l, h) in enumerate([(0, 15), (15, 60), (60, 180), (180, 10000000)], end + 4):
    row(
        12,
        j,
        [
            f"{l}s +" if l == 180 else f"{l}–{h-1}s",
            f'=COUNTIFS({rg(17,"D")},1,{rg(17,"L")},">={l}",{rg(17,"L")},"<{h}")',
        ],
    )
bars(12, f"B{end+4}:B{end+7}")
row(8, end + 3, ["IST date"] + tiers, True)
for i, day in enumerate(days, end + 4):
    row(
        8,
        i,
        [day]
        + [
            f'=SUMIFS({rg(17,"D")},{rg(17,"AC")},A{i},{rg(17,"AJ")},{col(j)}{end+3})'
            for j in range(2, 7)
        ],
    )
    ws[8]["A" + str(i)].number_format = date
chart(
    8,
    BarChart,
    "Interest tiers",
    end + 3,
    end + 3 + len(days),
    1,
    2,
    6,
    "A" + str(end + 6 + len(days)),
    True,
)
band(16, last + 22, "Hour of session start   /   IST weekday", 8)
row(16, last + 23, ["Hour", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"], True)
for h in range(24):
    row(
        16,
        last + 24 + h,
        [h]
        + [
            f'=SUMIFS({rg(17,"D")},{rg(17,"AK")},{h},{rg(17,"AL")},{d})'
            for d in range(1, 8)
        ],
    )
heat(16, f"B{last+24}:H{last+47}")
heat(16, f"B6:B{last}")
for i in [2, 7, 8, 12]:
    ws[i].auto_filter.ref = f"A5:{col(ws[i].max_column)}{end}"
for i in [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18]:
    w = ws[i]
    for k in [1, 2, 3]:
        w.cell(3, k).hyperlink = "#'" + NAMES[{1: 0, 2: 17, 3: 14}[k]] + "'!A1"
for i in range(1, 19):
    ws[18].cell(i + 5, 7).hyperlink = "#'" + NAMES[i - 1] + "'!A1"
ws[17].sheet_state = "hidden"
for w in wb:
    for line in w:
        for c in line:
            if c.data_type == "f" and (
                len(c.value) > 8000 or c.value.count("(") != c.value.count(")")
            ):
                raise ValueError((w.title, c.coordinate))
wb.save(ROOT / "companion.xlsx")
check = load_workbook(ROOT / "companion.xlsx")
assert check.sheetnames == NAMES
print(
    len(records),
    len(events),
    len(projects),
    sum(len(w._charts) for w in check),
    sum(c.data_type == "f" for w in check for rr in w for c in rr),
)
