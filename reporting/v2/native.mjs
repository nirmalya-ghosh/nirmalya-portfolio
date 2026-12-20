// Optional native formatting for a newly staged Google Sheets import. Never send requests to source.
const helpers = (sheets) => {
  const id = (i) => sheets[i - 1].properties.sheetId;
  const grid = (i, r, c, rows = 1, cols = 1) => ({
    sheetId: id(i),
    startRowIndex: r - 1,
    endRowIndex: r - 1 + rows,
    startColumnIndex: c - 1,
    endColumnIndex: c - 1 + cols,
  });
  const set = (i, r, c, x) => ({
    updateCells: {
      start: { sheetId: id(i), rowIndex: r - 1, columnIndex: c - 1 },
      rows: [
        {
          values: x.map((v) => ({
            userEnteredValue:
              typeof v === "number"
                ? { numberValue: v }
                : v.startsWith("=")
                  ? { formulaValue: v }
                  : { stringValue: v },
          })),
        },
      ],
      fields: "userEnteredValue",
    },
  });
  const color = (h) =>
    Object.fromEntries(
      ["red", "green", "blue"].map((k, i) => [
        k,
        parseInt(h.slice(i * 2, i * 2 + 2), 16) / 255,
      ]),
    );
  const fmt = (i, r, c, rows, cols, bg = "111827", fg = "F8FAFC") => ({
    repeatCell: {
      range: grid(i, r, c, rows, cols),
      cell: {
        userEnteredFormat: {
          backgroundColor: color(bg),
          textFormat: {
            foregroundColor: color(fg),
            fontFamily: "Arial",
            fontSize: 10,
          },
          wrapStrategy: "WRAP",
          verticalAlignment: "MIDDLE",
        },
      },
      fields:
        "userEnteredFormat(backgroundColor,textFormat,wrapStrategy,verticalAlignment)",
    },
  });
  const size = (i, d, a, b, p) => ({
    updateDimensionProperties: {
      range: { sheetId: id(i), dimension: d, startIndex: a - 1, endIndex: b },
      properties: { pixelSize: p },
      fields: "pixelSize",
    },
  });
  return { id, set, grid, fmt, color, size };
};
const polish = ({ set, grid, fmt, color, size }) => {
  const a = [],
    r = (c) => "'17 Filtered Data'!" + c + "6:" + c + "18",
    bar = (v, max) =>
      "=IFERROR(SPARKLINE(" +
      v +
      ',{"charttype","bar";"max",MAX(1,' +
      max +
      ');"color1","#38BDF8"}),"—")';
  function block(t, row, col, data) {
    a.push(
      fmt(t, row, col, data.length, data[0].length),
      fmt(t, row, col, 1, data[0].length, "1E293B", "38BDF8"),
    );
    data.forEach((v, k) => a.push(set(t, row + k, col, v)));
  }
  block(1, 55, 1, [
    [
      "Median active",
      "Mean scroll",
      "Unresolved IDs",
      "Project share",
      "GitHub CTR",
      "Short rate",
      "Location",
      "Coverage",
    ],
    [
      "=IFERROR(TEXT(MEDIAN(FILTER(" +
        r("L") +
        "," +
        r("D") +
        "=1,ISNUMBER(" +
        r("L") +
        ')))/86400,"[h]:mm:ss"),"—")',
      "=IFERROR(TEXT(AVERAGEIF(" + r("D") + ",1," + r("W") + '),"0.0%"),"—")',
      "=H38",
      "Exact routes",
      "No exposure",
      "Finalised only",
      "Approximate",
      "Partial",
    ],
  ]);
  a.push(size(1, "ROWS", 55, 56, 40));
  for (let [t, first, end, c, v, label] of [
    [6, 6, 56, 12, "C", "Detail reach"],
    [10, 6, 7, 9, "C", "Location share"],
    [12, 22, 25, 3, "B", "Active duration"],
    [13, 7, 10, 8, "B", "Progress"],
    [13, 13, 16, 8, "B", "Progress"],
    [13, 19, 22, 8, "B", "Progress"],
    [13, 25, 27, 8, "B", "Progress"],
  ]) {
    a.push(fmt(t, first, c, end - first + 1, 1));
    if (t !== 13) a.push(set(t, first - 1, c, [label]));
    for (let i = first; i <= end; i++)
      a.push(set(t, i, c, [bar(v + i, v + first + ":" + v + end)]));
  }
  a.push(set(13, 5, 8, ["Step reach"]));
  block(16, 60, 1, [
    ["Week • IST", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"],
    ...Array.from({ length: 2 }, (_, i) => [
      "=A6-WEEKDAY(A6,2)+1+" + i * 7,
      ...Array.from(
        { length: 7 },
        (_, j) =>
          "=IF(COUNTIF(A6:A10,A" +
          (61 + i) +
          "+" +
          j +
          "),SUMIF(A6:A10,A" +
          (61 + i) +
          "+" +
          j +
          ',B6:B10),"")',
      ),
    ]),
  ]);
  a.push(
    {
      repeatCell: {
        range: grid(16, 61, 1, 2),
        cell: {
          userEnteredFormat: {
            numberFormat: { type: "DATE", pattern: "dd mmm yyyy" },
          },
        },
        fields: "userEnteredFormat.numberFormat",
      },
    },
    {
      addConditionalFormatRule: {
        index: 0,
        rule: {
          ranges: [grid(16, 61, 2, 2, 7)],
          gradientRule: {
            minpoint: { type: "MIN", color: color("1E293B") },
            maxpoint: { type: "MAX", color: color("036290") },
          },
        },
      },
    },
  );
  block(1, 58, 1, [
    [
      "Session trend",
      "Browser trend",
      "Views",
      "High interest",
      "Download",
      "Enquiries",
      "Unknown",
      "Scope",
    ],
    ...[
      [2, 3, 7, 14, 10, 11, 6]
        .map(
          (n) =>
            "=IFERROR(SPARKLINE('16 Daily Summary'!" +
            String.fromCharCode(64 + n) +
            "6:" +
            String.fromCharCode(64 + n) +
            '10,{"color","#38BDF8"}),"—")',
        )
        .concat("Daily IST"),
    ],
  ]);
  a.push(size(1, "ROWS", 58, 59, 38));
  block(1, 61, 1, [
    ["Source", "Sessions", "Share", "Sessions by source"],
    ...Array.from({ length: 8 }, (_, i) => {
      let n = i + 62;
      return [
        "=IFERROR(INDEX(SORT(UNIQUE(FILTER(" +
          r("AB") +
          "," +
          r("D") +
          "=1)))," +
          (i + 1) +
          '),"")',
        "=IF(A" +
          n +
          '="","",SUMIF(' +
          r("AB") +
          ",A" +
          n +
          "," +
          r("D") +
          "))",
        "=IFERROR(TEXT(B" + n + '/C7,"0%"),"")',
        bar("B" + n, "C7"),
      ];
    }),
  ]);
  for (let n = 17; n <= 36; n++) {
    let match = ["AB", "AI", "AG"]
      .map((c, i) => r(c) + "=" + String.fromCharCode(65 + i) + n)
      .join(",");
    a.push(
      set(9, n, 9, [
        "=IF(COUNTA(A" +
          n +
          ":C" +
          n +
          ')<>3,"",IF(AND(' +
          ["A", "B", "C"]
            .map((c) => "REGEXMATCH(" + c + n + ',"^[a-z0-9_-]{1,60}$")')
            .join(",") +
          '),HYPERLINK("https://nirmalya-portfolio.vercel.app/?utm_source="&ENCODEURL(A' +
          n +
          ')&"&utm_medium="&ENCODEURL(B' +
          n +
          ')&"&utm_campaign="&ENCODEURL(C' +
          n +
          '),"Open campaign"),"Check codes"))',
      ]),
    );
    a.push(
      set(
        9,
        n,
        19,
        ["MIN", "MAX"]
          .map(
            (fn) =>
              "=IFERROR(IF(I" +
              n +
              '="Open campaign",' +
              fn +
              "(FILTER(" +
              r("C") +
              "," +
              match +
              "," +
              r("D") +
              '=1)),""),"")',
          )
          .concat(
            "=IF(AND(ISNUMBER(H" +
              n +
              "),ISNUMBER(S" +
              n +
              ")),S" +
              n +
              "-H" +
              n +
              ',"")',
          ),
      ),
    );
  }
  a.push(
    set(9, 16, 19, ["First visit", "Latest visit", "Delay in days"]),
    fmt(9, 16, 19, 21, 3),
    {
      repeatCell: {
        range: grid(9, 17, 19, 20, 2),
        cell: {
          userEnteredFormat: {
            numberFormat: { type: "DATE_TIME", pattern: "dd mmm yy hh:mm" },
          },
        },
        fields: "userEnteredFormat.numberFormat",
      },
    },
    {
      addConditionalFormatRule: {
        index: 0,
        rule: {
          ranges: [grid(9, 17, 17, 20)],
          booleanRule: {
            condition: {
              type: "CUSTOM_FORMULA",
              values: [
                { userEnteredValue: "=AND(ISNUMBER(Q17),Q17<=TODAY())" },
              ],
            },
            format: {
              backgroundColor: color("F59E0B"),
              textFormat: { foregroundColor: color("0B1120"), bold: true },
            },
          },
        },
      },
    },
  );
  for (let [range, regex] of [
    [grid(9, 17, 1, 20, 3), "^[a-z0-9_-]{1,60}$"],
    [grid(9, 17, 7, 20), "^https://[a-zA-Z0-9.-]+/[^ ]*$"],
  ]) {
    const key = range.startColumnIndex ? "G17" : "A17";
    a.push({
      setDataValidation: {
        range,
        rule: {
          condition: {
            type: "CUSTOM_FORMULA",
            values: [
              {
                userEnteredValue:
                  "=OR(" + key + '="",REGEXMATCH(' + key + ',"' + regex + '"))',
              },
            ],
          },
          strict: true,
        },
      },
    });
  }
  block(18, 26, 1, [
    [
      "Measure",
      "Grain",
      "Source",
      "Unit",
      "Eligible denominator",
      "Rule",
      "Missing data",
      "Caveat",
    ],
    ...[
      [
        "Browsers",
        "Browser",
        "Sessions B",
        "Count",
        "Resolved only",
        "Distinct browser",
        "Omit",
        "No cross-device join",
      ],
      [
        "Session",
        "Session",
        "Session ID",
        "Count",
        "Eligible",
        "Distinct ID",
        "Review",
        "Start time IST",
      ],
      [
        "Page view",
        "Event",
        "Start or page",
        "Count",
        "Eligible",
        "Count both",
        "Unknown",
        "Includes refresh",
      ],
      [
        "Return",
        "Browser",
        "Prior eligible",
        "Rate",
        "Unique browsers",
        "With prior / all",
        "Unknown",
        "First observed is not first ever",
      ],
      [
        "Engagement",
        "Session",
        "Visible time",
        "Seconds",
        "Measured",
        "Sum / measured",
        "—",
        "Capped at elapsed",
      ],
      [
        "Interest",
        "Session",
        "V2.1",
        "Count",
        "Scored",
        "61+ once",
        "Partial",
        "No employer inference",
      ],
      [
        "Download",
        "Session",
        "Button",
        "Count",
        "Eligible",
        "Any click",
        "—",
        "No proof of reading",
      ],
      [
        "Enquiry",
        "Session",
        "Contact sent",
        "Count",
        "Eligible",
        "Success flag",
        "—",
        "No form contents",
      ],
      [
        "Project",
        "Session",
        "Exact route",
        "Share",
        "Covered",
        "Any detail / eligible",
        "—",
        "No generic CTA credit",
      ],
      [
        "GitHub CTR",
        "Exposure",
        "Not captured",
        "Rate",
        "Measured exposures",
        "Not computed",
        "—",
        "Use click share",
      ],
      [
        "International",
        "Session",
        "Country",
        "Rate",
        "Known countries",
        "Non-IN / known",
        "—",
        "Approximate",
      ],
      [
        "Short",
        "Session",
        "Active time",
        "Rate",
        "Finalised only",
        "Under 15 seconds",
        "—",
        "Not bounce",
      ],
      [
        "Scroll",
        "Session",
        "Depth",
        "Fraction",
        "Measured",
        "Percent / 100",
        "—",
        "No intent inference",
      ],
    ],
  ]);
  a.push(size(18, "ROWS", 26, 39, 48));
  return a;
};
export function requests(meta, allowed, source) {
  if (
    !allowed ||
    !source ||
    allowed === source ||
    meta.spreadsheetId !== allowed ||
    meta.properties.title !== "Nirmalya Portfolio — Analytics V2" ||
    meta.sheets.length !== 18
  )
    throw Error("Unexpected destination");
  return polish(helpers(meta.sheets));
}
