// FAMA-77 (D1311 ⑤, S63 rules 27, 31): every contrast typed into the page shows its own three
// tables, exactly the claim sentences of its own `result.claims` — the decision first, then the
// residual tax, then the detail sentence — and none of another value's, the teaching paragraph
// and the six notes; then the task's "Claim 渲染清单" for all four decision × residual-tax cells,
// and the whole-set rule (x): only the rule text, ✦ out of scope.
import {
  leaseOrBuyClaimFigures,
  leaseOrBuyClaimText,
  leaseOrBuyFieldText,
  leaseOrBuyTeaching,
} from "@erp/core/contracts/lease-or-buy";
import {
  type LeaseOrBuyContrast,
  ma34Contrasts,
  ma34LeaseOrBuy,
  ma34RuleBreaks,
  withMa34,
} from "@erp/core/textbook";
import { cleanup } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { leaseOrBuyEn as en } from "../src/lease-or-buy/lease-or-buy-labels-en.ts";
import { leaseOrBuyZh as zh } from "../src/lease-or-buy/lease-or-buy-labels.ts";
import { decimalText } from "../src/management/page-text.ts";
import type { Language } from "../src/ui/labels.ts";
import {
  claims,
  expectNoResult,
  explain,
  figures,
  fill,
  open,
  rules,
  shown,
  type Text,
} from "./lease-or-buy-support.tsx";

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  window.localStorage.clear();
});

const cases: [string, LeaseOrBuyContrast][] = [
  ["sample", ma34LeaseOrBuy],
  ...Object.entries(ma34Contrasts),
];

/** The claim sentences a contrast's claims choose, as the page words them. */
function claimsOf({ inputs, expected }: LeaseOrBuyContrast, language: Language) {
  const format = (value: string) => decimalText(value, language);
  const residual = leaseOrBuyFieldText("residualProceeds", inputs.residualProceeds);
  return leaseOrBuyClaimText(
    language,
    expected.claims,
    leaseOrBuyClaimFigures(expected, residual, format),
  );
}

/** The value column as the page shows it: r, AF and DF as they are, every amount grouped. */
const valuesOf = ({ expected: e }: LeaseOrBuyContrast) => [
  e.afterTaxBorrowingRate,
  e.annuityFactor,
  e.discountFactor,
  ...[
    e.annualDepreciation,
    e.depreciationTaxShield,
    e.pvTaxShields,
    e.bookValueAtEnd,
    e.disposalGain,
    e.gainTax,
    e.afterTaxResidual,
    e.pvResidual,
    e.netCostOfBuying,
    e.afterTaxRent,
    e.pvAfterTaxRent,
    e.netAdvantageOfLeasing,
  ].map((amount) => decimalText(amount, "zh")),
];

const teaching = (language: Language) =>
  leaseOrBuyTeaching(language).join(language === "zh" ? "" : " ");

/** Claims the page never makes (task "三端措辞 — 不说"). */
const NEVER =
  /融资租赁|经营租赁|使用权资产|租赁负债|应当购买|应当租赁|增值税|加速折旧|内含利率|会计分录|借：|贷：/u;

/** Opens the page with a contrast typed in. */
async function typed(contrast: LeaseOrBuyContrast) {
  await open();
  fill(contrast.inputs);
}

describe("FAMA-77 figures and claims per contrast (rule 31)", () => {
  it.each(cases)("%s: its own tables, sentences, teaching and notes", async (_name, contrast) => {
    await typed(contrast);
    expect(figures().map((row) => row[1])).toEqual(valuesOf(contrast));
    const own = claimsOf(contrast, "zh");
    expect(claims()).toEqual(own);
    for (const [, other] of cases)
      for (const sentence of claimsOf(other, "zh"))
        if (!own.includes(sentence)) expect(shown()).not.toContain(sentence);
    expect(shown()).not.toMatch(NEVER);
    expect(shown()).toContain(teaching("zh"));
    expect(shown()).toContain(zh["lb.note.factors"]);
  });

  it.each([
    ["zh", zh],
    ["en", en],
  ] as const)("speaks the sample's sentences and the teaching in %s", async (language, t) => {
    await open("?sample=MA-34", [], t as Text);
    expect(claims()).toEqual(claimsOf(ma34LeaseOrBuy, language));
    expect(shown()).toContain(teaching(language));
    expect(shown()).toContain(t["lb.note.rent"]);
  });
});

const better = (nal: string, pvl: string, pc: string) =>
  `净租赁优势 ${nal} 为正：税后租金现值 ${pvl} 低于购买的净成本现值 ${pc}，租赁更划算。`;
const notBetter = (nal: string, pvl: string, pc: string) =>
  `净租赁优势 ${nal} 不为正：税后租金现值 ${pvl} 不低于购买的净成本现值 ${pc}，租赁不比购买划算。`;
const gainTaxed = (r: string, bv: string, g: string, tg: string, rc: string) =>
  `期末残值变现 ${r} 高于账面价值 ${bv}，利得 ${g} 要交所得税 ${tg}，税后残值现金流 ${rc}。`;
const noGainTax = (r: string, bv: string, rc: string) =>
  `期末残值变现 ${r} 不高于账面价值 ${bv}，没有利得要交税（损失可抵税），税后残值现金流 ${rc}。`;
const detail = (pvs: string, pvr: string) =>
  `折旧抵税现值 ${pvs}，残值现值 ${pvr}；税后借款利率 6.00%，年金现值系数 4.9173，复利现值系数 0.5066。`;
const sampleResidual = noGainTax("200,000.00", "300,000.00", "225,000.00");
const gainResidual = gainTaxed("400,000.00", "300,000.00", "100,000.00", "25,000.00", "375,000.00");

/** decision × residual tax: all four cells, each with a fixed MA-34 value, and the boundaries. */
const branches: [string, LeaseOrBuyContrast, string[]][] = [
  [
    "leaseBetter × noGainTax (sample)",
    ma34LeaseOrBuy,
    [
      better("53,382.00", "848,234.25", "901,616.25"),
      sampleResidual,
      detail("184,398.75", "113,985.00"),
    ],
  ],
  [
    "leaseNotBetter × noGainTax (a)",
    ma34Contrasts.higherRent,
    [
      notBetter("−1,937.63", "903,553.88", "901,616.25"),
      sampleResidual,
      detail("184,398.75", "113,985.00"),
    ],
  ],
  [
    "leaseBetter × gainTaxed (c)",
    ma34Contrasts.gainLowerRent,
    [
      better("14,271.75", "811,354.50", "825,626.25"),
      gainResidual,
      detail("184,398.75", "189,975.00"),
    ],
  ],
  [
    "leaseNotBetter × gainTaxed (d)",
    ma34Contrasts.gain,
    [
      notBetter("−22,608.00", "848,234.25", "825,626.25"),
      gainResidual,
      detail("184,398.75", "189,975.00"),
    ],
  ],
  [
    "a gain of exactly 0 is not taxed (b)",
    ma34Contrasts.residualAtBookValue,
    [
      better("15,387.00", "848,234.25", "863,621.25"),
      noGainTax("300,000.00", "300,000.00", "300,000.00"),
      detail("184,398.75", "151,980.00"),
    ],
  ],
];

describe("FAMA-77 Claim 渲染清单 (D1253 ②)", () => {
  it.each(branches)("%s", async (_branch, contrast, sentences) => {
    await typed(contrast);
    expect(claims()).toEqual(sentences);
  });

  it("an NAL of exactly 0 is not better (h)", async () => {
    await typed(ma34Contrasts.nalZero);
    expect(claims()[0]).toBe(notBetter("0.00", "1,200,000.00", "1,200,000.00"));
  });

  it("speaks the English rows with the same figures", async () => {
    await open("?sample=MA-34", [], en);
    expect(claims()).toEqual([
      "Net advantage of leasing 53,382.00 is positive: after-tax rent costs 848,234.25 in present value, less than the 901,616.25 net cost of buying.",
      "Residual proceeds 200,000.00 do not exceed book value 300,000.00, so no gain is taxed (a loss saves tax); after tax the residual brings 225,000.00.",
      "PV of tax shields 184,398.75; PV of residual 113,985.00; after-tax borrowing rate 6.00%, annuity factor 4.9173, discount factor 0.5066.",
    ]);
  });
});

describe("FAMA-77 whole-set rule (x)", () => {
  it.each(ma34RuleBreaks.map((caseX) => [caseX.inputs.leaseTerm, caseX] as const))(
    "n %s: only the rule text, no table or claims; ✦ out of scope",
    async (_n, { inputs }) => {
      await open();
      fill(inputs);
      expect(rules()).toEqual([zh["lb.rule.lease_exceeds_tax_life"]]);
      expect(rules()).toEqual(["租期长于税法折旧年限，先修改输入"]);
      expectNoResult(zh["lb.outOfScope"]);
      expect(document.querySelectorAll("[aria-invalid='true']")).toHaveLength(0);
      expect(document.querySelectorAll(".lb-results-body")).toHaveLength(0);
    },
  );

  it("a lease term equal to the tax life is in scope (e)", async () => {
    await typed(ma34Contrasts.termAtTaxLife);
    expect(rules()).toEqual([]);
    expect(figures()).toHaveLength(15);
  });

  it("speaks the rule in English", async () => {
    await open("", [], en);
    fill(withMa34({ leaseTerm: "9" }));
    expect(rules()).toEqual([
      "The lease term is longer than the tax depreciation life; change the inputs",
    ]);
    expect(explain(en).title).toBe("Outside this page; change the inputs first");
  });
});
