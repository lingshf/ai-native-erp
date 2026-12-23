// FAMA-90 (D1340) AC 4 and 6: the interpret scope's whitelist (exactly eight result keys: the six
// figures, the three weighted rows and the claims with only `constraint` and `methodGap`; no
// status, method or gap; the nine inputs only in `input`; nothing of the company or month), the
// whole-set rules x1, x2, x2′ and x1+x2 refused before the model is asked (200 with invalid, no
// model call), the request-scope wiring (registered right after managerialStatementAnalysis, the
// strict nine-key server schema, request check) and the claims instruction word for word as the
// recompute output.
import {
  AiInterpretService,
  readInterpretContext,
  type VariableConsiderationInput,
  variableConsiderationTeaching,
} from "@erp/core/application";
import { describe, expect, it } from "vitest";
import { checkedInterpretRequest } from "../../src/application/ai-interpret-scopes/index.ts";
import { interpretScopes } from "../../src/application/ai-interpret-scopes/registry.ts";
import {
  variableConsiderationInstructions,
  variableConsiderationScope as scope,
} from "../../src/application/ai-interpret-scopes/variable-consideration.ts";
import { aiInterpretServerRequestSchema } from "../../src/contracts/ai-interpret-request.ts";
import { fa44Sample, probabilities, withFa44 } from "../support/variable-consideration-sample.ts";

type Language = "zh" | "en";
const request = (input: unknown, language: Language = "zh") =>
  ({
    company: "AI",
    month: "2026-01",
    scope: { kind: "variableConsideration", input },
    teaching: false,
    language,
  }) as const;
const read = (input: unknown, language?: Language) =>
  scope.read(undefined, request(input, language) as never);
const refusedWith = (code: string) => ({ status: "invalid", issues: [{ path: [], code }] });

/** The task book's NEVER list (D1340 三端措辞 · 不说), case-insensitive. */
const NEVER =
  /分录|一定|保证|应当|建议|单独售价|履约进度|收入确认时点|journal|guarantee|should|recommend|stand-alone selling price|progress/iu;

const TIED = probabilities("20", "40", "40");
const ruleBreaks: [string, VariableConsiderationInput, string][] = [
  ["x1", withFa44({ probability3: "49.99" }), "probability_sum"],
  ["x2", withFa44({ ...TIED, method: "mostLikely" }), "most_likely_tie"],
  ["x2′", withFa44(TIED), "most_likely_tie"],
  ["x1+x2", withFa44(probabilities("30", "40", "40")), "probability_sum"],
];
/** n1–n10: field issues the schema refuses. */
const fieldErrors = [
  withFa44({ fixedConsideration: "" }),
  withFa44({ amount1: "   " }),
  withFa44({ amount2: "-1" }),
  withFa44({ probability1: "12.345" }),
  withFa44({ constraintAmount: "1e3" }),
  withFa44({ amount3: "1".repeat(21) }),
  withFa44({ probability2: "100.01" }),
  withFa44({ fixedConsideration: "1000000000" }),
  withFa44({ method: "median" }),
  withFa44({ method: "" }),
];
const c = withFa44({ method: "mostLikely" });
const answered: [string, VariableConsiderationInput][] = [
  ["sample", fa44Sample],
  ["c", c],
  ["d", withFa44(probabilities("50", "30", "20"))],
  ["g", withFa44({ ...probabilities("0", "0", "100"), constraintAmount: "200000" })],
];

describe("FA-44 interpret scope (D1340)", () => {
  it("the context result is the eight-key whitelist, its claims exactly two keys", async () => {
    const context = await read(fa44Sample, "en");
    expect(Object.keys(context)).toEqual(["scope", "teaching", "language", "input", "result"]);
    expect([context.scope, context.teaching, context.language]).toEqual([
      "variableConsideration",
      false,
      "en",
    ]);
    expect(context.input).toEqual(fa44Sample);
    expect(JSON.stringify(context.result)).toBe(
      JSON.stringify({
        expectedValue: "130000.00",
        mostLikely: "200000.00",
        estimate: "130000.00",
        included: "100000.00",
        constrained: "30000.00",
        transactionPrice: "1100000.00",
        weighted: { outcome1: "0.00", outcome2: "30000.00", outcome3: "100000.00" },
        claims: { constraint: "binding", methodGap: "mostLikelyHigher" },
      }),
    );
    expect(Object.keys(context.result)).toHaveLength(8);
    const sent = JSON.stringify(context);
    expect(sent).not.toMatch(/"status"|"company"|"month"|2026-01|"gap"/u);
    expect(context.result).not.toHaveProperty("method");
    for (const field of Object.keys(fa44Sample)) expect(context.result).not.toHaveProperty(field);
  });

  it("accepts the nine keys without field issues; a broken whole-set rule still reads", () => {
    const accepts = (input: unknown) => scope.accepts(request(input) as never);
    expect(accepts(fa44Sample)).toBe(true);
    expect(accepts(withFa44({ method: " mostLikely " }))).toBe(true);
    expect(accepts({ ...fa44Sample, result: {} })).toBe(false);
    expect(accepts({ ...fa44Sample, amount1: 0 })).toBe(false);
    for (const input of fieldErrors) expect(accepts(input), JSON.stringify(input)).toBe(false);
    for (const [, input] of ruleBreaks) expect(accepts(input)).toBe(true);
  });

  it.each(ruleBreaks)("%s: refused with its rule, no claims", async (_, input, code) => {
    const context = await read(input);
    expect(context.result).toEqual(refusedWith(code));
    expect(scope.refusal(context as never)).toEqual([{ path: [], code }]);
    expect(scope.claims(context as never)).toBe("");
  });

  it("the rules are answered invalid without asking the model; each result asks it once", async () => {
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
    for (const [, input, code] of ruleBreaks)
      expect(await interpret(input)).toEqual(refusedWith(code));
    expect(calls.count).toBe(0);
    for (const [name, input] of answered)
      expect(await interpret(input), name).toEqual({ status: "answer", text: "answer" });
    expect(calls.count).toBe(answered.length);
  });

  it("a calculated result is not refused; the claims instruction has both claim sentences", async () => {
    const instructionOf = async (input: VariableConsiderationInput) => {
      const context = await read(input, "en");
      expect(scope.refusal(context as never)).toBeUndefined();
      return scope.claims(context as never);
    };
    expect(await instructionOf(fa44Sample)).toBe(
      "Claims allowed for this result: The estimate 130000.00 exceeds the constraint limit 100000.00: only 100000.00 enters the transaction price, 30000.00 stays out, and the price is 1100000.00. The most likely amount exceeds the expected value by 70000.00.",
    );
    expect(await instructionOf(c)).toBe(
      "Claims allowed for this result: The estimate 200000.00 exceeds the constraint limit 100000.00: only 100000.00 enters the transaction price, 100000.00 stays out, and the price is 1100000.00. The most likely amount exceeds the expected value by 70000.00.",
    );
    for (const [name, input] of answered)
      expect(await instructionOf(input), name).not.toMatch(NEVER);
    for (const sentence of variableConsiderationTeaching("en"))
      expect(variableConsiderationInstructions).toContain(sentence);
    expect(variableConsiderationInstructions).toContain(
      "Never choose a method for the user or judge the limit",
    );
  });
});

describe("FA-44 request-scope wiring (D1340)", () => {
  it("the registry's variableConsideration entry is this scope, right after managerialStatementAnalysis", () => {
    expect(interpretScopes.variableConsideration).toBe(scope);
    expect(checkedInterpretRequest(request(fa44Sample) as never)).toBe(scope);
    const kinds = Object.keys(interpretScopes);
    expect(kinds.indexOf("variableConsideration")).toBe(
      kinds.indexOf("managerialStatementAnalysis") + 1,
    );
    expect(kinds.at(-1)).toBe("variableConsideration");
  });

  it("the request check refuses a field issue, a number, an extra key or another method", () => {
    for (const input of [
      fieldErrors[0],
      { ...fa44Sample, amount1: 0 },
      { ...fa44Sample, note: "" },
      { ...fa44Sample, method: "other" },
    ]) {
      expect(() => checkedInterpretRequest(request(input) as never)).toThrow();
    }
  });

  it("the server schema takes exactly the nine keys, refusing a result or any field issue", () => {
    const parses = (input: unknown) =>
      aiInterpretServerRequestSchema.safeParse(request(input)).success;
    expect(parses(fa44Sample)).toBe(true);
    for (const [, input] of ruleBreaks) expect(parses(input)).toBe(true);
    expect(parses({ ...fa44Sample, result: {} })).toBe(false);
    expect(parses({ ...fa44Sample, note: "" })).toBe(false);
    const { constraintAmount: _, ...missing } = fa44Sample;
    expect(parses(missing)).toBe(false);
    for (const input of fieldErrors) expect(parses(input), JSON.stringify(input)).toBe(false);
    expect(parses(withFa44({ amount2: " 100000.00 ", method: " mostLikely " }))).toBe(true);
  });
});
