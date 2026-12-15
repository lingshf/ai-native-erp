// FAMA-60 (D1232 ③④) AC 4 and 6: the interpret scope's whitelist (four result keys, each column
// six, one claim), each decision's words against the 三端措辞 table — what it says and what it
// never says, the sample and cases a, b and v100 included — and the teaching principle.
import {
  type CreditPolicyInput,
  creditPolicyClaimFigures,
  creditPolicyClaimText,
  creditPolicyItems,
  creditPolicyPrinciple,
} from "@erp/core/application";
import {
  ma25Contrasts as contrasts,
  ma25CreditPolicy as ma25,
  ma25Inputs,
  withMa25,
} from "@erp/core/textbook";
import { describe, expect, it } from "vitest";
import {
  creditPolicyInstructions,
  creditPolicyScope,
} from "../../src/application/ai-interpret-scopes/credit-policy.ts";
import { figuresOf } from "../support/credit-policy.ts";

type Language = "zh" | "en";
const request = (input: unknown, language: Language = "zh") =>
  ({
    company: "AI",
    month: "2026-01",
    scope: { kind: "creditPolicy", input },
    teaching: false,
    language,
  }) as const;

const claimText = (language: Language, input: CreditPolicyInput) => {
  const figures = figuresOf(input);
  return creditPolicyClaimText(language, figures.claims, creditPolicyClaimFigures(figures));
};

/** Each decision's phrase. */
const markers = {
  zh: { adopt: "应采用拟改", indifferent: "无法区分", keep: "应维持现行" },
  en: {
    adopt: "adopt the proposed",
    indifferent: "cannot tell them apart",
    keep: "keep the current",
  },
} as const;
const never = [
  /销售增加就应|实际支付的利息|法定|存货|应付账款|增值税|所得税/u,
  /more sales (?:alone )?justify|interest actually paid|statutory|inventory|payables|VAT|income tax/iu,
];

const cases = [
  ["sample", ma25.inputs],
  ...Object.entries(contrasts).map(([name, example]) => [name, example.inputs]),
] as [string, CreditPolicyInput][];

describe("MA-25 claim words (三端措辞)", () => {
  it.each(cases)("%s says only its own decision's words, in Chinese and English", (_, input) => {
    const { decision } = figuresOf(input).claims;
    for (const language of ["zh", "en"] as const) {
      const text = claimText(language, input);
      for (const [value, words] of Object.entries(markers[language])) {
        expect(text.includes(words), words).toBe(value === decision);
      }
      expect(text).not.toMatch(never[language === "zh" ? 0 : 1]);
    }
  });

  it("quotes the unsigned difference: the sample adopts, b keeps by a cent", () => {
    expect(claimText("zh", ma25.inputs)).toBe(
      "拟改方案的税前损益比现行方案多 1664000.00，应采用拟改的信用政策。",
    );
    expect(claimText("zh", contrasts.oneCentWorse.inputs)).toBe(
      "拟改方案的税前损益比现行方案少 0.01，应维持现行信用政策。",
    );
    expect(claimText("zh", contrasts.equal.inputs)).toBe(
      "两个方案的税前损益相等，仅凭本页的计算无法区分。",
    );
  });

  it("the principle names the opportunity cost, the 360-day year and the collection period", () => {
    expect(creditPolicyPrinciple("zh")).toMatch(/机会成本.*变动成本率.*360 天.*平均收现期/u);
    expect(creditPolicyPrinciple("en")).toMatch(
      /opportunity cost.*variable cost.*360 days.*Collection days/u,
    );
    expect(creditPolicyPrinciple("en").length).toBeLessThanOrEqual(220);
    expect(creditPolicyPrinciple("zh")).not.toMatch(never[0]);
    expect(creditPolicyPrinciple("en")).not.toMatch(never[1]);
  });
});

describe("MA-25 interpret scope (D1232 ④)", () => {
  it("the context result is the whitelist", async () => {
    const context = await creditPolicyScope.read(undefined, request(ma25.inputs) as never);
    expect(Object.keys(context)).toEqual(["scope", "teaching", "language", "input", "result"]);
    expect(context.input).toEqual(ma25Inputs);
    expect(Object.keys(context.result)).toEqual(["current", "proposed", "delta", "claims"]);
    for (const column of [context.result.current, context.result.proposed, context.result.delta]) {
      expect(Object.keys(column)).toEqual([...creditPolicyItems]);
    }
    expect(context.result.claims).toEqual({ decision: "adopt" });
    expect(JSON.stringify(context)).not.toMatch(/"status"/u);
  });

  it("accepts exactly the fourteen inputs, without field issues or an attached result", () => {
    const accepts = (input: unknown) => creditPolicyScope.accepts(request(input) as never);
    expect(accepts(ma25.inputs)).toBe(true);
    expect(accepts({ ...ma25.inputs, result: ma25.expected })).toBe(false);
    expect(accepts(withMa25({ current: { discountRate: "0", discountShare: "50" } }))).toBe(false);
  });

  it("the Copilot claims instruction reads result.claims", async () => {
    const context = await creditPolicyScope.read(
      undefined,
      request(contrasts.noMargin.inputs, "en") as never,
    );
    const instruction = creditPolicyScope.claims(context);
    expect(instruction).toContain(markers.en.keep);
    expect(instruction).toContain("780000.00 less");
    expect(instruction).not.toContain(markers.en.adopt);
    expect(creditPolicyInstructions).toContain(creditPolicyPrinciple("en"));
  });
});
