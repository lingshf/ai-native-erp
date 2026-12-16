import {
  type AiInterpretContext,
  aiInterpretLimits,
  type NonmonetaryExchangeClaims,
  type NonmonetaryExchangeInput,
} from "@erp/core/application";
import {
  fa31Contrasts as cases,
  fa31Grid,
  fa31NonmonetaryExchange as fa31,
} from "@erp/core/textbook";
import { describe, expect, it } from "vitest";
import { branchOf, everyBranch } from "../../core/test/support/nonmonetary-exchange.ts";
import { demoInterpretAnswer } from "../src/demo-ai-interpret.ts";
import { searchEntries } from "./support/demo-answer-search-scopes.ts";
import { startsOf } from "./support/demo-answer-search-suite.ts";
import {
  NEVER,
  nonmonetaryExchangeContext,
} from "./support/demo-answer-cases-nonmonetary-exchange.ts";
import { claimExpectations } from "./support/nonmonetary-exchange-claim-patterns.ts";

// FAMA-62 (D1240) AC 5–6: the demo answer quotes the context's own figures in the task book's
// order, in both languages, without restating the entry; each claim value's sentence appears
// only in that value's cases, with and without the principles (S63 rule 31). The Copilot
// instruction's side is in http/ai-interpret-fa-s70-nonmonetary-exchange.test.ts.
type Language = "zh" | "en";
const answer = (language: Language, input: NonmonetaryExchangeInput, teaching = true) =>
  demoInterpretAnswer({
    ...nonmonetaryExchangeContext(input, language),
    teaching,
  } satisfies AiInterpretContext);
const everyAnswer = (input: NonmonetaryExchangeInput) =>
  (["zh", "en"] as const).flatMap((language) =>
    [true, false].map((teaching) => answer(language, input, teaching)),
  );

const named = [
  ["sample", fa31.inputs],
  ...Object.entries(cases).map(([name, example]) => [name, example.inputs]),
  ...fa31Grid.map(({ inputs }, at) => [`grid cell ${at + 1}`, inputs]),
] as [string, NonmonetaryExchangeInput][];
const claimCases = named.map(
  ([name, input]) => [name, input, nonmonetaryExchangeContext(input).result.claims] as const,
);

/**
 * Every amount as wide as the renderer can quote it (rule 35): C, F and the boot at
 * 999,999,999.99, T at 99,999,999.99, the ratio at 24.99%, both costs at 1,433,333,333.30 and
 * the loss at 999,999,999.98. The claims and the comparison are set apart from these figures:
 * the bound is of the text.
 */
const wide = "999999999.99";
const widestCost = "1433333333.30";
const directions = ["none", "paid", "received"] as const;
const reachable: readonly NonmonetaryExchangeClaims[] = [
  ...(["gain", "loss", "none"] as const).map(
    (gainLoss) => ({ basis: "fairValue", gainLoss }) as const,
  ),
  { basis: "carryingAmount", gainLoss: "none" },
];

function lengthOf(language: Language, teaching: boolean, claims: NonmonetaryExchangeClaims) {
  return directions.flatMap((bootDirection) =>
    [{ cost: widestCost, gain: "0.00" }, null].map((alternative) => {
      const boot = bootDirection === "none" ? {} : { boot: wide };
      const basis = claims.basis === "fairValue" ? "yes" : "no";
      const input = {
        fairValueBasis: basis,
        carryingAmount: wide,
        fairValue: wide,
        bootDirection,
        ...boot,
        fees: "99999999.99",
      } as NonmonetaryExchangeInput;
      const result = {
        basis: claims.basis,
        bootRatio: "24.99%",
        cost: widestCost,
        gain: "-999999999.98",
        alternative,
        claims,
      };
      const context = { scope: "nonmonetaryExchange", language, teaching, input, result } as const;
      return demoInterpretAnswer(context satisfies AiInterpretContext).length;
    }),
  );
}

/** D990 structural bound per language × teaching over every claim × direction × comparison. */
function nonmonetaryExchangeStructuralBounds(): Record<string, number> {
  const bounds: Record<string, number> = {};
  for (const language of ["zh", "en"] as const)
    for (const teaching of [true, false])
      bounds[`${language}${teaching ? "+principles" : ""}`] = Math.max(
        ...reachable.flatMap((claims) => lengthOf(language, teaching, claims)),
      );
  return bounds;
}

describe("demoNonmonetaryExchange", () => {
  it("the sample: the facts and ratio, the basis and cost, the gain, the comparison, principles", () => {
    const zh = answer("zh", fa31.inputs);
    expect(zh).toMatch(/^演示解读/u);
    const parts = [
      "换出资产账面价值 600,000.00，公允价值 750,000.00，支付补价 50,000.00，相关税费 10,000.00。",
      "补价比例 6.25%，低于 25%，属于非货币性资产交换。",
      "以公允价值为基础计量：换入资产成本 = 换出资产公允价值 + 支付的补价 − 收到的补价 + 相关税费 = 810,000.00。",
      "公允价值高于账面价值，差额 150,000.00 贷记资产处置损益。",
      "对照：以账面价值为基础时，换入资产成本为 660,000.00。",
      "会计原理：",
    ];
    for (const part of parts) expect(zh).toContain(part);
    const order = parts.map((part) => zh.indexOf(part));
    expect(order).toEqual([...order].sort((a, b) => a - b));
    expect(zh).not.toMatch(/借：|贷：|合计/u);
    expect(answer("en", fa31.inputs)).toContain(
      "Carrying amount given up 600,000.00, fair value 750,000.00, boot paid 50,000.00, related taxes 10,000.00.",
    );
  });

  it("c says no gain or loss once; k says the comparison does not apply", () => {
    const c = answer("zh", cases.carryingBasis.inputs);
    expect(c.match(/不确认损益/gu)).toHaveLength(2); // the basis sentence and the principle
    expect(c).toContain("对照：以公允价值为基础时，换入资产成本为 810,000.00。");
    expect(answer("zh", cases.alternativeMissing.inputs)).toContain(
      "对照：以账面价值为基础时，换入资产成本不为正，不适用。",
    );
    expect(answer("zh", cases.noBoot.inputs)).toContain("，无补价，");
  });

  it.each(claimCases)("%s says only its own claims' sentences", (_, input, claims) => {
    for (const text of everyAnswer(input)) {
      const { said, unsaid } = claimExpectations(claims);
      for (const pattern of said) expect(text).toMatch(pattern);
      for (const pattern of unsaid) expect(text).not.toMatch(pattern);
      expect(text).not.toMatch(NEVER);
    }
  });

  it("adds the principles only when teaching", () => {
    expect(answer("zh", fa31.inputs, true)).toContain("会计原理");
    expect(answer("zh", fa31.inputs, false)).not.toContain("会计原理");
    expect(answer("en", cases.loss.inputs, true)).toContain("Accounting principles: ");
    expect(answer("en", cases.loss.inputs, false)).not.toContain("Accounting principles: ");
  });

  it("D990 structural bound: every branch at the widest fits in both languages", () => {
    for (const input of [
      cases.widestCost,
      cases.widestLoss,
      cases.widestCarrying,
      cases.widestReceived,
    ])
      for (const text of everyAnswer(input.inputs))
        expect(text.length).toBeLessThanOrEqual(aiInterpretLimits.answer);
    const bounds = nonmonetaryExchangeStructuralBounds();
    const measured = Math.max(
      ...named.flatMap(([, input]) => everyAnswer(input).map((t) => t.length)),
    );
    console.info("FA-31 structural bounds", bounds, "measured max", measured);
    for (const length of Object.values(bounds))
      expect(length).toBeLessThanOrEqual(aiInterpretLimits.answer);
  });

  it("D990: the search's starts cover all 13 branches", () => {
    const entry = searchEntries.find(({ scope }) => scope === "nonmonetaryExchange");
    if (!entry?.claim) throw new Error("nonmonetaryExchange is not registered with its claims");
    const starts = startsOf(entry).map(({ inputs }) => inputs as NonmonetaryExchangeInput);
    expect([...new Set(starts.map(branchOf))].sort()).toEqual([...everyBranch].sort());
  });
});
