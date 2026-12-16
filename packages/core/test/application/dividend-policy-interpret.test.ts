// FAMA-68 (D1265) AC 4 and 5: the interpret scope's whitelist (exactly eight result keys, two
// claims, no status), the request-scope wiring (registry, server schema, request check), each
// claim value's words against the 三端措辞 table — what it says and what it never says, over every
// fixed case — and the teaching paragraph's three sentences in Chinese and English.
import { type DividendPolicyInput, dividendPolicyTeaching } from "@erp/core/application";
import {
  ma28Contrasts as contrasts,
  ma28DividendPolicy as ma28,
  withMa28,
} from "@erp/core/textbook";
import { describe, expect, it } from "vitest";
import {
  dividendPolicyInstructions,
  dividendPolicyScope,
} from "../../src/application/ai-interpret-scopes/dividend-policy.ts";
import { checkedInterpretRequest } from "../../src/application/ai-interpret-scopes/index.ts";
import { interpretScopes } from "../../src/application/ai-interpret-scopes/registry.ts";
import { aiInterpretServerRequestSchema } from "../../src/contracts/ai-interpret-request.ts";
import { claimText, figuresOf, type Language } from "../support/dividend-policy.ts";

const request = (input: unknown, language: Language = "zh") =>
  ({
    company: "AI",
    month: "2026-01",
    scope: { kind: "dividendPolicy", input },
    teaching: false,
    language,
  }) as const;
const read = (input: unknown, language?: Language) =>
  dividendPolicyScope.read(undefined, request(input, language) as never);

/** Each value's phrase, per claim. */
const markers = {
  zh: {
    residual: { pays: "作为股利发放", none: "按剩余股利政策不发放股利" },
    comparison: {
      residual_higher: "剩余股利政策的股利多",
      fixed_higher: "固定股利支付率政策的股利多",
      equal: "两种政策的股利相同",
    },
  },
  en: {
    residual: { pays: "as dividends", none: "the residual policy pays no dividend" },
    comparison: {
      // The leading "; " keeps them apart from the residual sentences' "the residual policy pays no".
      residual_higher: "; the residual policy pays",
      fixed_higher: "; the fixed payout policy pays",
      equal: "both policies pay the same dividend",
    },
  },
} as const;
/** The 不说 list for every result (D1265 ⑥). */
const never = {
  zh: /稳定增长|低正常股利|额外股利|股票股利|股票分割|股票回购|税差|信号|一鸟在手|每股股利|最优股利|更好|法定公积金|现金是否充足/u,
  en: /steadily growing|constant dividend|low regular|extra dividend|stock dividend|stock split|repurchase|tax differential|signal|bird in the hand|per share|optimal|better|statutory|enough cash/iu,
};

const cases = [
  ["sample", ma28.inputs],
  ...Object.entries(contrasts).map(([name, example]) => [name, example.inputs]),
] as [string, DividendPolicyInput][];

describe("MA-28 claim words (三端措辞)", () => {
  it.each(cases)("%s says only its own values' words, in Chinese and English", (_, input) => {
    const { claims } = figuresOf(input);
    for (const language of ["zh", "en"] as const) {
      const text = claimText(language, input).join("");
      for (const [value, words] of Object.entries(markers[language].residual))
        expect(text.includes(words), words).toBe(value === claims.residual);
      for (const [value, words] of Object.entries(markers[language].comparison))
        expect(text.includes(words), words).toBe(value === claims.comparison);
      expect(text).not.toMatch(never[language]);
    }
  });

  it("none says new equity exactly when Xr > 0 (a and h raise it, b does not)", () => {
    const raises = (input: DividendPolicyInput) => claimText("zh", input)[0]?.includes("还需外部");
    expect(
      [contrasts.shortfall, contrasts.neitherPays, contrasts.exact].map(({ inputs }) =>
        raises(inputs),
      ),
    ).toEqual([true, true, false]);
  });

  it("the teaching paragraph is the task book's three sentences, never the forbidden words", () => {
    expect(dividendPolicyTeaching("zh")).toEqual([
      "剩余股利政策：目标资本结构决定投资所需的权益资金，净利润先满足它，剩余部分才作为股利发放。",
      "固定股利支付率政策：每年按净利润的固定比例发放股利，股利随利润变动。",
      "两种政策下，本年股利加留存收益都等于本年净利润。",
    ]);
    expect(dividendPolicyTeaching("en")).toHaveLength(3);
    for (const language of ["zh", "en"] as const)
      expect(dividendPolicyTeaching(language).join("")).not.toMatch(never[language]);
  });
});

describe("MA-28 interpret scope (D1265)", () => {
  it("the context result is the eight-key whitelist, its claims exactly two keys", async () => {
    const context = await read(ma28.inputs);
    expect(Object.keys(context)).toEqual(["scope", "teaching", "language", "input", "result"]);
    expect(context.input).toEqual(ma28.inputs);
    expect(Object.keys(context.result)).toEqual([
      "equityNeed",
      "residualDividend",
      "residualRetained",
      "externalEquity",
      "fixedDividend",
      "fixedRetained",
      "difference",
      "claims",
    ]);
    expect(Object.keys(context.result.claims)).toEqual(["residual", "comparison"]);
    const { status: _, ...whitelisted } = ma28.expected;
    expect(context.result).toEqual(whitelisted);
    expect(JSON.stringify(context)).not.toMatch(/"status"/u);
  });

  it("accepts exactly the four keys without field issues", () => {
    const accepts = (input: unknown) => dividendPolicyScope.accepts(request(input) as never);
    expect(accepts(ma28.inputs)).toBe(true);
    expect(accepts({ ...ma28.inputs, result: ma28.expected })).toBe(false);
    expect(accepts(withMa28({ netIncome: "" }))).toBe(false);
    expect(accepts({ ...ma28.inputs, netIncome: 2000000 })).toBe(false);
  });

  it("the Copilot claims instruction reads result.claims and p; the instructions carry the teaching", async () => {
    const instruction = dividendPolicyScope.claims(
      (await read(contrasts.shortfall.inputs, "en")) as never,
    );
    expect(instruction).toContain(markers.en.residual.none);
    expect(instruction).toContain("80000.00 of new equity");
    expect(instruction).toContain("40.00% of net income");
    expect(instruction).toContain("the fixed payout policy pays 400000.00 more");
    expect(instruction).not.toContain(markers.en.comparison.equal);
    const equal = dividendPolicyScope.claims((await read(contrasts.samePaid.inputs)) as never);
    expect(equal).toContain(markers.en.comparison.equal);
    expect(equal).toContain("46.00% of net income");
    for (const sentence of dividendPolicyTeaching("en"))
      expect(dividendPolicyInstructions).toContain(sentence);
  });
});

describe("MA-28 request-scope wiring (D1265)", () => {
  it("the registry's dividendPolicy entry is this scope", () => {
    expect(interpretScopes.dividendPolicy).toBe(dividendPolicyScope);
    expect(checkedInterpretRequest(request(ma28.inputs) as never)).toBe(dividendPolicyScope);
  });

  it("the request check refuses a field issue, a number or an extra key", () => {
    for (const input of [
      withMa28({ netIncome: "" }),
      { ...ma28.inputs, payoutRatio: 40 },
      { ...ma28.inputs, note: "" },
    ]) {
      expect(() => checkedInterpretRequest(request(input) as never)).toThrow();
    }
  });

  it("the server schema takes the strict four keys and refuses a result or a field issue", () => {
    const parses = (input: unknown) =>
      aiInterpretServerRequestSchema.safeParse(request(input)).success;
    expect(parses(ma28.inputs)).toBe(true);
    expect(parses({ ...ma28.inputs, result: ma28.expected })).toBe(false);
    expect(parses(withMa28({ payoutRatio: "1.001" }))).toBe(false);
    expect(parses(withMa28({ netIncome: "2000000.001" }))).toBe(false);
  });
});
