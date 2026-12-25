// FAMA-99 (D1365) AC 4 and 5: the interpret scope's whitelist (six keys: plan1 to plan3, each its
// four values, afterTaxEbit, leverageGain and claims — no status, the thirteen inputs only in
// `input`), the whole-set rules x1–x5 refused before the model is asked (200 with invalid, no
// model call), the request-scope wiring (registry right after `significantFinancing`; server
// schema; request check), the claims instruction carrying the method, claim and closing
// sentences, and each claim value's words against the 三端措辞 table — what it says and what it
// never says (the 23-word NEVER list), over every fixed case, facts, close and teaching included.
import {
  AiInterpretService,
  type CapitalStructureInput,
  capitalStructureTeaching,
  readInterpretContext,
} from "@erp/core/application";
import {
  ma46CapitalStructure as ma46,
  ma46Contrasts as contrasts,
  ma46FieldErrors,
  ma46RuleBreaks,
} from "@erp/core/textbook";
import { describe, expect, it } from "vitest";
import {
  capitalStructureInstructions,
  capitalStructureScope as scope,
} from "../../src/application/ai-interpret-scopes/capital-structure.ts";
import { checkedInterpretRequest } from "../../src/application/ai-interpret-scopes/index.ts";
import { interpretScopes } from "../../src/application/ai-interpret-scopes/registry.ts";
import { aiInterpretServerRequestSchema } from "../../src/contracts/ai-interpret-request.ts";
import { figuresOf, sentencesOf } from "../support/capital-structure.ts";

type Language = "zh" | "en";
const request = (input: unknown, language: Language = "zh") =>
  ({
    company: "AI",
    month: "2026-01",
    scope: { kind: "capitalStructure", input },
    teaching: false,
    language,
  }) as const;
const read = (input: unknown, language?: Language) =>
  scope.read(undefined, request(input, language) as never);
const refusalOf = (issues: readonly string[]) => ({
  status: "invalid",
  issues: issues.map((code) => ({ path: [], code })),
});

/** Each claim value's sentence, by claim. */
const markers = {
  zh: {
    best: {
      plan1: "两种方法都选方案一",
      plan2: "两种方法都选方案二",
      plan3: "两种方法都选方案三",
      tie: "两种方法都无法区分",
    },
    leverage: { adds: "举债提高了企业价值", none: "增加债务没有提高企业价值" },
  },
  en: {
    best: {
      plan1: "both methods choose plan 1",
      plan2: "both methods choose plan 2",
      plan3: "both methods choose plan 3",
      tie: "neither method can tell them apart",
    },
    leverage: { adds: "borrowing adds value", none: "more debt adds no value" },
  },
} as const;
/** The 不说 list (D1365, this page's 23-word NEVER list) for every result, teaching included. */
const never = {
  zh: /分录|一定|保证|应当|建议|每股收益|无差别|MM 理论|权衡理论|破产|增长|账面/u,
  en: /journal|guarantee|should|recommend|earnings per share|indifference|modigliani|trade-off|bankruptcy|growth|book value/iu,
};

const cases = [
  ["sample", ma46.inputs],
  ...Object.entries(contrasts).map(([name, example]) => [name, example.inputs]),
] as [string, CapitalStructureInput][];

describe("MA-46 claim words (三端措辞)", () => {
  it.each(cases)("%s says only its own values' words, in Chinese and English", (_, input) => {
    const { claims } = figuresOf(input);
    for (const language of ["zh", "en"] as const) {
      const sentences = sentencesOf(language, input);
      const text = sentences.slice(2, 4).join("");
      for (const claim of ["best", "leverage"] as const)
        for (const [value, words] of Object.entries(markers[language][claim]))
          expect(text.includes(words), words).toBe(claims[claim] === value);
      const full = [...sentences, ...capitalStructureTeaching(language)].join("");
      expect(full).not.toMatch(never[language]);
    }
  });

  it("the fixed cases witness all eight claim pairs", () => {
    const pairs = new Set(cases.map(([, input]) => JSON.stringify(figuresOf(input).claims)));
    expect(pairs.size).toBe(8);
  });
});

describe("MA-46 interpret scope (D1365)", () => {
  it("the context result is the whitelist, each part exactly its keys", async () => {
    const context = await read(ma46.inputs, "en");
    expect(Object.keys(context)).toEqual(["scope", "teaching", "language", "input", "result"]);
    expect([context.scope, context.teaching, context.language]).toEqual([
      "capitalStructure",
      false,
      "en",
    ]);
    expect(context.input).toEqual(ma46.inputs);
    const { result } = context;
    if ("status" in result) throw new Error("expected figures");
    expect(Object.keys(result)).toEqual([
      "plan1",
      "plan2",
      "plan3",
      "afterTaxEbit",
      "leverageGain",
      "claims",
    ]);
    const plan = ["costOfEquity", "equityValue", "enterpriseValue", "weightedAverageCost"];
    for (const key of ["plan1", "plan2", "plan3"] as const)
      expect(Object.keys(result[key]), key).toEqual(plan);
    expect(Object.keys(result.claims)).toEqual(["best", "leverage"]);
    expect(result).toEqual(ma46.expected);
    expect(JSON.stringify(context)).not.toMatch(/"status"/u);
    for (const field of Object.keys(ma46.inputs)) expect(result).not.toHaveProperty(field);
  });

  it("accepts the thirteen keys without field issues; a broken whole-set rule still reads", () => {
    const accepts = (input: unknown) => scope.accepts(request(input) as never);
    expect(accepts(ma46.inputs)).toBe(true);
    expect(accepts({ ...ma46.inputs, result: ma46.expected })).toBe(false);
    for (const { inputs } of ma46FieldErrors) expect(accepts(inputs)).toBe(false);
    expect(accepts({ ...ma46.inputs, beta1: 1.2 })).toBe(false);
    for (const { inputs } of ma46RuleBreaks) expect(accepts(inputs)).toBe(true);
  });

  it.each(ma46RuleBreaks.map((example, at) => [`x${at + 1}`, example] as const))(
    "%s: refused with its rule, no claims",
    async (_, { inputs, issues }) => {
      const context = await read(inputs);
      expect(context.result).toEqual(refusalOf(issues));
      expect(scope.refusal(context as never)).toEqual(refusalOf(issues).issues);
      expect(scope.claims(context as never)).toBe("");
    },
  );

  it("rule breaks are answered invalid without asking the model; each case asks once", async () => {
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
    for (const { inputs, issues } of ma46RuleBreaks)
      expect(await interpret(inputs)).toEqual(refusalOf(issues));
    expect(calls.count).toBe(0);
    for (const [name, input] of cases)
      expect(await interpret(input), name).toEqual({ status: "answer", text: "answer" });
    expect(calls.count).toBe(cases.length);
  });

  it("a result is not refused; the instruction has the method, claims and close", async () => {
    const instructionOf = async (input: CapitalStructureInput) => {
      const context = await read(input, "en");
      expect(scope.refusal(context as never)).toBeUndefined();
      return scope.claims(context as never);
    };
    expect(await instructionOf(ma46.inputs)).toBe(
      "Claims allowed for this result: Enterprise values are 34,722,222.22, 38,125,000.00 and 37,045,454.55; weighted average costs of capital are 10.80%, 9.84% and 10.12%. Plan 2 has the highest enterprise value and the lowest weighted average cost of capital: both methods choose plan 2. The highest value exceeds the least-debt plan's by 3,402,777.78: here, borrowing adds value. Each weighted average cost of capital is the after-tax EBIT, 3,750,000.00, over enterprise value, so the methods agree.",
    );
    const { best, leverage } = markers.en;
    const c = await instructionOf(contrasts.tieAdds.inputs);
    expect([c.includes("Plans 2 and 3 tie"), c.includes(leverage.adds)]).toEqual([true, true]);
    const d = await instructionOf(contrasts.tieNone.inputs);
    expect([d.includes("Plans 1 and 2 tie"), d.includes(leverage.none)]).toEqual([true, true]);
    expect(await instructionOf(contrasts.thirdNone.inputs)).toContain(best.plan3);
    for (const sentence of capitalStructureTeaching("en"))
      expect(capitalStructureInstructions).toContain(sentence);
  });
});

describe("MA-46 request-scope wiring (D1365)", () => {
  it("the registry's capitalStructure entry is this scope, right after significantFinancing", () => {
    expect(interpretScopes.capitalStructure).toBe(scope);
    expect(checkedInterpretRequest(request(ma46.inputs) as never)).toBe(scope);
    const kinds = Object.keys(interpretScopes);
    expect(kinds.indexOf("capitalStructure")).toBe(kinds.indexOf("significantFinancing") + 1);
  });

  it("the request check refuses a field issue, a number or an extra key", () => {
    for (const input of [
      ma46FieldErrors[0]?.inputs,
      { ...ma46.inputs, ebit: 5000000 },
      { ...ma46.inputs, note: "" },
    ]) {
      expect(() => checkedInterpretRequest(request(input) as never)).toThrow();
    }
  });

  it("the server schema takes the thirteen keys, refusing a result or any field issue", () => {
    const parses = (input: unknown) =>
      aiInterpretServerRequestSchema.safeParse(request(input)).success;
    expect(parses(ma46.inputs)).toBe(true);
    for (const { inputs } of ma46RuleBreaks) expect(parses(inputs)).toBe(true);
    expect(parses({ ...ma46.inputs, result: ma46.expected })).toBe(false);
    const { beta3: _, ...missing } = ma46.inputs;
    expect(parses(missing)).toBe(false);
    for (const { inputs, issues } of ma46FieldErrors)
      expect(parses(inputs), issues.join(", ")).toBe(false);
  });
});
