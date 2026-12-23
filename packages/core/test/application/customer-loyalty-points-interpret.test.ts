// FAMA-92 (D1347) AC 3 and 5: the interpret scope's whitelist (seven figures, `ratios` with only
// `goods` and `points`, `claims` with only `allocation` and `redemption`; no status; the eight
// inputs only in `input`; nothing of the company or month), the whole-set rules x1, x2, x3, x3″,
// q′, x1+x2 and x2+x3 refused before the model is asked (200 with invalid, no model call), the
// request-scope wiring (registered right after workingCapitalFinancing, the strict eight-key
// server schema, request check) and the claims instruction word for word as the recompute output.
import {
  AiInterpretService,
  type CustomerLoyaltyPointsInput,
  customerLoyaltyPointsTeaching,
  readInterpretContext,
} from "@erp/core/application";
import { describe, expect, it } from "vitest";
import {
  customerLoyaltyPointsInstructions,
  customerLoyaltyPointsScope as scope,
} from "../../src/application/ai-interpret-scopes/customer-loyalty-points.ts";
import { checkedInterpretRequest } from "../../src/application/ai-interpret-scopes/index.ts";
import { interpretScopes } from "../../src/application/ai-interpret-scopes/registry.ts";
import { aiInterpretServerRequestSchema } from "../../src/contracts/ai-interpret-request.ts";
import {
  fa45CustomerLoyaltyPoints,
  fa45FieldErrors,
  fa45RuleBreaks,
  withFa45,
} from "../../src/textbook/fa45-customer-loyalty-points.ts";
import { fa45Contrasts } from "../../src/textbook/fa45-customer-loyalty-points-contrasts.ts";

type Language = "zh" | "en";
const sample = fa45CustomerLoyaltyPoints.inputs;
const request = (input: unknown, language: Language = "zh") =>
  ({
    company: "AI",
    month: "2026-01",
    scope: { kind: "customerLoyaltyPoints", input },
    teaching: false,
    language,
  }) as const;
const read = (input: unknown, language?: Language) =>
  scope.read(undefined, request(input, language) as never);
const refused = (issues: readonly string[]) => ({
  status: "invalid",
  issues: issues.map((code) => ({ path: [], code })),
});

/** The task book's NEVER list (D1347 三端措辞 · 不说), case-insensitive. */
const NEVER =
  /分录|一定|保证|应当|建议|可变对价|期望值|退货|journal|guarantee|should|recommend|variable consideration|expected value|refund/iu;
const fieldErrors = fa45FieldErrors.map(({ inputs }) => inputs);
const answered: [string, CustomerLoyaltyPointsInput][] = [
  ["sample", sample],
  ...Object.entries(fa45Contrasts).map(
    ([name, { inputs }]): [string, CustomerLoyaltyPointsInput] => [name, inputs],
  ),
];

describe("FA-45 interpret scope (D1347)", () => {
  it("the context result is the whitelist: seven figures, two ratios and two claims", async () => {
    const context = await read(sample, "en");
    expect(Object.keys(context)).toEqual(["scope", "teaching", "language", "input", "result"]);
    expect([context.scope, context.teaching, context.language]).toEqual([
      "customerLoyaltyPoints",
      false,
      "en",
    ]);
    expect(context.input).toEqual(sample);
    expect(JSON.stringify(context.result)).toBe(
      JSON.stringify({
        pointsStandalonePrice: "9500.00",
        standaloneTotal: "109500.00",
        goodsAllocated: "91324.20",
        pointsAllocated: "8675.80",
        cumulativeRevenue: "4109.59",
        currentRevenue: "4109.59",
        contractLiability: "4566.21",
        ratios: { goods: "91.32", points: "8.68" },
        claims: { allocation: "discounted", redemption: "partial" },
      }),
    );
    expect(JSON.stringify(context)).not.toMatch(/"status"|"company"|"month"|2026-01/u);
    for (const field of Object.keys(sample)) expect(context.result).not.toHaveProperty(field);
  });

  it("accepts the eight keys without field issues; a broken whole-set rule still reads", () => {
    const accepts = (input: unknown) => scope.accepts(request(input) as never);
    expect(accepts(sample)).toBe(true);
    expect(accepts(withFa45({ contractPrice: " 0100000.5 ", pointsGranted: " 010000 " }))).toBe(
      true,
    );
    expect(accepts({ ...sample, result: {} })).toBe(false);
    expect(accepts({ ...sample, pointsGranted: 10000 })).toBe(false);
    for (const input of fieldErrors) expect(accepts(input), JSON.stringify(input)).toBe(false);
    for (const { inputs } of fa45RuleBreaks) expect(accepts(inputs)).toBe(true);
  });

  it.each(fa45RuleBreaks.map((rule) => [JSON.stringify(rule.inputs), rule] as const))(
    "%s: refused with its rule, no claims",
    async (_, { inputs, issues }) => {
      const context = await read(inputs);
      expect(context.result).toEqual(refused(issues));
      expect(scope.refusal(context as never)).toEqual(refused(issues).issues);
      expect(scope.claims(context as never)).toBe("");
    },
  );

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
    for (const { inputs, issues } of fa45RuleBreaks)
      expect(await interpret(inputs)).toEqual(refused(issues));
    expect(calls.count).toBe(0);
    for (const [name, input] of answered)
      expect(await interpret(input), name).toEqual({ status: "answer", text: "answer" });
    expect(calls.count).toBe(answered.length);
  });

  it("a calculated result is not refused; the claims instruction has the method and both claims", async () => {
    const instructionOf = async (input: CustomerLoyaltyPointsInput) => {
      const context = await read(input, "en");
      expect(scope.refusal(context as never)).toBeUndefined();
      return scope.claims(context as never);
    };
    expect(await instructionOf(sample)).toBe(
      "Claims allowed for this result: The points' stand-alone price is 9500.00. The contract price 100000.00 is below the total stand-alone price 109500.00, so the discount is shared in proportion: goods get 91324.20, points get 8675.80. Revenue follows 4500 redeemed of 9500 expected points: 4109.59 to date, 4109.59 this period, and a contract liability of 4566.21.",
    );
    expect(await instructionOf(fa45Contrasts.h.inputs)).toBe(
      "Claims allowed for this result: The points' stand-alone price is 9500.00. The contract price 120000.00 exceeds the total stand-alone price 109500.00, so the premium is shared in proportion: goods get 109589.04, points get 10410.96. All expected points have been redeemed: the 10410.96 allocated to the points is all revenue, 10410.96 this period, and the contract liability is 0.00.",
    );
    for (const [name, input] of answered)
      expect(await instructionOf(input), name).not.toMatch(NEVER);
    for (const sentence of customerLoyaltyPointsTeaching("en"))
      expect(customerLoyaltyPointsInstructions).toContain(sentence);
    expect(customerLoyaltyPointsInstructions).toContain(
      "Never judge the redemption rate or the loyalty scheme",
    );
  });
});

describe("FA-45 request-scope wiring (D1347)", () => {
  it("the registry's customerLoyaltyPoints entry is this scope, right after workingCapitalFinancing", () => {
    expect(interpretScopes.customerLoyaltyPoints).toBe(scope);
    expect(checkedInterpretRequest(request(sample) as never)).toBe(scope);
    const kinds = Object.keys(interpretScopes);
    expect(kinds.indexOf("customerLoyaltyPoints")).toBe(
      kinds.indexOf("workingCapitalFinancing") + 1,
    );
  });

  it("the request check refuses a field issue, a number or an extra key", () => {
    for (const input of [
      fieldErrors[0],
      { ...sample, pointsGranted: 10000 },
      { ...sample, note: "" },
    ])
      expect(() => checkedInterpretRequest(request(input) as never)).toThrow();
  });

  it("the server schema takes exactly the eight keys, refusing a result or any field issue", () => {
    const parses = (input: unknown) =>
      aiInterpretServerRequestSchema.safeParse(request(input)).success;
    expect(parses(sample)).toBe(true);
    for (const { inputs } of fa45RuleBreaks) expect(parses(inputs)).toBe(true);
    expect(parses({ ...sample, result: {} })).toBe(false);
    expect(parses({ ...sample, note: "" })).toBe(false);
    const { priorPointsRevenue: _, ...missing } = sample;
    expect(parses(missing)).toBe(false);
    for (const input of fieldErrors) expect(parses(input), JSON.stringify(input)).toBe(false);
  });
});
