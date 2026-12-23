// FAMA-88 (D1336) AC 4 and 6: the interpret scope's whitelist for a sale (exactly twelve result
// keys: the eleven figures and the claims with only `pricing` and `gainShare`; no status, no
// transfer; the seven inputs only in `input`; nothing of the company or month), the whole-set
// rules refused before the model is asked (200 with invalid, no model call), the request-scope
// wiring (registry right after `projectSensitivity`, the strict seven-key server schema, request
// check) and the claims instruction word for word as the recompute output. Without a sale:
// sale-leaseback-interpret-not-sale.test.ts.
import {
  AiInterpretService,
  readInterpretContext,
  type SaleLeasebackInput,
  saleLeasebackTeaching,
} from "@erp/core/application";
import { describe, expect, it } from "vitest";
import {
  saleLeasebackInstructions,
  saleLeasebackScope,
} from "../../src/application/ai-interpret-scopes/sale-leaseback.ts";
import { checkedInterpretRequest } from "../../src/application/ai-interpret-scopes/index.ts";
import { interpretScopes } from "../../src/application/ai-interpret-scopes/registry.ts";
import { aiInterpretServerRequestSchema } from "../../src/contracts/ai-interpret-request.ts";
import { fa43Sample, withFa43 } from "../support/sale-leaseback-sample.ts";

type Language = "zh" | "en";
const request = (input: unknown, language: Language = "zh") =>
  ({
    company: "AI",
    month: "2026-01",
    scope: { kind: "saleLeaseback", input },
    teaching: false,
    language,
  }) as const;
const read = (input: unknown, language?: Language) =>
  saleLeasebackScope.read(undefined, request(input, language) as never);
const refusedWith = (code: string) => ({ status: "invalid", issues: [{ path: [], code }] });

/** The task book's `NEVER` list (D1336 三端措辞), case-insensitive. */
const NEVER =
  /减值|折旧|利息|摊销|实际利率|所得税|应当|建议|保证|impairment|depreciat|interest|amortis|amortiz|effective rate|income tax|should|recommend|guarantee/iu;

/** The whole-set rules (对照用例 r1–r13): each refused before the model is asked. */
const ruleBreaks: [string, SaleLeasebackInput, string][] = [
  ["r1", withFa43({ fairValue: "2999999.99" }), "fair_value_below_carrying"],
  ["r1s", withFa43({ transfer: "notSale", fairValue: "2999999.99" }), "fair_value_below_carrying"],
  [
    "r2",
    withFa43({ term: "1", annualRent: "1050000.00", price: "6000000.00" }),
    "leaseback_not_positive",
  ],
  ["r3", withFa43({ annualRent: "750000.00" }), "leaseback_whole_asset"],
  ["r3′", withFa43({ term: "1", annualRent: "5670000.00" }), "leaseback_whole_asset"],
  [
    "r13",
    withFa43({ fairValue: "2999999.99", annualRent: "750000.00" }),
    "fair_value_below_carrying",
  ],
];
/** n1–n8 (字段错误用例): field issues the schema refuses. */
const fieldErrors = [
  withFa43({ term: "0" }),
  withFa43({ term: "2.5" }),
  withFa43({ discountRate: "0" }),
  withFa43({ discountRate: "100.00" }),
  withFa43({ carryingAmount: "-0" }),
  withFa43({ price: "5,400,000" }),
  withFa43({ annualRent: "" }),
  withFa43({ fairValue: "000000000005000000.00" }),
];
const c = withFa43({ price: "4600000.00" });
const sales: [string, SaleLeasebackInput][] = [
  ["sample", fa43Sample],
  ["c", c],
  ["f", withFa43({ price: "5000000.00" })],
  ["r3″", withFa43({ term: "1", annualRent: "5669999.99" })],
];

describe("FA-43 interpret scope for a sale (D1336)", () => {
  it("the context result is the twelve-key whitelist, its claims exactly two keys", async () => {
    const context = await read(fa43Sample, "en");
    expect(Object.keys(context)).toEqual(["scope", "teaching", "language", "input", "result"]);
    expect([context.scope, context.teaching, context.language]).toEqual([
      "saleLeaseback",
      false,
      "en",
    ]);
    expect(context.input).toEqual(fa43Sample);
    expect(context.result).toEqual({
      annuityFactor: "7.7217",
      presentValue: "3706432.77",
      offMarketAmount: "400000.00",
      marketValue: "3306432.77",
      rightOfUseAsset: "1983859.66",
      totalGain: "2000000.00",
      recognisedGain: "677426.89",
      retainedGain: "1322573.11",
      leaseLiability: "3306432.77",
      extraFinancing: "400000.00",
      entryTotal: "7383859.66",
      claims: { pricing: "aboveFair", gainShare: "mostDeferred" },
    });
    expect(Object.keys(context.result)).toHaveLength(12);
    expect(Object.keys(context.result).at(0)).toBe("annuityFactor");
    expect(Object.keys((context.result as { claims: object }).claims)).toEqual([
      "pricing",
      "gainShare",
    ]);
    const sent = JSON.stringify(context);
    expect(sent).not.toMatch(/"status"|"company"|"month"|2026-01/u);
    expect(context.result).not.toHaveProperty("transfer");
    for (const field of Object.keys(fa43Sample)) expect(context.result).not.toHaveProperty(field);
  });

  it("accepts the seven keys without field issues; a broken whole-set rule still reads", () => {
    const accepts = (input: unknown) => saleLeasebackScope.accepts(request(input) as never);
    expect(accepts(fa43Sample)).toBe(true);
    expect(accepts({ ...fa43Sample, result: {} })).toBe(false);
    expect(accepts({ ...fa43Sample, transfer: "other" })).toBe(false);
    expect(accepts({ ...fa43Sample, term: 10 })).toBe(false);
    for (const input of fieldErrors) expect(accepts(input)).toBe(false);
    for (const [, input] of ruleBreaks) expect(accepts(input)).toBe(true);
  });

  it.each(ruleBreaks)("%s: refused with its rule, no claims", async (_, input, code) => {
    const context = await read(input);
    expect(context.result).toEqual(refusedWith(code));
    expect(saleLeasebackScope.refusal(context as never)).toEqual([{ path: [], code }]);
    expect(saleLeasebackScope.claims(context as never)).toBe("");
  });

  it("the rules are answered invalid without asking the model; each sale asks it once", async () => {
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
    for (const [name, input] of sales)
      expect(await interpret(input), name).toEqual({ status: "answer", text: "answer" });
    expect(calls.count).toBe(sales.length);
  });

  it("a calculated sale is not refused; the claims instruction has both claim sentences", async () => {
    const instructionOf = async (input: SaleLeasebackInput) => {
      const context = await read(input, "en");
      expect(saleLeasebackScope.refusal(context as never)).toBeUndefined();
      return saleLeasebackScope.claims(context as never);
    };
    expect(await instructionOf(fa43Sample)).toBe(
      "Claims allowed for this result: Price 5400000.00 exceeds fair value: the 400000.00 excess is extra financing, a financial liability; market-terms lease value 3306432.77. Leaseback 3306432.77 is over half of fair value, so most rights stay: of the 2000000.00 gain, only 677426.89 is recognised, 1322573.11 retained.",
    );
    expect(await instructionOf(c)).toBe(
      "Claims allowed for this result: Price 4600000.00 is below fair value: the 400000.00 gap is prepaid rent, added to the right-of-use asset; market-terms lease value 4106432.77. Leaseback 4106432.77 is over half of fair value, so most rights stay: of the 2000000.00 gain, only 357426.89 is recognised, 1642573.11 retained.",
    );
    for (const [name, input] of sales) expect(await instructionOf(input), name).not.toMatch(NEVER);
    for (const sentence of saleLeasebackTeaching("en"))
      expect(saleLeasebackInstructions).toContain(sentence);
    expect(saleLeasebackInstructions).toContain("Never discuss whether the");
  });
});

describe("FA-43 request-scope wiring (D1336)", () => {
  it("the registry's saleLeaseback entry is this scope, right after projectSensitivity", () => {
    expect(interpretScopes.saleLeaseback).toBe(saleLeasebackScope);
    expect(checkedInterpretRequest(request(fa43Sample) as never)).toBe(saleLeasebackScope);
    const kinds = Object.keys(interpretScopes);
    expect(kinds.indexOf("saleLeaseback")).toBe(kinds.indexOf("projectSensitivity") + 1);
  });

  it("the request check refuses a field issue, a number, an extra key or another transfer", () => {
    for (const input of [
      fieldErrors[0],
      { ...fa43Sample, price: 5400000 },
      { ...fa43Sample, note: "" },
      { ...fa43Sample, transfer: "other" },
    ]) {
      expect(() => checkedInterpretRequest(request(input) as never)).toThrow();
    }
  });

  it("the server schema takes exactly the seven keys, refusing a result or any field issue", () => {
    const parses = (input: unknown) =>
      aiInterpretServerRequestSchema.safeParse(request(input)).success;
    expect(parses(fa43Sample)).toBe(true);
    for (const [, input] of ruleBreaks) expect(parses(input)).toBe(true);
    expect(parses({ ...fa43Sample, result: {} })).toBe(false);
    expect(parses({ ...fa43Sample, note: "" })).toBe(false);
    const { discountRate: _, ...missing } = fa43Sample;
    expect(parses(missing)).toBe(false);
    for (const input of fieldErrors) expect(parses(input), JSON.stringify(input)).toBe(false);
    expect(parses(withFa43({ annualRent: " 480000.00 " }))).toBe(true);
  });
});
