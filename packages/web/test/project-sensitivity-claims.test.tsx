// FAMA-87 (D1332 ⑤, S63 rules 27, 31): every contrast typed into the page shows its own NPV
// table and coefficients, exactly the claim sentences of its own `result.claims` — the method
// sentence, the price sentence, the runnerUp claim, then the adverseTen claim — and none of
// another contrast's, the teaching sentences only in the tip, and the simplifications; and the
// whole-set rules (h′, k′, z, z′, y, x), which show only the rule text and put ✦ out of scope. The
// task's "Claim 渲染清单" is in project-sensitivity-claim-list.test.tsx. As FAMA-85's
// convertible-bond-claims.test.tsx.
import {
  type ProjectSensitivityRuleCode,
  projectSensitivityClaimFigures,
  projectSensitivityClaimText,
  projectSensitivityTeaching,
  projectSensitivityVariables,
} from "@erp/core/contracts/project-sensitivity";
import {
  type ProjectSensitivityContrast,
  ma40Contrasts,
  ma40FieldErrors,
  ma40ProjectSensitivity,
  ma40RuleBreaks,
} from "@erp/core/textbook";
import { cleanup } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { projectSensitivityEn as en } from "../src/project-sensitivity/project-sensitivity-labels-en.ts";
import { projectSensitivityZh as zh } from "../src/project-sensitivity/project-sensitivity-labels.ts";
import type { Language } from "../src/ui/labels.ts";
import {
  breakEven,
  claims,
  coefficientsOf,
  expectNoResult,
  explain,
  fill,
  groupedText,
  missingReason,
  npv,
  npvValuesOf,
  open,
  rules,
  sensitivity,
  shown,
  type Text,
  typed,
} from "./project-sensitivity-support.tsx";

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  window.localStorage.clear();
});

const cases: [string, ProjectSensitivityContrast][] = [
  ["sample", ma40ProjectSensitivity],
  ...Object.entries(ma40Contrasts),
];

/**
 * The claim sentences a contrast's claims choose, as the page words them. The contrasts fix the
 * coefficients, not the price's break-even, so the price sentence quotes the break-even table's
 * price row, as it must (`price`: [name, break-even, change]).
 */
function claimsOf(
  { inputs, expected }: ProjectSensitivityContrast,
  language: Language,
  price = breakEven()[0],
) {
  const variables = Object.fromEntries(
    projectSensitivityVariables.map((name) => [
      name,
      { breakEven: "", change: "", npvAtTenPercent: "", coefficient: expected.coefficients[name] },
    ]),
  ) as Parameters<typeof projectSensitivityClaimFigures>[0]["variables"];
  const figures = projectSensitivityClaimFigures({ ...expected, variables }, inputs, (value) =>
    groupedText(value, language),
  );
  const quoted = { ...figures, priceBreakEven: price?.[1] ?? "", priceChange: price?.[2] ?? "" };
  return projectSensitivityClaimText(language, expected.claims, quoted);
}

/** Claims the page never makes (task "三端措辞 — 不说"). */
const NEVER =
  /情景分析|概率|蒙特卡洛|期望值|标准差|实物期权|风险调整|分录|一定|保证|应当|建议|scenario|probabilit|monte carlo|expected value|standard deviation|real option|risk-adjusted|journal|guarantee|should|recommend/iu;
/** What only the simplifications may name, as left out; never a claim sentence. */
const LEFT_OUT =
  /情景分析|概率|模拟|风险调整|营运资本|scenario|probabilit|simulation|risk-adjusted|working capital/iu;

/** The result without the simplifications, which name what the page leaves out. */
function outsideNotes() {
  const body = document.querySelector(".pjs-results-body");
  expect(body).toBeTruthy();
  const results = body?.cloneNode(true) as Element | undefined;
  results?.querySelector(".pjs-simplified")?.remove();
  return results?.textContent ?? "";
}

/** The results show none of the teaching sentences (the tip's) and say none of NEVER. */
function expectOnlyClaims(language: Language) {
  for (const sentence of projectSensitivityTeaching(language))
    expect(shown()).not.toContain(sentence);
  expect(outsideNotes()).not.toMatch(NEVER);
  expect(claims().join("")).not.toMatch(LEFT_OUT);
}

describe("FAMA-87 figures and claims per contrast (rule 31)", () => {
  it.each(cases)(
    "%s: its own tables, sentences and notes; no teaching",
    async (_name, contrast) => {
      await typed(contrast);
      expect(npv().map((row) => row[1])).toEqual(npvValuesOf(contrast));
      expect(sensitivity().map((row) => row[2])).toEqual(coefficientsOf(contrast));
      const own = claimsOf(contrast, "zh");
      expect(claims()).toEqual(own);
      for (const [, other] of cases)
        for (const sentence of claimsOf(other, "zh"))
          if (!own.includes(sentence)) expect(shown()).not.toContain(sentence);
      expectOnlyClaims("zh");
      expect(shown()).toContain(zh["pjs.simplified"]);
      expect(rules()).toEqual([]);
    },
  );

  it("quotes the sample's own price row in the price sentence", async () => {
    await open("?sample=MA-40");
    const { breakEven: be, change } = ma40ProjectSensitivity.variables.price;
    expect(claims()).toEqual(claimsOf(ma40ProjectSensitivity, "zh", ["", groupedText(be), change]));
  });

  it.each([
    ["zh", zh],
    ["en", en],
  ] as const)("speaks the sample's sentences in %s, without the teaching", async (language, t) => {
    await open("?sample=MA-40", [], t as Text);
    expect(claims()).toEqual(claimsOf(ma40ProjectSensitivity, language, breakEven(t)[0]));
    expectOnlyClaims(language);
    expect(shown()).toContain(t["pjs.simplified"]);
  });
});

const ruleTexts: Record<ProjectSensitivityRuleCode, string> = {
  npv_not_positive: "净现值不为正，敏感分析没有意义，先修改输入",
  sensitivity_out_of_range: "有敏感系数的绝对值高于 10,000 或低于 0.1，超出本页范围，先修改输入",
};
const ruleNames = ["h′", "k′", "z", "z′", "y", "x"];

describe("FAMA-87 whole-set rules (h′, k′, z, z′, y, x)", () => {
  it("names every rule break", () => {
    expect(ruleNames).toHaveLength(ma40RuleBreaks.length);
  });

  it.each(ma40RuleBreaks.map((rule, at) => [ruleNames[at], rule.issues[0], rule] as const))(
    "%s (%s): only the rule text, no tables or claims; ✦ out of scope",
    async (_r, code, rule) => {
      await open();
      fill(rule.inputs);
      const text = ruleTexts[code as ProjectSensitivityRuleCode];
      expect(rules()).toEqual([text]);
      expect(zh[`pjs.rule.${code as ProjectSensitivityRuleCode}`]).toBe(text);
      expectNoResult(zh["pjs.outOfScope"]);
      expect(explain().title).toBe("不在本页范围，先修改输入");
      expect(document.querySelectorAll("[aria-invalid='true']")).toHaveLength(0);
    },
  );

  it("y with T cleared as well: only the field is named; the rule is not judged", async () => {
    const [named] = ma40FieldErrors.filter(
      ({ inputs }) => inputs.price === "60" && inputs.taxRate === "",
    );
    await open();
    fill(named?.inputs ?? ma40ProjectSensitivity.inputs);
    expect(rules()).toEqual([]);
    expectNoResult(missingReason("taxRate"));
  });

  it("speaks the rules in English", async () => {
    await open("", [], en);
    fill(ma40RuleBreaks.at(-1)?.inputs ?? ma40ProjectSensitivity.inputs);
    expect(rules()).toEqual([
      "NPV is not positive, so the sensitivity analysis does not apply; change the inputs",
    ]);
    expect(explain(en).title).toBe("Outside this page; change the inputs first");
    fill(ma40RuleBreaks[0]?.inputs ?? ma40ProjectSensitivity.inputs);
    expect(rules()).toEqual([
      "A coefficient is above 10,000 or below 0.1 in size, outside this page; change the inputs",
    ]);
  });
});
