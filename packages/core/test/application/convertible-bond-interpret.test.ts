// FAMA-85 (D1327) AC 4 and 5: the interpret scope's whitelist (the seven figures and the claims,
// no status, no year table, the twelve inputs only in `input`), the whole-set rules r1–r5 refused
// before the model is asked (200 with invalid, no model call), the request-scope wiring (registry
// right after `portfolioRisk`, server schema, request check), the claims instruction carrying the
// method and claim sentences, each claim value's words against the 三端措辞 table — what it says
// and what it never says, over every fixed case — and the teaching paragraph's three sentences in
// Chinese and English.
import {
  AiInterpretService,
  type ConvertibleBondFinancingInput,
  convertibleBondTeaching,
  readInterpretContext,
} from "@erp/core/application";
import { convertibleBondResultKeys } from "@erp/core/contracts/convertible-bond";
import {
  ma39Contrasts as contrasts,
  ma39ConvertibleBond as ma39,
  ma39FieldErrors,
  ma39RuleBreaks,
} from "@erp/core/textbook";
import { describe, expect, it } from "vitest";
import {
  convertibleBondInstructions,
  convertibleBondScope,
} from "../../src/application/ai-interpret-scopes/convertible-bond.ts";
import { checkedInterpretRequest } from "../../src/application/ai-interpret-scopes/index.ts";
import { interpretScopes } from "../../src/application/ai-interpret-scopes/registry.ts";
import { aiInterpretServerRequestSchema } from "../../src/contracts/ai-interpret-request.ts";
import { claimText, figuresOf, type Language, shownOf } from "../support/convertible-bond.ts";

const request = (input: unknown, language: Language = "zh") =>
  ({
    company: "AI",
    month: "2026-01",
    scope: { kind: "convertibleBond", input },
    teaching: false,
    language,
  }) as const;
const read = (input: unknown, language?: Language) =>
  convertibleBondScope.read(undefined, request(input, language) as never);
const refusalOf = (issues: readonly string[]) => ({
  status: "invalid",
  issues: issues.map((code) => ({ path: [], code })),
});

/** Each claim value's phrase. */
const markers = {
  zh: {
    convert: "投资者选择转换",
    redeem: "投资者接受赎回",
    within: "在可接受区间内",
    tooLow: "投资者不会购买",
    tooHigh: "发行人不会发行",
  },
  en: {
    convert: "so the investor converts",
    redeem: "so the investor takes the call price",
    within: "within the acceptable range",
    tooLow: "so investors will not buy",
    tooHigh: "so the issuer will not issue",
  },
} as const;
/** The 不说 list for every result (D1327 三端措辞, this page's NEVER list), teaching included. */
const never = {
  zh: /负债成分|权益成分|分录|摊余成本|稀释|每股收益|认股权证|一定上涨|保证|应当|建议/u,
  en: /liability component|equity component|journal|amortised cost|dilut|earnings per share|warrant|guarantee|\bshould\b|recommend/iu,
};

const cases = [
  ["sample", ma39.inputs],
  ...Object.entries(contrasts).map(([name, example]) => [name, example.inputs]),
] as [string, ConvertibleBondFinancingInput][];

describe("MA-39 claim words (三端措辞)", () => {
  it.each(cases)("%s says only its own values' words, in Chinese and English", (_, input) => {
    const said = Object.values(figuresOf(input).claims) as string[];
    for (const language of ["zh", "en"] as const) {
      const text = claimText(language, input).join("");
      for (const [value, words] of Object.entries(markers[language]))
        expect(text.includes(words), words).toBe(said.includes(value));
      const full = [text, ...convertibleBondTeaching(language)].join("");
      expect(full).not.toMatch(never[language]);
    }
  });

  it("the teaching paragraph is the task book's three sentences", () => {
    expect(convertibleBondTeaching("zh")).toEqual([
      "底线价值是纯债券价值与转换价值中的较大者。",
      "税前筹资成本是使投资者各年现金流现值等于发行价格的折现率。",
      "它高于普通债券利率投资者才会购买，低于税前股权成本发行人才会发行。",
    ]);
    expect(convertibleBondTeaching("en")).toEqual([
      "The floor value is the larger of the straight-bond value and the conversion value.",
      "The pre-tax cost is the rate that prices the investor's cash flows at the issue price.",
      "Investors buy only above the straight-bond rate; the issuer issues only below the pre-tax cost of equity.",
    ]);
  });
});

describe("MA-39 interpret scope (D1327)", () => {
  it("the context result is the whitelist, its claims exactly two keys", async () => {
    const context = await read(ma39.inputs, "en");
    expect(Object.keys(context)).toEqual(["scope", "teaching", "language", "input", "result"]);
    expect([context.scope, context.teaching, context.language]).toEqual([
      "convertibleBond",
      false,
      "en",
    ]);
    expect(context.input).toEqual(ma39.inputs);
    const { result } = context;
    if ("status" in result) throw new Error("expected figures");
    expect(Object.keys(result)).toEqual([...convertibleBondResultKeys, "claims"]);
    expect(Object.keys(result.claims)).toEqual(["conversion", "range"]);
    const { status: _, ...whitelisted } = shownOf(ma39.inputs);
    expect(result).toEqual(whitelisted);
    expect(JSON.stringify(context)).not.toMatch(/"status"|"years"/u);
    for (const field of Object.keys(ma39.inputs)) expect(result).not.toHaveProperty(field);
  });

  it("accepts the twelve keys without field issues; a broken whole-set rule still reads", () => {
    const accepts = (input: unknown) => convertibleBondScope.accepts(request(input) as never);
    expect(accepts(ma39.inputs)).toBe(true);
    expect(accepts({ ...ma39.inputs, result: ma39.expected })).toBe(false);
    for (const { inputs } of ma39FieldErrors) expect(accepts(inputs)).toBe(false);
    expect(accepts({ ...ma39.inputs, term: 10 })).toBe(false);
    for (const { inputs } of ma39RuleBreaks) expect(accepts(inputs)).toBe(true);
  });

  it.each(ma39RuleBreaks.map((example) => [example.issues.join(", "), example] as const))(
    "%s: refused with its rule, no claims",
    async (_, { inputs, issues }) => {
      const context = await read(inputs);
      expect(context.result).toEqual(refusalOf(issues));
      expect(convertibleBondScope.refusal(context as never)).toEqual(refusalOf(issues).issues);
      expect(convertibleBondScope.claims(context as never)).toBe("");
    },
  );

  it("r1–r5 are answered invalid without asking the model; each fixed case asks it once", async () => {
    const calls = { count: 0 };
    const port = {
      complete: async () => {
        calls.count += 1;
        return "answer";
      },
    };
    const interpret = (input: unknown) => {
      const sent = request(input);
      const reads = { context: () => readInterpretContext(undefined as never, sent as never) };
      return new AiInterpretService(reads, port as never).interpret(sent as never);
    };
    for (const { inputs, issues } of ma39RuleBreaks)
      expect(await interpret(inputs)).toEqual(refusalOf(issues));
    expect(calls.count).toBe(0);
    for (const [name, input] of cases)
      expect(await interpret(input), name).toEqual({ status: "answer", text: "answer" });
    expect(calls.count).toBe(cases.length);
  });

  it("a calculated result is not refused; the claims instruction has the claim sentences", async () => {
    const instructionOf = async (input: ConvertibleBondFinancingInput) => {
      const context = await read(input, "en");
      expect(convertibleBondScope.refusal(context as never)).toBeUndefined();
      return convertibleBondScope.claims(context as never);
    };
    expect(await instructionOf(ma39.inputs)).toBe(
      "Claims allowed for this result: Coupon 100.00 a year; floor value 1402.59 at year 8; the investor's IRR, the pre-tax cost, is 13.14%; pre-tax cost of equity = 15.00% ÷ (1 − 25.00%) = 20.00%. At year 8 the conversion value 1402.59 is above the call price 1050.00, so the investor converts. On this page's basis, the pre-tax cost 13.14% is above the straight-bond rate 12.00% and below the pre-tax cost of equity 20.00%: within the acceptable range.",
    );
    expect(await instructionOf(contrasts.redeemed.inputs)).toContain(markers.en.redeem);
    expect(await instructionOf(contrasts.doubleRatio.inputs)).toContain(markers.en.tooHigh);
    for (const sentence of convertibleBondTeaching("en"))
      expect(convertibleBondInstructions).toContain(sentence);
    expect(convertibleBondInstructions).not.toMatch(never.en);
  });
});

describe("MA-39 request-scope wiring (D1327)", () => {
  it("the registry's convertibleBond entry is this scope, right after definedBenefitPlan", () => {
    expect(interpretScopes.convertibleBond).toBe(convertibleBondScope);
    expect(checkedInterpretRequest(request(ma39.inputs) as never)).toBe(convertibleBondScope);
    const kinds = Object.keys(interpretScopes);
    expect(kinds.indexOf("convertibleBond")).toBe(kinds.indexOf("definedBenefitPlan") + 1);
  });

  it("the request check refuses a field issue, a number or an extra key", () => {
    for (const input of [
      ma39FieldErrors[0]?.inputs,
      { ...ma39.inputs, term: 10 },
      { ...ma39.inputs, note: "" },
    ]) {
      expect(() => checkedInterpretRequest(request(input) as never)).toThrow();
    }
  });

  it("the server schema takes the twelve keys, refusing a result or any field issue", () => {
    const parses = (input: unknown) =>
      aiInterpretServerRequestSchema.safeParse(request(input)).success;
    expect(parses(ma39.inputs)).toBe(true);
    for (const { inputs } of ma39RuleBreaks) expect(parses(inputs)).toBe(true);
    expect(parses({ ...ma39.inputs, result: ma39.expected })).toBe(false);
    const { equityCost: _, ...missing } = ma39.inputs;
    expect(parses(missing)).toBe(false);
    for (const { inputs, issues } of ma39FieldErrors)
      expect(parses(inputs), issues.join(", ")).toBe(false);
  });
});
