// FAMA-91 (D1341) AC 4 and 5: the interpret scope's whitelist (four keys: longTermSources, trough,
// peak and claims — no status, the six inputs only in `input`), the whole-set rules x1, x2 and
// x1+x2 refused before the model is asked (200 with invalid, no model call), the request-scope
// wiring (registry right after `managerialStatementAnalysis`, server schema, request check), the
// claims instruction carrying the method and claim sentences, and each claim value's words against
// the 三端措辞 table — what it says and what it never says, over every fixed case, teaching included.
import {
  AiInterpretService,
  readInterpretContext,
  type WorkingCapitalFinancingInput,
  workingCapitalFinancingClaimFigures,
  workingCapitalFinancingClaimText,
  workingCapitalFinancingTeaching,
} from "@erp/core/application";
import {
  ma42Contrasts as contrasts,
  ma42FieldErrors,
  ma42RuleBreaks,
  ma42WorkingCapitalFinancing as ma42,
} from "@erp/core/textbook";
import { describe, expect, it } from "vitest";
import { checkedInterpretRequest } from "../../src/application/ai-interpret-scopes/index.ts";
import { interpretScopes } from "../../src/application/ai-interpret-scopes/registry.ts";
import {
  workingCapitalFinancingInstructions,
  workingCapitalFinancingScope,
} from "../../src/application/ai-interpret-scopes/working-capital-financing.ts";
import { aiInterpretServerRequestSchema } from "../../src/contracts/ai-interpret-request.ts";
import { figuresOf, grouped } from "../support/working-capital-financing.ts";

type Language = "zh" | "en";
const request = (input: unknown, language: Language = "zh") =>
  ({
    company: "AI",
    month: "2026-01",
    scope: { kind: "workingCapitalFinancing", input },
    teaching: false,
    language,
  }) as const;
const read = (input: unknown, language?: Language) =>
  workingCapitalFinancingScope.read(undefined, request(input, language) as never);
const refusalOf = (issues: readonly string[]) => ({
  status: "invalid",
  issues: issues.map((code) => ({ path: [], code })),
});

/** Each claim value's phrase. */
const markers = {
  zh: {
    matching: "属于配合型",
    conservative: "属于保守型",
    aggressive: "属于激进型",
    some: "靠临时性负债支持。",
    none: "不需要临时性负债",
  },
  en: {
    matching: "a matching strategy",
    conservative: "a conservative strategy",
    aggressive: "an aggressive strategy",
    some: "beyond long-term sources",
    none: "no temporary debt is needed",
  },
} as const;
/**
 * The 不说 list for every result (D1341 三端措辞, this page's NEVER list), teaching included. The
 * instructions name some of these words only to forbid them, so they are not checked against it.
 */
const never = {
  zh: /分录|一定|保证|应当|建议|最优|最佳|放弃现金折扣|实际利率/u,
  en: /journal|guarantee|\bshould\b|recommend|optimal|\bbest\b|effective rate/iu,
};

const cases = [
  ["sample", ma42.inputs],
  ...Object.entries(contrasts).map(([name, example]) => [name, example.inputs]),
] as [string, WorkingCapitalFinancingInput][];

const claimTextOf = (language: Language, input: WorkingCapitalFinancingInput) => {
  const result = figuresOf(input);
  const figures = workingCapitalFinancingClaimFigures(result, input, grouped);
  return workingCapitalFinancingClaimText(language, result.claims, figures).join("");
};

describe("MA-42 claim words (三端措辞)", () => {
  it.each(cases)("%s says only its own values' words, in Chinese and English", (_, input) => {
    const { strategy, peakBorrowing } = figuresOf(input).claims;
    const said: string[] = [strategy, peakBorrowing];
    for (const language of ["zh", "en"] as const) {
      const text = claimTextOf(language, input);
      for (const [value, words] of Object.entries(markers[language]))
        expect(text.includes(words), words).toBe(said.includes(value));
      const full = [text, ...workingCapitalFinancingTeaching(language)].join("");
      expect(full).not.toMatch(never[language]);
    }
  });
});

describe("MA-42 interpret scope (D1341)", () => {
  it("the context result is the whitelist, each part exactly its keys", async () => {
    const context = await read(ma42.inputs, "en");
    expect(Object.keys(context)).toEqual(["scope", "teaching", "language", "input", "result"]);
    expect([context.scope, context.teaching, context.language]).toEqual([
      "workingCapitalFinancing",
      false,
      "en",
    ]);
    expect(context.input).toEqual(ma42.inputs);
    const { result } = context;
    if ("status" in result) throw new Error("expected figures");
    expect(Object.keys(result)).toEqual(["longTermSources", "trough", "peak", "claims"]);
    const point = ["operatingCurrentAssets", "totalAssets", "temporaryDebt", "idleFunds", "ratio"];
    expect([Object.keys(result.trough), Object.keys(result.peak)]).toEqual([point, point]);
    expect(Object.keys(result.claims)).toEqual(["strategy", "peakBorrowing"]);
    expect(result).toEqual(ma42.expected);
    expect(JSON.stringify(context)).not.toMatch(/"status"/u);
    for (const field of Object.keys(ma42.inputs)) expect(result).not.toHaveProperty(field);
  });

  it("accepts the six keys without field issues; a broken whole-set rule still reads", () => {
    const accepts = (input: unknown) =>
      workingCapitalFinancingScope.accepts(request(input) as never);
    expect(accepts(ma42.inputs)).toBe(true);
    expect(accepts({ ...ma42.inputs, result: ma42.expected })).toBe(false);
    for (const { inputs } of ma42FieldErrors) expect(accepts(inputs)).toBe(false);
    expect(accepts({ ...ma42.inputs, equity: 4000000 })).toBe(false);
    for (const { inputs } of ma42RuleBreaks) expect(accepts(inputs)).toBe(true);
  });

  const names = ["x1", "x2", "x1+x2"];
  it.each(
    ma42RuleBreaks.map((example, at) => [names[at], example.issues.join(", "), example] as const),
  )("%s (%s): refused with its rule, no claims", async (_, __, { inputs, issues }) => {
    const context = await read(inputs);
    expect(context.result).toEqual(refusalOf(issues));
    expect(workingCapitalFinancingScope.refusal(context as never)).toEqual(
      refusalOf(issues).issues,
    );
    expect(workingCapitalFinancingScope.claims(context as never)).toBe("");
  });

  it("the three rule breaks are answered invalid without asking the model; each fixed case asks it once", async () => {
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
    for (const { inputs, issues } of ma42RuleBreaks)
      expect(await interpret(inputs)).toEqual(refusalOf(issues));
    expect(calls.count).toBe(0);
    for (const [name, input] of cases)
      expect(await interpret(input), name).toEqual({ status: "answer", text: "answer" });
    expect(calls.count).toBe(cases.length);
  });

  it("a calculated result is not refused; the claims instruction has the claim sentences", async () => {
    const instructionOf = async (input: WorkingCapitalFinancingInput) => {
      const context = await read(input, "en");
      expect(workingCapitalFinancingScope.refusal(context as never)).toBeUndefined();
      return workingCapitalFinancingScope.claims(context as never);
    };
    expect(await instructionOf(ma42.inputs)).toBe(
      "Claims allowed for this result: Long-term sources 7,500,000.00; the long-term funding ratio is 1.25 at the trough and 0.50 at the peak. The trough ratio 1.25 is above 1: long-term sources also fund part of the temporary current assets, leaving 500,000.00 idle at the trough, a conservative strategy. At the peak, temporary debt funds the 2,500,000.00 of operating assets beyond long-term sources.",
    );
    expect(await instructionOf(contrasts.matching.inputs)).toContain(markers.en.matching);
    expect(await instructionOf(contrasts.aggressive.inputs)).toContain(markers.en.aggressive);
    expect(await instructionOf(contrasts.noPeakBorrowing.inputs)).toContain(markers.en.none);
    for (const sentence of workingCapitalFinancingTeaching("en"))
      expect(workingCapitalFinancingInstructions).toContain(sentence);
  });
});

describe("MA-42 request-scope wiring (D1341)", () => {
  it("the registry's workingCapitalFinancing entry is this scope, right after managerialStatementAnalysis", () => {
    expect(interpretScopes.workingCapitalFinancing).toBe(workingCapitalFinancingScope);
    expect(checkedInterpretRequest(request(ma42.inputs) as never)).toBe(
      workingCapitalFinancingScope,
    );
    const kinds = Object.keys(interpretScopes);
    expect(kinds.indexOf("workingCapitalFinancing")).toBe(
      kinds.indexOf("managerialStatementAnalysis") + 1,
    );
  });

  it("the request check refuses a field issue, a number or an extra key", () => {
    for (const input of [
      ma42FieldErrors[0]?.inputs,
      { ...ma42.inputs, equity: 4000000 },
      { ...ma42.inputs, note: "" },
    ]) {
      expect(() => checkedInterpretRequest(request(input) as never)).toThrow();
    }
  });

  it("the server schema takes the six keys, refusing a result or any field issue", () => {
    const parses = (input: unknown) =>
      aiInterpretServerRequestSchema.safeParse(request(input)).success;
    expect(parses(ma42.inputs)).toBe(true);
    for (const { inputs } of ma42RuleBreaks) expect(parses(inputs)).toBe(true);
    expect(parses({ ...ma42.inputs, result: ma42.expected })).toBe(false);
    const { operatingCurrentLiabilities: _, ...missing } = ma42.inputs;
    expect(parses(missing)).toBe(false);
    for (const { inputs, issues } of ma42FieldErrors)
      expect(parses(inputs), issues.join(", ")).toBe(false);
  });
});
