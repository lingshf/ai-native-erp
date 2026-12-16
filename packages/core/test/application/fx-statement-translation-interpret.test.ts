// FAMA-63 (D1251) AC 3, 5 and 7: the interpret scope's whitelist (exactly eight result keys, one
// claim, no status, equity or foreign comparison), nothing refused after the schema, each claim
// value's words against the 三端措辞 table — what it says and what it never says, over every
// fixed case — the net profit's three wordings and the fixed principle.
import {
  type FxStatementTranslationInput,
  fxStatementTranslationClaimText,
  fxStatementTranslationNetProfitText,
  fxStatementTranslationPrinciple,
} from "@erp/core/application";
import { fa32Contrasts as contrasts, fa32FxStatementTranslation as fa32 } from "@erp/core/textbook";
import { describe, expect, it } from "vitest";
import {
  fxStatementTranslationInstructions,
  fxStatementTranslationScope,
} from "../../src/application/ai-interpret-scopes/fx-statement-translation.ts";
import { figuresOf } from "../support/fx-statement-translation.ts";

type Language = "zh" | "en";
const request = (input: unknown, language: Language = "zh") =>
  ({
    company: "AI",
    month: "2026-01",
    scope: { kind: "fxStatementTranslation", input },
    teaching: false,
    language,
  }) as const;
const read = (input: unknown, language?: Language) =>
  fxStatementTranslationScope.read(undefined, request(input, language) as never);

function claimText(language: Language, input: FxStatementTranslationInput) {
  const { claims, translationDifference } = figuresOf(input);
  return fxStatementTranslationClaimText(language, claims, translationDifference);
}

/** Each value's phrase. */
const markers = {
  zh: { gain: "贷记其他综合收益", loss: "借记其他综合收益", none: "本年外币报表折算差额为 0" },
  en: {
    gain: "credited to other comprehensive income",
    loss: "debited to other comprehensive income",
    none: "no translation difference",
  },
} as const;
const never = [
  /汇兑|财务费用|计入当期损益|少数股东|处置|恶性通货膨胀|盈余公积|股利|汇率相同|汇率不变|高于平均汇率/u,
  /exchange gain|exchange loss|finance cost|profit or loss|non-controlling|disposal|hyperinflation|dividend|equal rates|above the average/iu,
];

const cases = [
  ["sample", fa32.inputs],
  ...Object.entries(contrasts).map(([name, example]) => [name, example.inputs]),
] as [string, FxStatementTranslationInput][];

describe("FA-32 claim words (三端措辞)", () => {
  it.each(cases)("%s says only its own value's words, in Chinese and English", (_, input) => {
    const { claims } = figuresOf(input);
    for (const language of ["zh", "en"] as const) {
      const text = claimText(language, input);
      for (const [value, words] of Object.entries(markers[language])) {
        expect(text.includes(words), words).toBe(value === claims.differenceSign);
      }
      for (const words of never) expect(text).not.toMatch(words);
    }
  });

  it("quotes the sample's difference; a's unsigned; b names no amount", () => {
    expect(claimText("zh", fa32.inputs)).toBe("本年外币报表折算差额 165000.00，贷记其他综合收益。");
    expect(claimText("zh", contrasts.lowerClosingRate.inputs)).toBe(
      "本年外币报表折算差额 75000.00，借记其他综合收益。",
    );
    expect(claimText("en", contrasts.noDifference.inputs)).toBe(
      "There is no translation difference this year.",
    );
  });

  it("the net profit is worded by the typed sign: profit, loss unsigned, or 0", () => {
    const said = ["150000.00", "-150000.00", "0", "-0.00"].map((amount) =>
      fxStatementTranslationNetProfitText("zh", amount),
    );
    expect(said).toEqual([
      "本年净利润 150000.00",
      "本年净亏损 150000.00",
      "本年净利润为 0",
      "本年净利润为 0",
    ]);
    expect(fxStatementTranslationNetProfitText("en", "-0.01")).toBe("net loss 0.01");
  });

  it("the fixed principle names the three rates and the balancing figure, never the forbidden words", () => {
    expect(fxStatementTranslationPrinciple("zh")).toMatch(
      /CAS 19.*期末汇率.*历史汇率.*平均汇率.*倒挤数.*其他综合收益/u,
    );
    expect(fxStatementTranslationPrinciple("en")).toMatch(
      /CAS 19.*closing rate.*historical rates.*average rate.*balancing figure/u,
    );
    for (const language of ["zh", "en"] as const) {
      for (const words of never)
        expect(fxStatementTranslationPrinciple(language)).not.toMatch(words);
    }
  });
});

describe("FA-32 interpret scope (D1251)", () => {
  it("the context result is the eight-key whitelist", async () => {
    const context = await read(fa32.inputs);
    expect(Object.keys(context)).toEqual(["scope", "teaching", "language", "input", "result"]);
    expect(Object.keys(context.input)).toEqual(Object.keys(fa32.inputs));
    expect(Object.keys(context.result)).toEqual([
      "assets",
      "liabilities",
      "paidInCapital",
      "netProfit",
      "closingRetainedEarnings",
      "closingTranslationDifference",
      "translationDifference",
      "claims",
    ]);
    expect(context.result.claims).toEqual({ differenceSign: "gain" });
    expect(JSON.stringify(context)).not.toMatch(/"status"|"equity"|"foreign/u);
  });

  it("accepts exactly the nine keys without field issues; negative net assets still read", () => {
    const accepts = (input: unknown) =>
      fxStatementTranslationScope.accepts(request(input) as never);
    expect(accepts(fa32.inputs)).toBe(true);
    expect(accepts({ ...fa32.inputs, result: fa32.expected })).toBe(false);
    expect(accepts({ ...fa32.inputs, totalAssets: "" })).toBe(false);
    expect(accepts(contrasts.negativeNetAssets.inputs)).toBe(true);
    expect(fxStatementTranslationScope).not.toHaveProperty("refusal");
  });

  it("the Copilot claims instruction reads result.claims and the typed net profit", async () => {
    const context = await read(contrasts.netLossLowerRate.inputs, "en");
    const instruction = fxStatementTranslationScope.claims(context as never);
    expect(instruction).toContain("Say the net loss 150000.00.");
    expect(instruction).toContain(markers.en.loss);
    expect(instruction).not.toContain(markers.en.gain);
    expect(instruction).toContain("is 122500.00; the statement balances");
    expect(fxStatementTranslationInstructions).toContain(fxStatementTranslationPrinciple("en"));
  });
});
