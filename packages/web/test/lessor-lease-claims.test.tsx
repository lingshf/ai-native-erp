// FAMA-75 (D1309, S63 rules 27, 31): every contrast typed into the page shows its own tables,
// exactly the claim sentences of its own `result.claims` — the term test first, then the
// present-value test — and the detail sentence of its own classification, none of another value's,
// and the fixed teaching paragraph; then the task's "Claim 渲染清单" for each of the four
// term × presentValue cells in Chinese and English, the "说 / 不说" lists, and n4's whole-set rule
// shown instead of a result.
import {
  lessorLeaseClaimFigures,
  lessorLeaseClaimInputs,
  lessorLeaseClaimText,
  lessorLeaseDetailText,
  lessorLeaseFieldText,
  lessorLeaseTeaching,
} from "@erp/core/contracts/lessor-lease";
import {
  fa38Contrasts,
  fa38LessorLease,
  fa38RuleBreaks,
  type LessorLeaseContrast,
} from "@erp/core/textbook";
import { cleanup } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { lessorLeaseEn as en } from "../src/lessor-lease/lessor-lease-labels-en.ts";
import { lessorLeaseZh as zh } from "../src/lessor-lease/lessor-lease-labels.ts";
import { decimalText } from "../src/management/page-text.ts";
import type { Language } from "../src/ui/labels.ts";
import {
  claims,
  classification,
  expectNoResult,
  explain,
  fill,
  investment,
  open,
  rental,
  rules,
  schedule,
  shown,
  type Text,
} from "./lessor-lease-support.tsx";

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  window.localStorage.clear();
});

const cases: [string, LessorLeaseContrast][] = [
  ["sample", fa38LessorLease],
  ...Object.entries(fa38Contrasts),
];
const zhAmount = (value: string | null) => decimalText(value ?? "", "zh");

/** The claim and detail sentences a contrast's claims choose, as the page words them. */
function claimsOf({ inputs, expected }: LessorLeaseContrast, language: Language) {
  const format = (value: string) => decimalText(value, language);
  const figures = lessorLeaseClaimFigures(expected, lessorLeaseClaimInputs(inputs), format);
  return [
    ...lessorLeaseClaimText(language, expected.claims, figures),
    lessorLeaseDetailText(language, expected.classification, figures),
  ];
}

/** The amount columns the page shows: the investment for a finance lease, else the rent. */
function measurementOf({ inputs, expected: e }: LessorLeaseContrast) {
  if (e.classification === "finance")
    return [[e.grossInvestment, e.netInvestment, e.unearnedFinanceIncome].map(zhAmount), []];
  const rent = lessorLeaseFieldText("rent", inputs.rent);
  return [[], [rent, e.totalRentalIncome].map(zhAmount)];
}

const teaching = (language: Language) =>
  lessorLeaseTeaching(language).join(language === "zh" ? "" : " ");

/** Claims the page never makes (task "三端措辞 — 不说"). */
const NEVER =
  /租赁负债|使用权资产|所有权转移|优惠购买|专用资产|折旧|售后租回|转租|租赁变更|应当出租|应当购买|经营好坏|经营得/u;

/** Opens the page with a contrast typed in. */
async function typed(contrast: LessorLeaseContrast) {
  await open();
  fill(contrast.inputs);
}

describe("FAMA-75 figures and claims per contrast (rule 31)", () => {
  it.each(cases)("%s: its own tables, sentences and teaching", async (_name, contrast) => {
    await typed(contrast);
    const { expected } = contrast;
    const values = classification().map((row) => row[1]);
    expect(values.slice(0, 2)).toEqual([
      zhAmount(expected.receiptsPresentValue),
      zhAmount(expected.fairValue),
    ]);
    expect(values[4]).toBe(zh[`ll.class.${expected.classification}`]);
    const [gross, rent] = measurementOf(contrast);
    expect(investment().map((row) => row[1])).toEqual(gross);
    expect(rental().map((row) => row[1])).toEqual(rent);
    expect(schedule().length > 0).toBe(expected.classification === "finance");
    const own = claimsOf(contrast, "zh");
    expect(claims()).toEqual(own);
    for (const [, other] of cases)
      for (const sentence of claimsOf(other, "zh"))
        if (!own.includes(sentence)) expect(shown()).not.toContain(sentence);
    expect(`${claims().join("")}${teaching("zh")}`).not.toMatch(NEVER);
    expect(shown()).toContain(teaching("zh"));
  });

  it.each([
    ["zh", zh],
    ["en", en],
  ] as const)("speaks the sample's sentences and the teaching in %s", async (language, t) => {
    await open("?sample=FA-38", [], t as Text);
    expect(claims()).toEqual(claimsOf(fa38LessorLease, language));
    expect(shown()).toContain(teaching(language));
  });
});

const termMet = (n: string, l: string) =>
  `租赁期 ${n} 期达到使用寿命 ${l} 期的 75%，满足租赁期标准。`;
const termNotMet = (n: string, l: string) =>
  `租赁期 ${n} 期不到使用寿命 ${l} 期的 75%，不满足租赁期标准。`;
const pvMet = (pvp: string, fv: string) =>
  `租赁收款额现值 ${pvp} 达到公允价值 ${fv} 的 90%，满足现值标准。`;
const pvNotMet = (pvp: string, fv: string) =>
  `租赁收款额现值 ${pvp} 不到公允价值 ${fv} 的 90%，不满足现值标准。`;
const finance = (g: string, n: string, uf: string) =>
  `据此分类为融资租赁：租赁投资总额 ${g}，租赁投资净额 ${n}，未实现融资收益 ${uf}。`;
const operating = (p: string, total: string) =>
  `据此分类为经营租赁：每期确认租金收入 ${p}，租赁期合计 ${total}。`;

const [PVP, FV] = ["421,236.38", "436,181.54"];

/** term × presentValue: all four cells, each with a fixed FA-38 value. */
const branches: [string, LessorLeaseContrast, string[]][] = [
  [
    "met × met (sample)",
    fa38LessorLease,
    [termMet("5", "6"), pvMet(PVP, FV), finance("520,000.00", FV, "83,818.46")],
  ],
  [
    "notMet × met (a)",
    fa38Contrasts.longLife,
    [termNotMet("5", "7"), pvMet(PVP, FV), finance("520,000.00", FV, "83,818.46")],
  ],
  [
    "met × notMet (b)",
    fa38Contrasts.largeResidual,
    [
      termMet("5", "6"),
      pvNotMet(PVP, "570,688.01"),
      finance("700,000.00", "570,688.01", "129,311.99"),
    ],
  ],
  [
    "notMet × notMet (c)",
    fa38Contrasts.operating,
    [termNotMet("5", "7"), pvNotMet(PVP, "570,688.01"), operating("100,000.00", "500,000.00")],
  ],
];

describe("FAMA-75 Claim 渲染清单 (D1253 ②)", () => {
  it.each(branches)("%s", async (_branch, contrast, sentences) => {
    await typed(contrast);
    expect(claims()).toEqual(sentences);
  });

  it.each([
    ["exactly 75% meets the term test (d)", fa38Contrasts.exactTerm, 0, termMet("3", "4")],
    ["exactly 90% meets (e)", fa38Contrasts.exactPresentValue, 1, pvMet("90,000.00", "100,000.00")],
    [
      "one cent under 90% (e′)",
      fa38Contrasts.belowPresentValue,
      2,
      operating("18,000.00", "90,000.00"),
    ],
  ] as const)("boundary: %s", async (_case, contrast, index, sentence) => {
    await typed(contrast);
    expect(claims()[index]).toBe(sentence);
  });

  it.each([
    [
      "met × met (sample)",
      fa38LessorLease,
      [
        "The 5-period term is at least 75% of the 6-period useful life, so the term test is met.",
        "The receipts' present value of 421,236.38 is at least 90% of the 436,181.54 fair value, so the present-value test is met.",
        "So it is a finance lease: gross investment 520,000.00, net investment 436,181.54, unearned finance income 83,818.46.",
      ],
    ],
    [
      "notMet × met (a)",
      fa38Contrasts.longLife,
      [
        "The 5-period term is under 75% of the 7-period useful life, so the term test is not met.",
        "The receipts' present value of 421,236.38 is at least 90% of the 436,181.54 fair value, so the present-value test is met.",
        "So it is a finance lease: gross investment 520,000.00, net investment 436,181.54, unearned finance income 83,818.46.",
      ],
    ],
    [
      "met × notMet (b)",
      fa38Contrasts.largeResidual,
      [
        "The 5-period term is at least 75% of the 6-period useful life, so the term test is met.",
        "The receipts' present value of 421,236.38 is under 90% of the 570,688.01 fair value, so the present-value test is not met.",
        "So it is a finance lease: gross investment 700,000.00, net investment 570,688.01, unearned finance income 129,311.99.",
      ],
    ],
    [
      "notMet × notMet (c)",
      fa38Contrasts.operating,
      [
        "The 5-period term is under 75% of the 7-period useful life, so the term test is not met.",
        "The receipts' present value of 421,236.38 is under 90% of the 570,688.01 fair value, so the present-value test is not met.",
        "So it is an operating lease: rental income of 100,000.00 each period, 500,000.00 over the term.",
      ],
    ],
  ] as const)("speaks %s in English", async (_branch, contrast, sentences) => {
    await open("", [], en);
    fill(contrast.inputs);
    expect(claims()).toEqual(sentences);
  });
});

describe("FAMA-75 whole-set rule (n4)", () => {
  it.each(fa38RuleBreaks.map((caseN4) => [caseN4.inputs.periods, caseN4] as const))(
    "n %s: only the rule text, no table or claims; ✦ out of scope",
    async (_n, { inputs }) => {
      await open();
      fill(inputs);
      expect(rules()).toEqual([zh["ll.rule.term_exceeds_life"]]);
      expect(rules()).toEqual(["租赁期长于使用寿命，先修改输入"]);
      expectNoResult(zh["ll.outOfScope"]);
      expect(document.querySelectorAll("[aria-invalid='true']")).toHaveLength(0);
    },
  );

  it("a term equal to the useful life is in scope (n4′)", async () => {
    await typed(fa38Contrasts.termEqualsLife);
    expect(rules()).toEqual([]);
    expect(schedule()).toHaveLength(6);
  });

  it("speaks the rule in English", async () => {
    await open("", [], en);
    fill(fa38RuleBreaks[0]?.inputs ?? fa38LessorLease.inputs);
    expect(rules()).toEqual(["The lease term is longer than the useful life; change the inputs"]);
    expect(explain(en).title).toBe("Outside this page; change the inputs first");
  });
});
