// FAMA-62 (D1240) AC 3, 5 and 7: the interpret scope's whitelist (six result keys, the comparison
// null or two keys, two claims, no status, entries or total), the whole-set rules refused before
// the model is asked, each claim value's words against the 三端措辞 table — what it says and what
// it never says, over every fixed case — and the fixed principle.
import {
  type NonmonetaryExchangeInput,
  nonmonetaryExchangeClaimFigures,
  nonmonetaryExchangeClaimText,
  nonmonetaryExchangePrinciple,
} from "@erp/core/application";
import {
  fa31Contrasts as contrasts,
  fa31Grid,
  fa31NonmonetaryExchange as fa31,
  fa31RuleCases as rules,
  withFa31,
} from "@erp/core/textbook";
import { describe, expect, it } from "vitest";
import {
  nonmonetaryExchangeInstructions,
  nonmonetaryExchangeScope,
} from "../../src/application/ai-interpret-scopes/nonmonetary-exchange.ts";
import { figuresOf } from "../support/nonmonetary-exchange.ts";

type Language = "zh" | "en";
const request = (input: unknown, language: Language = "zh") =>
  ({
    company: "AI",
    month: "2026-01",
    scope: { kind: "nonmonetaryExchange", input },
    teaching: false,
    language,
  }) as const;
const read = (input: unknown, language?: Language) =>
  nonmonetaryExchangeScope.read(undefined, request(input, language) as never);

function claimText(language: Language, input: NonmonetaryExchangeInput) {
  const figures = figuresOf(input);
  return nonmonetaryExchangeClaimText(
    language,
    figures.claims,
    nonmonetaryExchangeClaimFigures(figures),
  );
}

/** Each value's phrase; `none` at fair value has its own sentence. */
const markers = {
  zh: {
    basis: { fairValue: "以公允价值为基础计量", carryingAmount: "以账面价值为基础计量" },
    gainLoss: { gain: "贷记资产处置损益", loss: "借记资产处置损益", none: "公允价值等于账面价值" },
  },
  en: {
    basis: { fairValue: "measured at fair value", carryingAmount: "measured at carrying amount" },
    gainLoss: {
      gain: "is credited to asset disposal",
      loss: "is debited to asset disposal",
      none: "The fair value equals the carrying amount",
    },
  },
} as const;
const never = [
  /营业外|投资收益|增值税|销项|进项|债务重组|多项资产|按公允价值比例|以换入资产公允价值为基础|不低于 25%|会确认/u,
  /non-operating|investment income|output tax|input tax|debt restructuring|several assets|fair value of the asset received|25% or more|would recognise/iu,
];

const cases = [
  ["sample", fa31.inputs],
  ...Object.entries(contrasts).map(([name, example]) => [name, example.inputs]),
  ...fa31Grid.map(({ inputs }, at) => [`grid cell ${at + 1}`, inputs]),
] as [string, NonmonetaryExchangeInput][];

describe("FA-31 claim words (三端措辞)", () => {
  it.each(cases)("%s says only its own values' words, in Chinese and English", (_, input) => {
    const { claims } = figuresOf(input);
    const shownGainLoss = claims.basis === "fairValue" ? claims.gainLoss : undefined;
    for (const language of ["zh", "en"] as const) {
      const text = claimText(language, input);
      const all = `${text.basis}${text.gainLoss}${text.alternative}`;
      for (const [value, words] of Object.entries(markers[language].basis)) {
        expect(text.basis.includes(words), words).toBe(value === claims.basis);
      }
      for (const [value, words] of Object.entries(markers[language].gainLoss)) {
        expect(all.includes(words), words).toBe(value === shownGainLoss);
      }
      for (const words of never) expect(all).not.toMatch(words);
    }
  });

  it("quotes the sample's cost, gain and comparison", () => {
    expect(claimText("zh", fa31.inputs)).toEqual({
      basis:
        "具有商业实质且公允价值能够可靠计量，以公允价值为基础计量：换入资产成本 = 换出资产公允价值 + 支付的补价 − 收到的补价 + 相关税费 = 810000.00。",
      gainLoss: "公允价值高于账面价值，差额 150000.00 贷记资产处置损益。",
      alternative: "对照：以账面价值为基础时，换入资产成本为 660000.00。",
    });
  });

  it("b quotes the loss unsigned; c says no gain or loss and the fair-value comparison; k does not apply", () => {
    expect(claimText("zh", contrasts.loss.inputs).gainLoss).toBe(
      "公允价值低于账面价值，差额 50000.00 借记资产处置损益。",
    );
    const c = claimText("zh", contrasts.carryingBasis.inputs);
    expect([c.gainLoss, c.alternative]).toEqual([
      "",
      "对照：以公允价值为基础时，换入资产成本为 810000.00。",
    ]);
    expect(c.basis).toMatch(/= 660000\.00，不确认损益。$/u);
    expect(claimText("en", contrasts.alternativeMissing.inputs).alternative).toBe(
      "For comparison, the carrying-amount basis does not apply: its cost would not be positive.",
    );
  });

  it("the fixed principle names both denominators and both bases, and never the forbidden words", () => {
    expect(nonmonetaryExchangePrinciple("zh")).toMatch(
      /CAS 7.*支付的补价 ÷（支付的补价 \+ 换出资产公允价值）.*收到的补价 ÷ 换出资产公允价值.*低于 25%.*以账面价值为基础计量，不确认损益.*不含增值税。$/u,
    );
    expect(nonmonetaryExchangePrinciple("en")).toMatch(/CAS 7.*below 25%.*VAT excluded\.$/u);
    for (const language of ["zh", "en"] as const) {
      const text = nonmonetaryExchangePrinciple(language).replace(/不含增值税|VAT excluded/u, "");
      for (const words of never) expect(text).not.toMatch(words);
    }
  });
});

describe("FA-31 interpret scope (D1240)", () => {
  it.each([
    ["the sample", fa31.inputs, ["cost", "gain"]],
    ["k", contrasts.alternativeMissing.inputs, null],
  ] as const)("%s: the context result is the whitelist", async (_, input, alternative) => {
    const context = await read(input);
    expect(Object.keys(context)).toEqual(["scope", "teaching", "language", "input", "result"]);
    expect(Object.keys(context.input)).toEqual(Object.keys(input));
    const result = context.result as Record<string, object | null>;
    expect(Object.keys(result)).toEqual([
      "basis",
      "bootRatio",
      "cost",
      "gain",
      "alternative",
      "claims",
    ]);
    expect(result.alternative && Object.keys(result.alternative)).toEqual(alternative);
    expect(Object.keys(result.claims ?? {})).toEqual(["basis", "gainLoss"]);
    expect(JSON.stringify(context)).not.toMatch(/"status"|"entries"|"total"/u);
  });

  it("accepts exactly the shown keys without field issues; a broken whole-set rule still reads", async () => {
    const accepts = (input: unknown) => nonmonetaryExchangeScope.accepts(request(input) as never);
    expect(accepts(fa31.inputs)).toBe(true);
    expect(accepts({ ...fa31.inputs, result: fa31.expected })).toBe(false);
    expect(accepts(withFa31({ fees: "" }))).toBe(false);
    expect(accepts(rules.bothRules.inputs)).toBe(true);
  });

  it.each(Object.entries(rules))(
    "%s: refused with its codes in order, no claims",
    async (_, rule) => {
      const context = await read(rule.inputs);
      const refused = nonmonetaryExchangeScope.refusal(context as never);
      expect(refused).toEqual(rule.codes.map((code) => ({ path: [], code })));
      expect(nonmonetaryExchangeScope.claims(context as never)).toBe("");
    },
  );

  it("a calculated result is not refused; the Copilot claims instruction reads result.claims", async () => {
    const context = await read(contrasts.loss.inputs, "en");
    expect(nonmonetaryExchangeScope.refusal(context as never)).toBeUndefined();
    const instruction = nonmonetaryExchangeScope.claims(context as never);
    expect(instruction).toContain(markers.en.gainLoss.loss);
    expect(instruction).not.toContain(markers.en.gainLoss.gain);
    expect(instruction).toContain("at carrying amount the cost would be 660000.00");
    expect(nonmonetaryExchangeInstructions).toContain(nonmonetaryExchangePrinciple("en"));
  });
});
