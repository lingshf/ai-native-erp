// FAMA-85 (D1327 ⑤, S63 rules 27, 31): every contrast typed into the page shows its own tables,
// exactly the claim sentences of its own `result.claims` — the method sentence, the conversion
// claim, then the range claim — and none of another pair's, no teaching paragraph (the page has
// none; the sentences are only for the answer) and the simplifications; and the whole-set rules
// (r1–r5, r3′), which show only the rule text and put ✦ out of scope. The task's "Claim 渲染清单"
// is in convertible-bond-claim-list.test.tsx.
import {
  type ConvertibleBondRuleCode,
  convertibleBondClaimFigures,
  convertibleBondClaimText,
  convertibleBondTeaching,
} from "@erp/core/contracts/convertible-bond";
import {
  type ConvertibleBondContrast,
  ma39Contrasts,
  ma39ConvertibleBond,
  ma39FieldErrors,
  ma39RuleBreaks,
} from "@erp/core/textbook";
import { cleanup } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { convertibleBondEn as en } from "../src/convertible-bond/convertible-bond-labels-en.ts";
import { convertibleBondZh as zh } from "../src/convertible-bond/convertible-bond-labels.ts";
import { decimalText } from "../src/management/page-text.ts";
import type { Language } from "../src/ui/labels.ts";
import {
  claims,
  expectNoResult,
  explain,
  fill,
  financing,
  missingReason,
  open,
  rules,
  shown,
  type Text,
  typed,
  valuesOf,
  years,
} from "./convertible-bond-support.tsx";

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  window.localStorage.clear();
});

const cases: [string, ConvertibleBondContrast][] = [
  ["sample", ma39ConvertibleBond],
  ...Object.entries(ma39Contrasts),
];

/** The claim sentences a contrast's claims choose, as the page words them. */
function claimsOf({ inputs, expected }: ConvertibleBondContrast, language: Language) {
  const format = (value: string) => decimalText(value, language);
  const figures = convertibleBondClaimFigures(expected, inputs, format);
  return convertibleBondClaimText(language, expected.claims, figures);
}

/** Claims the page never makes (task "三端措辞 — 不说"). */
const NEVER =
  /负债成分|权益成分|分录|摊余成本|稀释|每股收益|认股权证|一定上涨|保证|应当|建议|liability component|equity component|journal|amortised cost|dilut|earnings per share|warrant|guarantee|should|recommend/iu;
/** What only the simplifications may name, as left out; never a claim sentence. */
const LEFT_OUT = /负债成分|权益成分|分录|稀释|每股收益|liability|equity components|journal|dilut/iu;

/**
 * The result without the simplifications, which name what the page leaves out; the privacy note
 * outside it names the journals that are not sent.
 */
function outsideNotes() {
  const body = document.querySelector(".cvb-results-body");
  expect(body).toBeTruthy();
  const results = body?.cloneNode(true) as Element | undefined;
  results?.querySelector(".cvb-simplified")?.remove();
  return results?.textContent ?? "";
}

/** The page shows none of the answer's teaching sentences and says none of NEVER. */
function expectOnlyClaims(language: Language) {
  for (const sentence of convertibleBondTeaching(language)) expect(shown()).not.toContain(sentence);
  expect(outsideNotes()).not.toMatch(NEVER);
  expect(claims().join("")).not.toMatch(LEFT_OUT);
}

describe("FAMA-85 figures and claims per contrast (rule 31)", () => {
  it.each(cases)(
    "%s: its own tables, sentences and notes; no teaching",
    async (_name, contrast) => {
      await typed(contrast);
      expect(financing().map((row) => row[1])).toEqual(valuesOf(contrast));
      expect(years().at(-1)?.slice(1)).toEqual(
        [
          contrast.expected.straightValueAtCall,
          contrast.expected.conversionValueAtCall,
          contrast.expected.floorValueAtCall,
        ].map((value) => decimalText(value, "zh")),
      );
      const own = claimsOf(contrast, "zh");
      expect(claims()).toEqual(own);
      for (const [, other] of cases)
        for (const sentence of claimsOf(other, "zh"))
          if (!own.includes(sentence)) expect(shown()).not.toContain(sentence);
      expectOnlyClaims("zh");
      expect(shown()).toContain(zh["cvb.simplified"]);
      expect(rules()).toEqual([]);
    },
  );

  it.each([
    ["zh", zh],
    ["en", en],
  ] as const)("speaks the sample's sentences in %s, without the teaching", async (language, t) => {
    await open("?sample=MA-39", [], t as Text);
    expect(claims()).toEqual(claimsOf(ma39ConvertibleBond, language));
    expectOnlyClaims(language);
    expect(shown()).toContain(t["cvb.simplified"]);
  });
});

const ruleTexts: Record<ConvertibleBondRuleCode, string> = {
  call_after_term: "赎回年份晚于期限，先修改输入",
  range_empty: "税前股权成本不高于普通债券利率，没有可接受区间，先修改输入",
  irr_not_positive: "投资者现金流合计不超过发行价格，税前筹资成本不为正，先修改输入",
  irr_out_of_range: "税前筹资成本高于 1,000%，超出本页范围，先修改输入",
};
const ruleNames = ["r1", "r2", "r3", "r3′", "r4", "r5"];

describe("FAMA-85 whole-set rules (r1–r5, r3′)", () => {
  it.each(ma39RuleBreaks.map((rule, at) => [ruleNames[at], rule.issues[0], rule] as const))(
    "%s (%s): only the rule text, no tables or claims; ✦ out of scope",
    async (_r, code, rule) => {
      await open();
      fill(rule.inputs);
      const text = ruleTexts[code as ConvertibleBondRuleCode];
      expect(rules()).toEqual([text]);
      expect(zh[`cvb.rule.${code as ConvertibleBondRuleCode}`]).toBe(text);
      expectNoResult(zh["cvb.outOfScope"]);
      expect(explain().title).toBe("不在本页范围，先修改输入");
      expect(document.querySelectorAll("[aria-invalid='true']")).toHaveLength(0);
    },
  );

  it("r1 with ke cleared as well: only the field is named; the rule is not judged", async () => {
    const [named] = ma39FieldErrors.filter(
      ({ inputs }) => inputs.term === "5" && inputs.equityCost === "",
    );
    await open();
    fill(named?.inputs ?? ma39ConvertibleBond.inputs);
    expect(rules()).toEqual([]);
    expectNoResult(missingReason("equityCost"));
  });

  it("speaks the rule in English", async () => {
    await open("", [], en);
    fill(ma39RuleBreaks[0]?.inputs ?? ma39ConvertibleBond.inputs);
    expect(rules()).toEqual(["The call year is after the term; change the inputs"]);
    expect(explain(en).title).toBe("Outside this page; change the inputs first");
  });
});
