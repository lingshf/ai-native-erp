// FAMA-94 (D1352): the interpret scope's whitelist (the 16 figures and `claims` with only
// `reestimate` and `settlement`; no status; the six inputs only in `input`; nothing of the company
// or month), the whole-set rule x1, x1″ and x1‴ refused before the model is asked (200 with
// invalid, no model call), the request-scope wiring (registered right after safetyStock, the
// strict six-key server schema, request check) and the claims instruction word for word.
import {
  AiInterpretService,
  readInterpretContext,
  type SalesWithRightOfReturnInput,
  salesWithRightOfReturnTeaching,
} from "@erp/core/application";
import { describe, expect, it } from "vitest";
import {
  salesWithRightOfReturnInstructions,
  salesWithRightOfReturnScope as scope,
} from "../../src/application/ai-interpret-scopes/sales-with-right-of-return.ts";
import { checkedInterpretRequest } from "../../src/application/ai-interpret-scopes/index.ts";
import { interpretScopes } from "../../src/application/ai-interpret-scopes/registry.ts";
import { aiInterpretServerRequestSchema } from "../../src/contracts/ai-interpret-request.ts";
import {
  fa46FieldErrors,
  fa46RuleBreaks,
  fa46SalesWithRightOfReturn,
  withFa46,
} from "../../src/textbook/fa46-sales-with-right-of-return.ts";
import { fa46Contrasts } from "../../src/textbook/fa46-sales-with-right-of-return-contrasts.ts";

type Language = "zh" | "en";
const request = (input: unknown, language: Language = "zh") =>
  ({
    company: "AI",
    month: "2026-01",
    scope: { kind: "salesWithRightOfReturn", input },
    teaching: false,
    language,
  }) as const;
const read = (input: unknown, language?: Language) =>
  scope.read(undefined, request(input, language) as never);
const refused = { status: "invalid", issues: [{ path: [], code: "returned_exceeds_sold" }] };

/** The task book's NEVER list (D1352 三端措辞 · 不说), 21 words, case-insensitive. */
const NEVER =
  /分录|一定|保证|应当|建议|可变对价|期望值|积分|预计负债|增值税|坏账|journal|guarantee|should|recommend|variable consideration|expected value|loyalty|provision|\bvat\b|bad debt/iu;
const sample = fa46SalesWithRightOfReturn.inputs;
const fieldErrors = fa46FieldErrors.map(({ inputs }) => inputs);
const ruleBreaks = fa46RuleBreaks.map(({ inputs }) => inputs);
const answered = [
  ["sample", fa46SalesWithRightOfReturn] as const,
  ...Object.entries(fa46Contrasts),
].map(([name, { inputs }]): [string, SalesWithRightOfReturnInput] => [name, inputs]);
const atSale =
  "At sale: refund liability 500000.00, return asset 400000.00, revenue 2000000.00, cost 1600000.00.";

describe("FA-46 interpret scope (D1352)", () => {
  it("the context result is the whitelist: 16 figures and two claims", async () => {
    const context = await read(sample, "en");
    expect(Object.keys(context)).toEqual(["scope", "teaching", "language", "input", "result"]);
    expect([context.scope, context.teaching, context.language]).toEqual([
      "salesWithRightOfReturn",
      false,
      "en",
    ]);
    expect(context.input).toEqual(sample);
    expect(JSON.stringify(context.result)).toBe(
      JSON.stringify({
        refundLiabilityAtSale: "500000.00",
        returnAssetAtSale: "400000.00",
        refundLiabilityChange: "-125000.00",
        returnAssetChange: "-100000.00",
        refundLiability: "375000.00",
        returnAsset: "300000.00",
        refundsPaid: "300000.00",
        returnedGoodsCost: "240000.00",
        refundLiabilityLeft: "75000.00",
        returnAssetLeft: "60000.00",
        revenueAtSale: "2000000.00",
        costAtSale: "1600000.00",
        revenueChange: "125000.00",
        costChange: "100000.00",
        cumulativeRevenue: "2200000.00",
        cumulativeCost: "1760000.00",
        claims: { reestimate: "lower", settlement: "fewer" },
      }),
    );
    expect(JSON.stringify(context)).not.toMatch(/"status"|"company"|"month"|2026-01/u);
    for (const field of Object.keys(sample)) expect(context.result).not.toHaveProperty(field);
  });

  it("accepts the six keys without field issues; a broken whole-set rule still reads", () => {
    const accepts = (input: unknown) => scope.accepts(request(input) as never);
    expect(accepts(sample)).toBe(true);
    expect(accepts(withFa46({ quantitySold: " 05000 ", unitPrice: " 0500.5 " }))).toBe(true);
    expect(accepts({ ...sample, result: {} })).toBe(false);
    expect(accepts({ ...sample, unitsReturned: 600 })).toBe(false);
    for (const input of fieldErrors) expect(accepts(input), JSON.stringify(input)).toBe(false);
    for (const input of ruleBreaks) expect(accepts(input)).toBe(true);
  });

  it.each(ruleBreaks.map((input) => [JSON.stringify(input), input] as const))(
    "%s: refused with its rule, no claims",
    async (_, input) => {
      const context = await read(input);
      expect(context.result).toEqual(refused);
      expect(scope.refusal(context as never)).toEqual(refused.issues);
      expect(scope.claims(context as never)).toBe("");
    },
  );

  it("the rule is answered invalid without asking the model; each result asks it once", async () => {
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
    for (const input of ruleBreaks) expect(await interpret(input)).toEqual(refused);
    expect(calls.count).toBe(0);
    for (const [name, input] of answered)
      expect(await interpret(input), name).toEqual({ status: "answer", text: "answer" });
    expect(calls.count).toBe(answered.length);
  });

  it("a calculated result is not refused; the claims instruction has the method, both claims and the total", async () => {
    const instructionOf = async (input: SalesWithRightOfReturnInput) => {
      const context = await read(input, "en");
      expect(scope.refusal(context as never)).toBeUndefined();
      return scope.claims(context as never);
    };
    expect(await instructionOf(sample)).toBe(
      `Claims allowed for this result: ${atSale} The rate is revised down from 20.00% to 15.00%: the refund liability and return asset drop by 125000.00 and 100000.00, added to revenue and cost. Fewer than expected at 15.00% came back: after refunds of 300000.00, the remaining liability 75000.00 becomes revenue; after goods back at cost 240000.00, the remaining asset 60000.00 becomes cost. In total, revenue is 2200000.00 and cost 1760000.00.`,
    );
    expect(await instructionOf(withFa46({ revisedReturnRate: "25", unitsReturned: "1400" }))).toBe(
      `Claims allowed for this result: ${atSale} The rate is revised up from 20.00% to 25.00%: the refund liability and return asset grow by 125000.00 and 100000.00, taken off revenue and cost. More than expected at 25.00% came back: refunds of 700000.00 exceed the liability 625000.00 by 75000.00, taken off revenue; goods back at cost 560000.00 exceed the asset 500000.00 by 60000.00, taken off cost. In total, revenue is 1800000.00 and cost 1440000.00.`,
    );
    for (const [name, input] of answered)
      expect(await instructionOf(input), name).not.toMatch(NEVER);
    for (const sentence of salesWithRightOfReturnTeaching("en"))
      expect(salesWithRightOfReturnInstructions).toContain(sentence);
    expect(salesWithRightOfReturnInstructions).toContain("Never judge the return rates");
  });
});

describe("FA-46 request-scope wiring (D1352)", () => {
  it("the registry's salesWithRightOfReturn entry is this scope, right after safetyStock", () => {
    expect(interpretScopes.salesWithRightOfReturn).toBe(scope);
    expect(checkedInterpretRequest(request(sample) as never)).toBe(scope);
    const kinds = Object.keys(interpretScopes);
    expect(kinds.indexOf("salesWithRightOfReturn")).toBe(kinds.indexOf("safetyStock") + 1);
  });

  it("the request check refuses a field issue, a number or an extra key", () => {
    for (const input of [
      fieldErrors[0],
      { ...sample, unitsReturned: 600 },
      { ...sample, note: "" },
    ])
      expect(() => checkedInterpretRequest(request(input) as never)).toThrow();
  });

  it("the server schema takes exactly the six keys, refusing a result or any field issue", () => {
    const parses = (input: unknown) =>
      aiInterpretServerRequestSchema.safeParse(request(input)).success;
    expect(parses(sample)).toBe(true);
    for (const input of ruleBreaks) expect(parses(input)).toBe(true);
    expect(parses({ ...sample, result: {} })).toBe(false);
    expect(parses({ ...sample, note: "" })).toBe(false);
    const { unitsReturned: _, ...missing } = sample;
    expect(parses(missing)).toBe(false);
    for (const input of fieldErrors) expect(parses(input), JSON.stringify(input)).toBe(false);
  });
});
