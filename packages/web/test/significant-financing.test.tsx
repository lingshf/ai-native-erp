// FAMA-98 (D1364): the significant financing page — FA-48's deep link, its two tables with every
// row label and column head word for word in zh/en (table 2's heads by the timing), the two field
// groups, the two claims, table 2's note, the rounding footnote then the seven scope notes last,
// the results heading, the disclosure and the empty start. Layout, colours, sources and English:
// significant-financing-layout.test; the timing radios: significant-financing-timing.test; other
// behaviour: significant-financing-*.test.
import { significantFinancingNumberFields as fields } from "@erp/core/contracts/significant-financing";
import { fa48Contrasts, fa48Inputs, fa48SignificantFinancing as sample } from "@erp/core/textbook";
import { fireEvent, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { interpretLabels } from "../src/ai-interpret/interpret-labels.ts";
import { significantFinancingEn as en } from "../src/significant-financing/significant-financing-labels-en.ts";
import { significantFinancingZh as zh } from "../src/significant-financing/significant-financing-labels.ts";
import {
  explain,
  fill,
  heads,
  input,
  noFinancing,
  open,
  radio,
  resetPage,
  sampleButton,
  strongRows,
  type Text,
  tables,
  tablesOf,
  wrappers,
} from "./significant-financing-support.tsx";

afterEach(resetPage);

const noteKeys = Object.keys(zh).filter((key) => key.startsWith("sfc.scope.")) as (keyof Text)[];

/** The task book's "样例 FA-48" tables, word for word: [title, rows]. */
const sampleTables = {
  zh: [
    [
      "交易价格",
      [
        ["合同对价", "1,210,000.00"],
        ["交易价格", "1,000,000.00"],
        ["融资成分", "210,000.00"],
      ],
    ],
    [
      "实际利率法逐年明细",
      [
        ["第 1 年", "1,000,000.00", "100,000.00", "1,100,000.00"],
        ["第 2 年", "1,100,000.00", "110,000.00", "1,210,000.00"],
        ["合计", "", "210,000.00", ""],
      ],
    ],
  ],
  en: [
    [
      "Transaction price",
      [
        ["Contract consideration", "1,210,000.00"],
        ["Transaction price", "1,000,000.00"],
        ["Financing component", "210,000.00"],
      ],
    ],
    [
      "Effective interest by year",
      [
        ["Year 1", "1,000,000.00", "100,000.00", "1,100,000.00"],
        ["Year 2", "1,100,000.00", "110,000.00", "1,210,000.00"],
        ["Total", "", "210,000.00", ""],
      ],
    ],
  ],
};

describe("FAMA-98 significant financing page", () => {
  it("opens ?sample=FA-48: both tables, each in a scroll-hint wrapper; drops it", async () => {
    await open("?sample=FA-48");
    expect(radio("deferred").checked).toBe(true);
    for (const name of fields) expect(input(name).value).toBe(fa48Inputs[name]);
    expect(tables()).toEqual(tablesOf(sample));
    expect(wrappers()).toEqual(Array(2).fill("card grid-wrap scroll-hint (1)"));
    await vi.waitFor(() => expect(window.location.hash).toBe("#/significant-financing"));
  });

  it("starts deferred with every number empty; 载入教学样例 FA-48 fills the sample", async () => {
    await open();
    expect(radio("deferred").checked).toBe(true);
    for (const name of fields) expect(input(name).value).toBe("");
    expect(tables()).toEqual([]);
    expect(sampleButton().textContent).toBe("载入教学样例 FA-48");
    fireEvent.click(sampleButton());
    for (const name of fields) expect(input(name).value).toBe(fa48Inputs[name]);
    expect(tables()).toEqual(tablesOf(sample));
  });

  it.each([
    ["Chinese", zh],
    ["English", en],
  ] as const)("shows the sample's tables as the task book prints them, in %s", async (_l, t) => {
    await open("?sample=FA-48", [], t as Text);
    expect(tables()).toEqual(sampleTables[t === zh ? "zh" : "en"]);
  });

  it.each([
    ["Chinese", zh, ["项目", "金额"], ["年度", "期初摊余成本", "利息收入", "期末摊余成本"]],
    [
      "English",
      en,
      ["Item", "Amount"],
      ["Year", "Opening amortised cost", "Interest income", "Closing amortised cost"],
    ],
  ] as const)(
    "heads the two tables in %s; 3 and 3 rows, 交易价格 and 合计 bold",
    async (_l, t, priceHeads, scheduleHeads) => {
      await open("?sample=FA-48", [], t as Text);
      expect(heads()).toEqual([priceHeads, scheduleHeads]);
      expect(tables().map(([, rows]) => rows.length)).toEqual([3, 3]);
      expect(strongRows()).toEqual([[t["sfc.row.transactionPrice"]], [t["sfc.row.total"]]]);
    },
  );

  it("e: table 2 lists all 10 years, then the total", async () => {
    await open();
    fill((fa48Contrasts.e ?? sample).inputs);
    expect(tables()).toEqual(tablesOf(fa48Contrasts.e ?? sample));
    expect(
      tables()[1]?.[1]
        .map(([name]) => name)
        .slice(-2),
    ).toEqual(["第 10 年", "合计"]);
  });
});

describe("FAMA-98 significant financing groups, notes and disclosure", () => {
  it("groups the timing under 收款 and K, n, r under 对价与融资", async () => {
    await open();
    const groups = [...document.querySelectorAll(".sfc-inputs fieldset.sfc-group")];
    expect(groups.map((group) => group.querySelector("legend")?.textContent)).toEqual([
      "收款",
      "对价与融资",
    ]);
    expect(groups[0]?.contains(radio("deferred"))).toBe(true);
    expect(groups[0]?.contains(radio("advance"))).toBe(true);
    const inGroup = groups.map((group) => fields.filter((name) => group.contains(input(name))));
    expect(inGroup).toEqual([[], ["consideration", "years", "discountRate"]]);
  });

  it("says table 2's note, the claims, then the footnote, then the 7 scope notes", async () => {
    await open("?sample=FA-48");
    const result = [...(document.querySelector(".sfc-results-body")?.children ?? [])];
    const claimsAt = result.flatMap((element, at) =>
      element.classList.contains("sfc-claim") ? [at] : [],
    );
    expect(claimsAt).toEqual([result.length - 4, result.length - 3]);
    expect(result.slice(0, -4).some((element) => element.querySelector(".sfc-table"))).toBe(true);
    expect(result.at(-5)?.textContent).toBe(zh["sfc.scheduleNote"]);
    expect(result.at(-2)?.textContent).toBe(zh["sfc.rounding"]);
    expect(result.at(-1)?.firstElementChild?.textContent).toBe("本页口径：");
    const notes = [...(result.at(-1)?.querySelectorAll(".sfc-scope > li") ?? [])];
    expect(noteKeys).toHaveLength(7);
    expect(notes.map((li) => li.textContent)).toEqual(noteKeys.map((key) => zh[key]));
    expect(notes[2]?.textContent).toBe(
      "间隔不超过一年（本页为 1 年）时采用简化处理，不考虑重大融资成分。",
    );
  });

  it("b: under the expedient neither table 2 nor its note is shown", async () => {
    await open("?sample=FA-48");
    noFinancing();
    expect(tables()).toEqual(tablesOf(fa48Contrasts.b ?? sample));
    expect(tables()).toHaveLength(1);
    expect(document.querySelector(".sfc-results-body")?.textContent).not.toContain(
      zh["sfc.scheduleNote"],
    );
  });

  it("heads the results 计算结果 (id sfc-results) with ✦ beside it", async () => {
    await open("?sample=FA-48");
    const heading = screen.getByRole("heading", { name: zh["sfc.results"], level: 3 });
    expect(heading.id).toBe("sfc-results");
    expect(heading.closest("section")?.getAttribute("aria-labelledby")).toBe("sfc-results");
    expect(heading.parentElement?.classList.contains("sfc-head")).toBe(true);
    expect(heading.parentElement?.contains(explain())).toBe(true);
    expect(explain().textContent).toContain("✦");
    expect(explain().getAttribute("aria-label")).toBe("解读重大融资成分");
  });

  it.each([
    ["zh", zh],
    ["en", en],
  ] as const)("says in %s exactly what the panel discloses (S58 rule 2)", async (language, t) => {
    await open("?sample=FA-48", [], t as Text);
    const { summary, detail } = interpretLabels[language].scopes.significantFinancing;
    const last = detail
      .split(language === "zh" ? "。" : ". ")
      .filter(Boolean)
      .at(-1);
    expect(t["sfc.privacy"]).toBe(
      language === "zh" ? `${summary}。${last}。` : `${summary}. ${last}`,
    );
    expect(screen.getByText(t["sfc.privacy"])).toBeTruthy();
  });
});
