import {
  type AiInterpretContext,
  aiInterpretLimits,
  type DebtRestructuringClaims,
  type DebtRestructuringInput,
  debtRestructuringClaimValues,
} from "@erp/core/application";
import {
  fa30Contrasts as cases,
  fa30DebtRestructuring as fa30,
  fa30Equity,
  fa30Grid,
} from "@erp/core/textbook";
import { describe, expect, it } from "vitest";
import { demoInterpretAnswer } from "../src/demo-ai-interpret.ts";
import { claimExpectations } from "./support/debt-restructuring-claim-patterns.ts";
import {
  combination,
  debtRestructuringContext,
  NEVER,
} from "./support/demo-answer-cases-debt-restructuring.ts";
import { searchEntries } from "./support/demo-answer-search-scopes.ts";
import { startsOf } from "./support/demo-answer-search-suite.ts";

// FAMA-59 (D1225 ③) AC 5–6: the demo answer quotes the context's own figures in the task book's
// order, in both languages, without restating the entries; each claim value's sentence appears
// only in that value's cases, with and without the principles (S63 rule 31). The Copilot
// instruction's side is in http/ai-interpret-fa-s69-debt-restructuring.test.ts.
type Language = "zh" | "en";
const answer = (language: Language, input: DebtRestructuringInput, teaching = true) =>
  demoInterpretAnswer({
    ...debtRestructuringContext(input, language),
    teaching,
  } satisfies AiInterpretContext);
const everyAnswer = (input: DebtRestructuringInput) =>
  (["zh", "en"] as const).flatMap((language) =>
    [true, false].map((teaching) => answer(language, input, teaching)),
  );

const named = [
  ["sample", fa30.inputs],
  ...Object.entries(cases).map(([name, example]) => [name, example.inputs]),
  ...fa30Grid.map(({ inputs }, at) => [`grid cell ${at + 1}`, inputs]),
] as [string, DebtRestructuringInput][];
const claimCases = named.map(
  ([name, input]) => [name, input, debtRestructuringContext(input).result.claims] as const,
);

/**
 * Every amount as wide as the renderer can quote it (rule 35): the claim's B, A, F, K and the
 * creditor's figures at 999,999,999.99 (the cost at 1,099,999,999.98), the shares' fair value,
 * premium and the debtor's gain at 99,999,990,000,000.00 (N 1,000,000,000 × S 99,999.99), the
 * share capital at 100,000,000,000.00. The claims are set apart from these figures: the bound
 * is of the text.
 */
const wide = "999999999.99";
const widest = "99999990000000.00";
const widestInput = {
  balance: wide,
  allowance: wide,
  fairValue: wide,
  fees: "99999999.99",
} as const;

function boundOf(language: Language, teaching: boolean, claims: DebtRestructuringClaims) {
  return (["asset", "equity"] as const).map((method) => {
    const input =
      method === "asset"
        ? ({ method, ...widestInput, inventoryCarrying: wide } as const)
        : ({
            method,
            ...widestInput,
            shares: "1000000000",
            parValue: "100.00",
            sharePrice: "99999.99",
          } as const);
    const debtor =
      method === "asset"
        ? { gain: widest }
        : { fairValue: widest, shareCapital: "100000000000.00", premium: widest, gain: widest };
    const creditor = { carrying: wide, cost: "1099999999.98", gain: wide };
    const result = { method, creditor, debtor, claims };
    const context = { scope: "debtRestructuring", language, teaching, input, result } as const;
    return demoInterpretAnswer(context satisfies AiInterpretContext).length;
  });
}

/** D990 structural bound per language × teaching over all 18 method × claim branches. */
function debtRestructuringStructuralBounds(): Record<string, number> {
  const bounds: Record<string, number> = {};
  const { creditor: creditors, debtor: debtors } = debtRestructuringClaimValues;
  for (const language of ["zh", "en"] as const)
    for (const teaching of [true, false])
      bounds[`${language}${teaching ? "+principles" : ""}`] = Math.max(
        ...creditors.flatMap((creditor) =>
          debtors.flatMap((debtor) => boundOf(language, teaching, { creditor, debtor })),
        ),
      );
  return bounds;
}

describe("demoDebtRestructuring", () => {
  it("the sample: the claim, the creditor's figures and claim, the debtor's, principles", () => {
    const zh = answer("zh", fa30.inputs);
    expect(zh).toMatch(/^演示解读/u);
    const parts = [
      "以资产清偿：应收账款余额 1,000,000.00，坏账准备 100,000.00，放弃债权的公允价值 860,000.00。",
      "债权人受让资产成本 870,000.00，债权账面价值 900,000.00。",
      "放弃债权的公允价值低于账面价值，差额 40,000.00 借记投资收益。",
      "债务人用于清偿的存货账面价值 700,000.00。",
      "债务账面价值与存货账面价值的差额 300,000.00 贷记其他收益—债务重组收益。",
      "会计原理：",
    ];
    for (const part of parts) expect(zh).toContain(part);
    const order = parts.map((part) => zh.indexOf(part));
    expect(order).toEqual([...order].sort((a, b) => a - b));
    expect(zh).not.toMatch(/借：|贷：|应付账款/u);
    expect(answer("en", fa30.inputs)).toContain(
      "Creditor's cost 870,000.00; carrying amount 900,000.00.",
    );
  });

  it("a: the shares' fair value, capital and premium, then the debtor's investment income", () => {
    const zh = answer("zh", cases.equity.inputs);
    expect(zh).toContain(
      "债务人发行 200,000 股，公允价值 860,000.00，股本 200,000.00，股本溢价 660,000.00。",
    );
    expect(zh).toContain("债务账面价值与股份公允价值的差额 140,000.00 贷记投资收益。");
    expect(zh).not.toMatch(/计入资本公积/u);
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
    expect(answer("zh", fa30.inputs, true)).toContain("会计原理");
    expect(answer("zh", fa30.inputs, false)).not.toContain("会计原理");
    expect(answer("en", fa30Equity(), true)).toContain("Accounting principles: ");
    expect(answer("en", fa30Equity(), false)).not.toContain("Accounting principles: ");
  });

  it("D990 structural bound: all 18 branches at the widest fit in both languages", () => {
    for (const input of [cases.widestEquity, cases.widestAsset])
      for (const text of everyAnswer(input.inputs))
        expect(text.length).toBeLessThanOrEqual(aiInterpretLimits.answer);
    const bounds = debtRestructuringStructuralBounds();
    const measured = Math.max(
      ...named.flatMap(([, input]) => everyAnswer(input).map((t) => t.length)),
    );
    console.info("FA-30 structural bounds", bounds, "measured max", measured);
    for (const length of Object.values(bounds))
      expect(length).toBeLessThanOrEqual(aiInterpretLimits.answer);
  });

  it("D990: the search's starts cover all 18 method × claim combinations", () => {
    const entry = searchEntries.find(({ scope }) => scope === "debtRestructuring");
    if (!entry?.claim) throw new Error("debtRestructuring is not registered with its claims");
    const claim = entry.claim as (inputs: unknown) => DebtRestructuringClaims;
    const starts = startsOf(entry).map(({ inputs }) => inputs as DebtRestructuringInput);
    const covered = new Set(starts.map((inputs) => combination(inputs.method, claim(inputs))));
    const all = ["asset", "equity"].flatMap((method) =>
      debtRestructuringClaimValues.creditor.flatMap((creditor) =>
        debtRestructuringClaimValues.debtor.map((debtor) =>
          combination(method, { creditor, debtor }),
        ),
      ),
    );
    expect([...covered].sort()).toEqual(all.sort());
  });
});
