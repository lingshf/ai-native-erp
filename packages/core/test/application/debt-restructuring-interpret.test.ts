// FAMA-59 (D1225 ③④) AC 4 and 6: the interpret scope's whitelist (four result keys, the creditor
// three, the debtor one or four, two claims, no entries), each claim value's words against the
// 三端措辞 table — what it says and what it never says, cases a, b and the sample included — and
// the fixed note.
import {
  type DebtRestructuringInput,
  debtRestructuringClaimFigures,
  debtRestructuringClaimText,
  debtRestructuringPrinciple,
} from "@erp/core/application";
import {
  fa30Contrasts as contrasts,
  fa30DebtRestructuring as fa30,
  fa30Equity,
  fa30Grid,
  withFa30,
} from "@erp/core/textbook";
import { describe, expect, it } from "vitest";
import {
  debtRestructuringInstructions,
  debtRestructuringScope,
} from "../../src/application/ai-interpret-scopes/debt-restructuring.ts";
import { figuresOf } from "../support/debt-restructuring.ts";

type Language = "zh" | "en";
const request = (input: unknown, language: Language = "zh") =>
  ({
    company: "AI",
    month: "2026-01",
    scope: { kind: "debtRestructuring", input },
    teaching: false,
    language,
  }) as const;

function claimText(language: Language, input: DebtRestructuringInput) {
  const figures = figuresOf(input);
  return debtRestructuringClaimText(
    language,
    figures.method,
    figures.claims,
    debtRestructuringClaimFigures(figures),
  );
}

/** Each value's phrase, judged within its own side's sentence. */
const markers = {
  zh: {
    creditor: {
      loss: "公允价值低于账面价值",
      none: "公允价值等于账面价值",
      gain: "公允价值高于账面价值",
    },
    debtor: { gain: "贷记", none: "差额为零", loss: "借记" },
  },
  en: {
    creditor: {
      loss: "is below its carrying amount",
      none: "equals its carrying amount",
      gain: "is above its carrying amount",
    },
    debtor: {
      gain: "is credited to",
      none: "no gain or loss is recognised",
      loss: "is debited to",
    },
  },
} as const;
const never = [
  /营业外支出|信用减值损失|冲回坏账准备|冲减信用减值损失|营业外收入|分为资产转让收益|计入资本公积|计入其他收益|按受让资产的公允价值计量|损失等于|所得税|递延|进项税/u,
  /non-operating|credit impairment|allowance is reversed|reverses? the allowance|asset transfer gain|capital reserve|measured at the assets' (?:own )?fair value|loss equals|income tax|deferred|input VAT/iu,
];

const cases = [
  ["sample", fa30.inputs],
  ...Object.entries(contrasts).map(([name, example]) => [name, example.inputs]),
  ...fa30Grid.map(({ inputs }, at) => [`grid cell ${at + 1}`, inputs]),
] as [string, DebtRestructuringInput][];

describe("FA-30 claim words (三端措辞)", () => {
  it.each(cases)("%s says only its own values' words, in Chinese and English", (_, input) => {
    const { claims } = figuresOf(input);
    for (const language of ["zh", "en"] as const) {
      const text = claimText(language, input);
      for (const side of ["creditor", "debtor"] as const) {
        for (const [value, words] of Object.entries(markers[language][side])) {
          expect(text[side].includes(words), `${side} ${words}`).toBe(value === claims[side]);
        }
      }
      for (const words of never) expect(`${text.creditor}${text.debtor}`).not.toMatch(words);
    }
  });

  it("quotes the sample's gains, and names other income for an asset settlement", () => {
    expect(claimText("zh", fa30.inputs)).toEqual({
      creditor: "放弃债权的公允价值低于账面价值，差额 40000.00 借记投资收益。",
      debtor: "债务账面价值与存货账面价值的差额 300000.00 贷记其他收益—债务重组收益。",
    });
  });

  it("a: the debtor credits investment income; b: the creditor credits investment income", () => {
    expect(claimText("zh", contrasts.equity.inputs).debtor).toBe(
      "债务账面价值与股份公允价值的差额 140000.00 贷记投资收益。",
    );
    expect(claimText("zh", contrasts.creditorGain.inputs).creditor).toMatch(/贷记投资收益/u);
  });

  it("the gains are normalised from the typed text", () => {
    expect(claimText("en", withFa30({ balance: " 01000000 " })).debtor).toBe(
      "The 300000.00 difference between the debt's carrying amount and the inventory's carrying amount is credited to other income (debt restructuring gains).",
    );
  });

  it("the fixed note names the 口径 in both languages and never the forbidden words", () => {
    expect(debtRestructuringPrinciple("zh")).toMatch(
      /CAS 12.*公允价值加相关税费.*投资收益.*其他收益—债务重组收益.*股本溢价.*金额并不对称.*不含增值税/u,
    );
    expect(debtRestructuringPrinciple("en")).toMatch(/CAS 12.*fair value plus fees.*VAT excluded/u);
    for (const language of ["zh", "en"] as const) {
      for (const words of never) expect(debtRestructuringPrinciple(language)).not.toMatch(words);
    }
  });
});

describe("FA-30 interpret scope (D1225 ④)", () => {
  it.each([
    ["asset", fa30.inputs, ["gain"]],
    ["equity", fa30Equity(), ["fairValue", "shareCapital", "premium", "gain"]],
  ] as const)(
    "%s: the context result is the whitelist, without entries",
    async (_, input, debtor) => {
      const context = await debtRestructuringScope.read(undefined, request(input) as never);
      expect(Object.keys(context)).toEqual(["scope", "teaching", "language", "input", "result"]);
      expect(Object.keys(context.input)).toEqual(Object.keys(input));
      expect(Object.keys(context.result)).toEqual(["method", "creditor", "debtor", "claims"]);
      expect(Object.keys(context.result.creditor)).toEqual(["carrying", "cost", "gain"]);
      expect(Object.keys(context.result.debtor)).toEqual(debtor);
      expect(Object.keys(context.result.claims)).toEqual(["creditor", "debtor"]);
      expect(JSON.stringify(context)).not.toMatch(/"status"|"entries"/u);
    },
  );

  it("accepts only the chosen method's keys, without field issues or an attached result", () => {
    const accepts = (input: unknown) => debtRestructuringScope.accepts(request(input) as never);
    expect(accepts(fa30.inputs)).toBe(true);
    expect(accepts(fa30Equity())).toBe(true);
    expect(accepts({ ...fa30.inputs, shares: "200000" })).toBe(false);
    expect(accepts({ ...fa30.inputs, result: fa30.expected })).toBe(false);
    expect(accepts(withFa30({ allowance: "1000000.01" }))).toBe(false);
  });

  it("the Copilot claims instruction reads result.claims", async () => {
    const context = await debtRestructuringScope.read(
      undefined,
      request(contrasts.equityLoss.inputs, "en") as never,
    );
    const instruction = debtRestructuringScope.claims(context);
    const { claims } = figuresOf(contrasts.equityLoss.inputs);
    expect(instruction).toContain(markers.en.creditor[claims.creditor]);
    expect(instruction).toContain(markers.en.debtor.loss);
    expect(instruction).not.toContain(markers.en.debtor.gain);
    expect(debtRestructuringInstructions).toContain(debtRestructuringPrinciple("en"));
  });
});
