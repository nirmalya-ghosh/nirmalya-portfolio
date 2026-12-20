"""Guarded data refresh for the provisioned companion. Requires a destination-only writer.
A changed layout must be staged and verified in a fresh private companion before promotion.
"""

from pipeline import api, sql, ROOT, os, NAMES, serial, stamp
from openpyxl import load_workbook
import datetime, hashlib


def cell(v):
    if v is None:
        return {}
    if isinstance(v, (float, int)):
        return {"userEnteredValue": {"numberValue": v}}
    if isinstance(v, datetime.datetime):
        return cell((v - datetime.datetime(1899, 12, 30)).total_seconds() / 86400)
    if isinstance(v, datetime.timedelta):
        return cell(v.total_seconds() / 86400)
    if isinstance(v, str) and v.startswith("="):
        raise ValueError("Computed field forbidden in data patch")
    return {"userEnteredValue": {"stringValue": str(v)}}


def privacy(book):
    from pipeline import request

    data = request(
        "https://www.googleapis.com/drive/v3/files/"
        + book
        + "?fields=permissions(type,role)",
        {"Authorization": "Bearer " + os.environ["V2_READ_TOKEN"]},
    )
    assert data.get("permissions") == [
        {"type": "user", "role": "owner"}
    ], "Destination ACL unresolved"


def publish():
    if os.getenv("V2_REPORTING") != "1" or os.getenv("V2_PUBLISH") != "1":
        raise RuntimeError("Private publishing is off")
    book = os.environ["COMPANION_ID"]
    assert book != os.environ["SOURCE_ID"]
    privacy(book)
    with sql() as c:
        c.execute("begin immediate")
        row = c.execute(
            "select revision,records,events,cut from current join revisions on revision=revisions.id"
        ).fetchone()
        rev, n, events, cut = row
        w = load_workbook(ROOT / (rev + ".xlsx"))
        target = api(
            book, "?fields=properties(title),sheets(properties(sheetId,index,title))"
        )
        assert target["properties"]["title"] == "Nirmalya Portfolio — Analytics V2"
        tabs = [
            x["properties"]
            for x in sorted(target["sheets"], key=lambda x: x["properties"]["index"])
        ]
        assert [t["title"] for t in tabs] == NAMES

        def read(i, r):
            from urllib.parse import quote

            return api(
                book,
                "/values/"
                + quote("'" + NAMES[i - 1] + "'!" + r)
                + "?valueRenderOption=UNFORMATTED_VALUE",
            ).get("values", [])

        previous = read(18, "D6")[0][0]
        staged = w[NAMES[17]]["D6"].value
        numeric = cell(staged)["userEnteredValue"]["numberValue"]
        if numeric < previous - 0.000001:
            raise RuntimeError("Stale revision")
        if read(18, "A44") == [[rev]]:
            return
        # Stable keys are required to preserve reviewer annotations, lookups, project rows and event references.
        for i, cols in [
            (3, [1]),
            (4, [1]),
            (5, [1, 2]),
            (6, [2]),
            (15, [1, 2]),
            (17, [1]),
        ]:
            s = w[NAMES[i - 1]]
            values = read(i, "A6:B")
            for k in cols:
                old = [
                    r[k - 1]
                    for r in values
                    if len(r) >= k and r[k - 1] not in ("", None)
                ]
                fresh = [
                    s.cell(y, k).value
                    for y in range(6, s.max_row + 1)
                    if s.cell(y, k).value not in ("", None)
                ]
                if i == 15:
                    old = old[: len(fresh)]
                if old != fresh:
                    raise RuntimeError(
                        "Source membership changed. Stage expanded revision in isolation."
                    )
        req = []

        def put(i, y, x, rows):
            req.append(
                {
                    "updateCells": {
                        "start": {
                            "sheetId": tabs[i - 1]["sheetId"],
                            "rowIndex": y - 1,
                            "columnIndex": x - 1,
                        },
                        "rows": [{"values": [cell(v) for v in r]} for r in rows],
                        "fields": "userEnteredValue",
                    }
                }
            )

        for i, lo, hi, last in [
            (4, 1, 78, n + 5),
            (5, 1, 12, events + 5),
            (2, 1, 9, n + 5),
            (7, 1, 8, n + 5),
            (12, 1, 10, n + 5),
            (1, 1, 1, 46),
        ]:
            put(
                i,
                41 if i == 1 else 6,
                lo,
                [
                    list(r)
                    for r in w[NAMES[i - 1]].iter_rows(
                        min_row=41 if i == 1 else 6,
                        max_row=last,
                        min_col=lo,
                        max_col=hi,
                        values_only=True,
                    )
                ],
            )
        for k in (3, 12, 23, 41):
            put(17, 6, k, [[w[NAMES[16]].cell(r, k).value] for r in range(6, n + 6)])
        put(18, 6, 4, [[numeric]])
        put(18, 44, 1, [[rev]])
        import json

        if len(json.dumps(req)) > 1800000:
            raise RuntimeError("Stage an expanded workbook")
        # Single atomic operation. After a timeout inspect the revision marker before retrying.
        api(book, ":batchUpdate", {"requests": req})
        assert read(18, "A44") == [[rev]]
        assert len(read(4, "A6:A")) == n and len(read(5, "A6:A")) == events


if __name__ == "__main__":
    publish()
