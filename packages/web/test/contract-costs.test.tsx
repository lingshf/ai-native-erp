// FAMA-96 (D1361): the contract costs page — FA-47's deep link, its two tables with every row
// label and column head word for word in zh/en, the three field groups, the two claims, the
// rounding footnote then the seven scope notes last, the results heading, the disclosure and the
// empty start. Layout, colours, sources and English: contract-costs-layout.test; other behaviour:
// contract-costs-*.test.
import { contractCostsFields as fields } from "@erp/core/contracts/contract-costs";
import { fa47ContractCosts as sample, fa47Inputs } from "@erp/core/textbook";
import { fireEvent, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { interpretLabels } from "../src/ai-interpret/interpret-labels.ts";
import { contractCostsEn as en } from "../src/contract-costs/contract-costs-labels-en.ts";
import { contractCostsZh as zh } from "../src/contract-costs/contract-costs-labels.ts";
import {
  explain,
  heads,
  input,
  open,
  resetPage,
  sampleButton,
  strongRows,
  type Text,
  tables,
  tablesOf,
  wrappers,
} from "./contract-costs-support.tsx";

afterEach(resetPage);

const noteKeys = Object.keys(zh).filter((key) => key.startsWith("ccs.scope.")) as (keyof Text)[];

/** The task book's "样例 FA-47" tables, word for word: [title, rows]. */
const sampleTables = {
  zh: [
    [
      "资本化与摊销",
      [
        ["发生的支出", "145,000.00", "410,000.00"],
        ["减：计入当期损益", "25,000.00", "50,000.00"],
        ["确认为资产", "120,000.00", "360,000.00"],
        ["每月摊销", "2,000.00", "6,000.00"],
        ["累计摊销", "24,000.00", "72,000.00"],
        ["减值前账面价值", "96,000.00", "288,000.00"],
      ],
    ],
    [
      "减值测试",
      [
        ["减值前账面价值合计", "384,000.00"],
        ["剩余对价", "1,000,000.00"],
        ["减：估计将要发生的成本", "700,000.00"],
        ["差额", "300,000.00"],
        ["减值损失", "84,000.00"],
        ["减值后账面价值", "300,000.00"],
      ],
    ],
  ],
  en: [
    [
      "Capitalisation and amortisation",
      [
        ["Costs incurred", "145,000.00", "410,000.00"],
        ["Less: expensed", "25,000.00", "50,000.00"],
        ["Recognised as an asset", "120,000.00", "360,000.00"],
        ["Amortised per month", "2,000.00", "6,000.00"],
        ["Amortised to date", "24,000.00", "72,000.00"],
        ["Carrying amount before impairment", "96,000.00", "288,000.00"],
      ],
    ],
    [
      "Impairment test",
      [
        ["Total carrying amount", "384,000.00"],
        ["Consideration left", "1,000,000.00"],
        ["Less: costs to come", "700,000.00"],
        ["Difference", "300,000.00"],
        ["Impairment loss", "84,000.00"],
        ["Carrying amount after impairment", "300,000.00"],
      ],
    ],
  ],
};

describe("FAMA-96 contract costs page", () => {
  it("opens ?sample=FA-47: both tables, each in a scroll-hint wrapper; drops it", async () => {
    await open("?sample=FA-47");
    for (const name of fields) expect(input(name).value).toBe(fa47Inputs[name]);
    expect(tables()).toEqual(tablesOf(sample));
    expect(wrappers()).toEqual(Array(2).fill("card grid-wrap scroll-hint (1)"));
    await vi.waitFor(() => expect(window.location.hash).toBe("#/contract-costs"));
  });

  it("starts with every value empty; 载入教学样例 FA-47 fills the sample", async () => {
    await open();
    for (const name of fields) expect(input(name).value).toBe("");
    expect(tables()).toEqual([]);
    expect(sampleButton().textContent).toBe("载入教学样例 FA-47");
    fireEvent.click(sampleButton());
    for (const name of fields) expect(input(name).value).toBe(fa47Inputs[name]);
    expect(tables()).toEqual(tablesOf(sample));
  });

  it.each([
    ["Chinese", zh],
    ["English", en],
  ] as const)("shows the sample's tables as the task book prints them, in %s", async (_l, t) => {
    await open("?sample=FA-47", [], t as Text);
    expect(tables()).toEqual(sampleTables[t === zh ? "zh" : "en"]);
  });

  it.each([
    [
      "Chinese",
      zh,
      [
        ["项目", "合同取得成本", "合同履约成本"],
        ["项目", "金额"],
      ],
      [
        ["确认为资产", "减值前账面价值"],
        ["差额", "减值后账面价值"],
      ],
    ],
    [
      "English",
      en,
      [
        ["Item", "Costs to obtain", "Costs to fulfil"],
        ["Item", "Amount"],
      ],
      [
        ["Recognised as an asset", "Carrying amount before impairment"],
        ["Difference", "Carrying amount after impairment"],
      ],
    ],
  ] as const)(
    "heads the two tables in %s; 6 and 6 rows, rows 3 and 6 then rows 4 and 6 bold",
    async (_l, t, expected, bold) => {
      await open("?sample=FA-47", [], t as Text);
      expect(heads()).toEqual(expected);
      expect(tables().map(([, rows]) => rows.length)).toEqual([6, 6]);
      expect(strongRows()).toEqual(bold);
    },
  );

});

describe("FAMA-96 contract costs groups, notes and disclosure", () => {
  it("groups A1, A2 under 取得合同, P1, P2 under 履行合同 and T, m, R, E under 摊销与减值测试", async () => {
    await open();
    const groups = [...document.querySelectorAll(".ccs-inputs fieldset.ccs-group")];
    expect(groups.map((group) => group.querySelector("legend")?.textContent)).toEqual([
      "取得合同",
      "履行合同",
      "摊销与减值测试",
    ]);
    const inGroup = groups.map((group) => fields.filter((name) => group.contains(input(name))));
    expect(inGroup).toEqual([
      ["incrementalCost", "otherAcquisitionCost"],
      ["qualifyingFulfilmentCost", "otherFulfilmentCost"],
      ["amortisationMonths", "elapsedMonths", "remainingConsideration", "costsToCome"],
    ]);
  });

  it("says the claims below table 2, then the footnote, then the 7 scope notes", async () => {
    await open("?sample=FA-47");
    const result = [...(document.querySelector(".ccs-results-body")?.children ?? [])];
    const claimsAt = result.flatMap((element, at) =>
      element.classList.contains("ccs-claim") ? [at] : [],
    );
    expect(claimsAt).toEqual([result.length - 4, result.length - 3]);
    expect(result.slice(0, -4).some((element) => element.querySelector(".ccs-table"))).toBe(true);
    expect(result.at(-2)?.textContent).toBe(zh["ccs.rounding"]);
    expect(result.at(-1)?.firstElementChild?.textContent).toBe("本页口径：");
    const notes = [...(result.at(-1)?.querySelectorAll(".ccs-scope > li") ?? [])];
    expect(noteKeys).toHaveLength(7);
    expect(notes.map((li) => li.textContent)).toEqual(noteKeys.map((key) => zh[key]));
    expect(notes[2]?.textContent).toBe(
      "摊销期不超过 12 个月时，增量取得成本采用简化处理，在发生时计入当期损益。",
    );
  });

  it("heads the results 计算结果 (id ccs-results) with ✦ beside it", async () => {
    await open("?sample=FA-47");
    const heading = screen.getByRole("heading", { name: zh["ccs.results"], level: 3 });
    expect(heading.id).toBe("ccs-results");
    expect(heading.closest("section")?.getAttribute("aria-labelledby")).toBe("ccs-results");
    expect(heading.parentElement?.classList.contains("ccs-head")).toBe(true);
    expect(heading.parentElement?.contains(explain())).toBe(true);
    expect(explain().textContent).toContain("✦");
    expect(explain().getAttribute("aria-label")).toBe("解读合同成本");
  });

  it.each([
    ["zh", zh],
    ["en", en],
  ] as const)("says in %s exactly what the panel discloses (S58 rule 2)", async (language, t) => {
    await open("?sample=FA-47", [], t as Text);
    const { summary, detail } = interpretLabels[language].scopes.contractCosts;
    const last = detail
      .split(language === "zh" ? "。" : ". ")
      .filter(Boolean)
      .at(-1);
    expect(t["ccs.privacy"]).toBe(
      language === "zh" ? `${summary}。${last}。` : `${summary}. ${last}`,
    );
    expect(screen.getByText(t["ccs.privacy"])).toBeTruthy();
  });
});
