// FAMA-86 (D1331) AC 4 and 5: the interpret scope's whitelist (exactly sixteen result keys: the
// fifteen figures and the claims with only `initialDifference` and `disposal`; no status; the ten
// inputs only in `input`; nothing of the company or month), the whole-set rules r1–r4 refused
// before the model is asked (200 with invalid, no model call), the request-scope wiring (registry
// right after `convertibleBond`, the strict ten-key server schema, request check), the claims
// instruction carrying both claim sentences word for word as the recompute output, each claim
// value's words against the 三端措辞 table — what it says and what it never says, over every fixed
// case — and the teaching paragraph's three sentences in Chinese and English.
import {
  AiInterpretService,
  calculateEquityMethodTransition as calculate,
  type EquityMethodTransitionInput,
  equityMethodTransitionClaimFigures,
  equityMethodTransitionClaimText,
  equityMethodTransitionFieldText,
  equityMethodTransitionTeaching,
  readInterpretContext,
} from "@erp/core/application";
import {
  fa42Contrasts as contrasts,
  fa42EquityMethodTransition as fa42,
  fa42FieldErrors,
  fa42RuleBreaks,
} from "@erp/core/textbook";
import { describe, expect, it } from "vitest";
import {
  equityMethodTransitionInstructions,
  equityMethodTransitionScope,
} from "../../src/application/ai-interpret-scopes/equity-method-transition.ts";
import { checkedInterpretRequest } from "../../src/application/ai-interpret-scopes/index.ts";
import { interpretScopes } from "../../src/application/ai-interpret-scopes/registry.ts";
import { aiInterpretServerRequestSchema } from "../../src/contracts/ai-interpret-request.ts";

type Language = "zh" | "en";
const request = (input: unknown, language: Language = "zh") =>
  ({
    company: "AI",
    month: "2026-01",
    scope: { kind: "equityMethodTransition", input },
    teaching: false,
    language,
  }) as const;
const read = (input: unknown, language?: Language) =>
  equityMethodTransitionScope.read(undefined, request(input, language) as never);
const refusedWith = (code: string) => ({ status: "invalid", issues: [{ path: [], code }] });

/** Each claim value's phrase: whole claim words, never the teaching paragraph's. */
const markers: Record<Language, Record<string, Record<string, string>>> = {
  zh: {
    initialDifference: { goodwill: "为商誉", bargain: " 调增投资成本", none: "等于按剩余比例" },
    disposal: { gain: "，处置收益 ", loss: "，处置损失 ", none: "没有处置损益" },
  },
  en: {
    initialDifference: {
      goodwill: " goodwill, no adjustment",
      bargain: " added to cost and retained earnings",
      none: "equals its share of fair net assets",
    },
    disposal: {
      gain: " exceed the ",
      loss: " are below the ",
      none: "no gain or loss;",
    },
  },
};
/** The task book's `NEVER` list (D1331 三端措辞), case-insensitive. */
const never = {
  zh: /合并财务报表|合并报表|重新计量|金融资产|分录|借记|贷记|所得税|增资|应当|建议|保证/u,
  en: /consolidat|remeasur|financial asset|journal|debit|credit|income tax|should|recommend|guarantee/iu,
};

const cases = [
  ["sample", fa42.inputs],
  ...Object.entries(contrasts).map(([name, example]) => [name, example.inputs]),
] as [string, EquityMethodTransitionInput][];

/** A valid input's claims and claim sentences, amounts as the result gives them. */
function claimText(language: Language, input: EquityMethodTransitionInput) {
  const result = calculate(input);
  if (result.status !== "calculated") throw new Error(`no figures for ${JSON.stringify(input)}`);
  const source = {
    ...result,
    disposalProceeds: equityMethodTransitionFieldText(input.disposalProceeds),
  };
  const figures = equityMethodTransitionClaimFigures(source);
  return {
    claims: result.claims,
    text: equityMethodTransitionClaimText(language, result.claims, figures).join(""),
  };
}

describe("FA-42 claim words (三端措辞)", () => {
  it.each(cases)("%s says only its own values' words, in Chinese and English", (_, input) => {
    for (const language of ["zh", "en"] as const) {
      const { claims, text } = claimText(language, input);
      for (const [claim, values] of Object.entries(markers[language]))
        for (const [value, words] of Object.entries(values))
          expect(text.includes(words), words).toBe(claims[claim as keyof typeof claims] === value);
      expect(text).not.toMatch(never[language]);
    }
  });

  it("the teaching paragraph is the task book's three sentences, never the forbidden words", () => {
    expect(equityMethodTransitionTeaching("zh")).toEqual([
      "因处置部分股权丧失控制、但仍有重大影响或共同控制时，剩余股权由成本法改按权益法核算。",
      "剩余投资成本小于按剩余比例享有的取得日可辨认净资产公允价值份额的，差额调增投资成本并计入留存收益。",
      "取得日至处置日被投资单位的净损益、现金股利与其他综合收益按剩余比例追溯调整：以前年度的计入留存收益，本年的计入投资收益，其他综合收益计入其他综合收益。",
    ]);
    expect(equityMethodTransitionTeaching("en")).toEqual([
      "Selling part of a subsidiary but keeping significant influence moves the rest to the equity method.",
      "A retained cost below its share of the acquisition-date fair value is topped up through retained earnings.",
      "Profit, dividends and OCI since acquisition follow at the retained percentage: earlier years to retained earnings, this year to investment income.",
    ]);
    for (const language of ["zh", "en"] as const) {
      const teaching = equityMethodTransitionTeaching(language).join("");
      expect(teaching).not.toMatch(never[language]);
      for (const values of Object.values(markers[language]))
        for (const words of Object.values(values)) expect(teaching).not.toContain(words);
    }
  });
});

describe("FA-42 interpret scope (D1331)", () => {
  it("the context result is the sixteen-key whitelist, its claims exactly two keys", async () => {
    const context = await read(fa42.inputs, "en");
    expect(Object.keys(context)).toEqual(["scope", "teaching", "language", "input", "result"]);
    expect([context.scope, context.teaching, context.language]).toEqual([
      "equityMethodTransition",
      false,
      "en",
    ]);
    expect(context.input).toEqual(fa42.inputs);
    const { result } = context;
    if ("status" in result) throw new Error("expected figures");
    const { status: _, ...whitelisted } = fa42.expected;
    expect(Object.keys(result)).toEqual(Object.keys(whitelisted));
    expect(Object.keys(result)).toHaveLength(16);
    expect(Object.keys(result.claims)).toEqual(["initialDifference", "disposal"]);
    expect(result).toEqual(whitelisted);
    const sent = JSON.stringify(context);
    expect(sent).not.toMatch(/"status"|"company"|"month"|2026-01/u);
    for (const field of Object.keys(fa42.inputs)) expect(result).not.toHaveProperty(field);
  });

  it("accepts the ten keys without field issues; a broken whole-set rule still reads", () => {
    const accepts = (input: unknown) =>
      equityMethodTransitionScope.accepts(request(input) as never);
    expect(accepts(fa42.inputs)).toBe(true);
    expect(accepts({ ...fa42.inputs, result: fa42.expected })).toBe(false);
    for (const { inputs } of fa42FieldErrors) expect(accepts(inputs)).toBe(false);
    expect(accepts({ ...fa42.inputs, originalPercent: 60 })).toBe(false);
    for (const { inputs } of fa42RuleBreaks) expect(accepts(inputs)).toBe(true);
  });

  it.each(fa42RuleBreaks.map(({ inputs, issues }) => [issues[0] ?? "", inputs] as const))(
    "%s: refused, no claims",
    async (code, inputs) => {
      const context = await read(inputs);
      expect(context.result).toEqual(refusedWith(code));
      expect(equityMethodTransitionScope.refusal(context as never)).toEqual([{ path: [], code }]);
      expect(equityMethodTransitionScope.claims(context as never)).toBe("");
    },
  );

  it("r1–r4 are answered invalid without asking the model; each fixed case asks it once", async () => {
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
    for (const { inputs, issues } of fa42RuleBreaks)
      expect(await interpret(inputs)).toEqual(refusedWith(issues[0] ?? ""));
    expect(calls.count).toBe(0);
    for (const [name, input] of cases)
      expect(await interpret(input), name).toEqual({ status: "answer", text: "answer" });
    expect(calls.count).toBe(cases.length);
  });

  it("a calculated result is not refused; the claims instruction has both claim sentences", async () => {
    const instructionOf = async (input: EquityMethodTransitionInput) => {
      const context = await read(input, "en");
      expect(equityMethodTransitionScope.refusal(context as never)).toBeUndefined();
      return equityMethodTransitionScope.claims(context as never);
    };
    expect(await instructionOf(fa42.inputs)).toBe(
      "Claims allowed for this result: Remaining cost 4000000.00 is above its 3600000.00 share of fair net assets: 400000.00 goodwill, no adjustment. Proceeds 2600000.00 exceed the 2000000.00 carrying amount sold: a 600000.00 gain; investment income 800000.00.",
    );
    expect(await instructionOf(contrasts.bargainLoss.inputs)).toBe(
      "Claims allowed for this result: Remaining cost 4000000.00 is below its 4400000.00 share of fair net assets: 400000.00 added to cost and retained earnings. Proceeds 1800000.00 are below the 2000000.00 carrying amount sold: a 200000.00 loss; investment income 0.00.",
    );
    expect(await instructionOf(contrasts.w3.inputs)).toContain(
      "a 500000000.00 loss; investment income -1000000000.00.",
    );
    for (const [name, input] of cases)
      expect(await instructionOf(input), name).not.toMatch(never.en);
    for (const sentence of equityMethodTransitionTeaching("en"))
      expect(equityMethodTransitionInstructions).toContain(sentence);
  });
});

describe("FA-42 request-scope wiring (D1331)", () => {
  it("the registry's equityMethodTransition entry is this scope, right after convertibleBond", () => {
    expect(interpretScopes.equityMethodTransition).toBe(equityMethodTransitionScope);
    expect(checkedInterpretRequest(request(fa42.inputs) as never)).toBe(
      equityMethodTransitionScope,
    );
    const kinds = Object.keys(interpretScopes);
    expect(kinds.indexOf("equityMethodTransition")).toBe(kinds.indexOf("convertibleBond") + 1);
  });

  it("the request check refuses a field issue, a number or an extra key", () => {
    for (const input of [
      fa42FieldErrors[0]?.inputs,
      { ...fa42.inputs, disposalProceeds: 2600000 },
      { ...fa42.inputs, note: "" },
    ]) {
      expect(() => checkedInterpretRequest(request(input) as never)).toThrow();
    }
  });

  it("the server schema takes exactly the ten keys, refusing a result or any field issue", () => {
    const parses = (input: unknown) =>
      aiInterpretServerRequestSchema.safeParse(request(input)).success;
    expect(parses(fa42.inputs)).toBe(true);
    for (const { inputs } of fa42RuleBreaks) expect(parses(inputs)).toBe(true);
    expect(parses({ ...fa42.inputs, result: fa42.expected })).toBe(false);
    expect(parses({ ...fa42.inputs, note: "" })).toBe(false);
    const { reserveRate: _, ...missing } = fa42.inputs;
    expect(parses(missing)).toBe(false);
    for (const { inputs, issues } of fa42FieldErrors)
      expect(parses(inputs), issues.join(", ")).toBe(false);
  });
});
