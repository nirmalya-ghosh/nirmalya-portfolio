from model import *
from pipeline import stage, sql, shadow, claim, activate
import tempfile, time
from unittest.mock import patch
import model, pipeline


def check():
    sample = [
        ("VERIFY-SETUP-ROW", "testuser", 88, 165, 3),
        ("1", "a", 10, 57, 4),
        ("2", "a", 10, 4, 1),
        ("3", "b", 5, 5, 1),
    ]
    kept = [r for r in sample if classify(r[0], r[1], [])[0] != "Test"]
    assert (
        len(kept),
        len(set(r[1] for r in kept)),
        sum(r[4] for r in kept),
        statistics.mean(r[3] for r in kept),
        round(statistics.mean(r[2] for r in kept), 2),
    ) == (3, 2, 6, 22, 8.33)
    assert classify("VERIFY-SETUP-ROW", "another", [])[1] == "Review"
    assert classify("other", "testuser", [])[1] == "Review"
    assert (
        clean("=IMPORTDATA(1)") == "Unknown"
        and clean("https://example.com/?token=123") == "Unknown"
    )
    assert (
        sum(WEIGHTS) == 100
        and project("/projects", {"projects": 1}) == ""
        and project("/projects/abc", {"abc": 1}) == "abc"
    )
    assert union([(0, 600)] * 5) == 600
    spans = {
        "home": [(0, 60)],
        "structure-x": [(60, 100)],
        "pransetu": [(100, 110)],
        "vitalis": [(110, 160)],
    }
    assert [union(s) for s in spans.values()] == [60, 40, 10, 50]
    for seq, expected in [
        ([(1, "Resume"), (2, "Project")], 1),
        ([(1, "Project"), (1, "Resume")], 1),
        ([(1, "Project"), (2, "Resume")], 2),
        ([(1, "Download")], 0),
        ([], 0),
    ]:
        assert len(ordered(seq, [["Project"], ["Resume"]])) == expected
    assert (
        len(ordered([(1, "Download"), (2, "Contact")], [["Download"], ["Contact"]]))
        == 2
    )
    assert len(ordered([(1, "Contact")], [["Contact"]])) == 1
    for n in [1000, 10000]:
        start = time.perf_counter()
        items = [(i, i % 100, i % 30, i % 3) for i in range(n)]
        distinct = {r[0]: r for r in items * 10}
        daily = collections.Counter(r[2] for r in distinct.values())
        assert (
            sum(daily.values()) == n and len({r[1] for r in distinct.values()}) == 100
        )
        print(
            n,
            "synthetic dedup + grouping ms",
            round((time.perf_counter() - start) * 1000, 2),
        )
    with tempfile.TemporaryDirectory(dir=ROOT) as tmp:
        t = Path(tmp)
        with patch.object(pipeline, "ROOT", t), patch.dict(
            os.environ, {"V2_FINALISER": "1"}
        ):
            c = sql()
            for rev in ("good", "next"):
                c.execute("insert into revisions values(?,?,?,?)", (rev, 1, 1, 1))
                (t / (rev + ".xlsx")).touch()
                activate(c, rev)
            activate(c, "good")
            c.commit()
            try:
                activate(c, "partial")
            except ValueError:
                pass
            assert c.execute("select revision from current").fetchone()[0] == "good"
            row = [None] * 54
            row[0] = "sample"
            row[53] = "Eligible"
            row[51] = 0
            shadow(c, row, 5 / 1440, "good")
            assert claim(c, 0) == None
            for _ in range(10):
                shadow(c, row, 30 / 1440, "next")
            assert claim(c, 0) == ("sample",) and claim(c, 1) == None
            assert (
                claim(c, 301) == None
                and c.execute("select status from outbox").fetchone()[0]
                == "DELIVERY_UNKNOWN"
            )
            c.close()
    print("PASS strict fixture, injection, intervals, order, outbox, recovery")


if __name__ == "__main__":
    check()
