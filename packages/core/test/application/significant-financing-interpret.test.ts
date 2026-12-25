// FAMA-98 (D1364): the interpret scope's whitelist (7 keys: the price, the component, the first
// and last years' interest and closing, null under the expedient, and `claims` with only
// `expedient` and `price`; no status, no schedule; the four inputs only in `input`; nothing of
// the company or month). There is no whole-set rule: every valid input is answered by the model
// and ✦ never returns `invalid`; n1–n14 never reach it. Then the request-scope wiring (registered
// right after unequalLifeProjects, the strict four-key server schema, request check) and the
// claims instruction word for word, made of the shared method, claim and close sentences.
import {
  AiInterpretService,
  type SignificantFinancingInput,
  calculateSignificantFinancing,
  readInterpretContext,
  significantFinancingClaimFigures,
  significantFinancingClaimSentences,
  significantFinancingContextResult,
  significantFinancingTeaching,
} from "@erp/core/application";
import { describe, expect, it } from "vitest";
import {
  significantFinancingInstructions,
  significantFinancingScope as scope,
} from "../../src/application/ai-interpret-scopes/significant-financing.ts";
import { checkedInterpretRequest } from "../../src/application/ai-interpret-scopes/index.ts";
import { interpretScopes } from "../../src/application/ai-interpret-scopes/registry.ts";
import { aiInterpretServerRequestSchema } from "../../src/contracts/ai-interpret-request.ts";
import {
  fa48FieldErrors,
  fa48SignificantFinancing,
  withFa48,
} from "../../src/textbook/fa48-significant-financing.ts";
import { fa48Contrasts } from "../../src/textbook/fa48-significant-financing-contrasts.ts";

type Language = "zh" | "en";
const request = (input: unknown, language: Language = "zh") =>
  ({
    company: "AI",
    month: "2026-01",
    scope: { kind: "significantFinancing", input },
    teaching: false,
    language,
  }) as const;
const read = (input: unknown, language?: Language) =>
  scope.read(undefined, request(input, language) as never);

/** The task book's NEVER list (D1364 三端措辞 · 不说), 25 words, case-insensitive. */
const NEVER = new RegExp(
  [
    "分录|一定|保证|应当|建议|可变对价|退货|积分|合同取得成本|增值税|坏账|租赁|债权投资",
    "journal|guarantee|should|recommend|variable consideration|refund|loyalty|costs to obtain",
    "\\bvat\\b|bad debt|lease|bond",
  ].join("|"),
  "iu",
);
const sample = fa48SignificantFinancing.inputs as SignificantFinancingInput;
const fieldErrors = fa48FieldErrors.map(({ inputs }) => inputs);
const answered = [
  ["sample", fa48SignificantFinancing] as const,
  ...Object.entries(fa48Contrasts),
].map(([name, { inputs }]): [string, SignificantFinancingInput] => [
  name,
  inputs as SignificantFinancingInput,
]);
/** The claims instruction built from the shared sentences, as the page and the demo say them. */
const sharedClaims = (input: SignificantFinancingInput) => {
  const result = calculateSignificantFinancing(input);
  if (result.status !== "calculated") throw new Error(JSON.stringify(result));
  const source = significantFinancingContextResult(result);
  const figures = significantFinancingClaimFigures(source, input);
  const text = significantFinancingClaimSentences("en", result.claims, figures);
  return `Claims allowed for this result: ${text.join(" ")}`;
};

describe("FA-48 interpret scope (D1364)", () => {
  it("the context result is the whitelist: 7 keys, the claims with two", async () => {
    const context = await read(sample, "en");
    expect(Object.keys(context)).toEqual(["scope", "teaching", "language", "input", "result"]);
    expect([context.scope, context.teaching, context.language]).toEqual([
      "significantFinancing",
      false,
      "en",
    ]);
    expect(context.input).toEqual(sample);
    expect(JSON.stringify(context.result)).toBe(
      JSON.stringify({
        transactionPrice: "1000000.00",
        financingComponent: "210000.00",
        firstYearInterest: "100000.00",
        firstYearClosing: "1100000.00",
        lastYearInterest: "110000.00",
        lastYearClosing: "1210000.00",
        claims: { expedient: "notApplied", price: "below" },
      }),
    );
    expect(JSON.stringify(context)).not.toMatch(/"status"|"schedule"|"company"|"month"|2026-01/u);
    for (const field of Object.keys(sample)) expect(context.result).not.toHaveProperty(field);
  });

  it("under the expedient the four year keys are null; the size never grows with n", async () => {
    const b = await read(fa48Contrasts.b?.inputs);
    expect(b.result).toEqual({
      transactionPrice: "1210000.00",
      financingComponent: "0.00",
      firstYearInterest: null,
      firstYearClosing: null,
      lastYearInterest: null,
      lastYearClosing: null,
      claims: { expedient: "applied", price: "equal" },
    });
    const keys = async (input: unknown) => Object.keys((await read(input)).result);
    expect(await keys(fa48Contrasts.e?.inputs)).toEqual(await keys(sample));
  });

  it("accepts the four keys without field issues; spellings and either timing read", () => {
    const accepts = (input: unknown) => scope.accepts(request(input) as never);
    expect(accepts(sample)).toBe(true);
    expect(accepts(withFa48({ timing: "advance" }))).toBe(true);
    expect(accepts(withFa48({ consideration: " 01210000 ", years: "02" }))).toBe(true);
    expect(accepts({ ...sample, result: {} })).toBe(false);
    expect(accepts({ ...sample, years: 2 })).toBe(false);
    for (const input of fieldErrors) expect(accepts(input), JSON.stringify(input)).toBe(false);
  });

  it("✦ never returns invalid: every valid input asks the model once", async () => {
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
    for (const [name, input] of answered) {
      const context = await read(input);
      expect(scope.refusal(context as never), name).toBeUndefined();
      expect(await interpret(input), name).toEqual({ status: "answer", text: "answer" });
    }
    expect(calls.count).toBe(answered.length);
  });

  it("the claims instruction: the shared method, claim and close sentences", async () => {
    const instructionOf = async (input: SignificantFinancingInput) =>
      scope.claims((await read(input, "en")) as never);
    expect(await instructionOf(sample)).toBe(
      "Claims allowed for this result: Year 1: interest income 100000.00, amortised cost " +
        "1100000.00; year 2: interest income 110000.00, amortised cost 1210000.00. An interval " +
        "of 2 years is over a year: the financing component is measured at 10.00% by the " +
        "effective interest method. The price 1000000.00 is 1210000.00 discounted at 10.00% for " +
        "2 years, below the consideration: the difference 210000.00 is interest income over the " +
        "2 years. Revenue is recognised at the price 1000000.00; the financing component is " +
        "210000.00.",
    );
    expect(await instructionOf(withFa48({ years: "1" }) as SignificantFinancingInput)).toBe(
      "Claims allowed for this result: An interval of 1 year is a year or less: the financing " +
        "component is ignored and the price is the consideration. The price 1210000.00 equals " +
        "the consideration 1210000.00: no financing component is recognised. Revenue is " +
        "recognised at the price 1210000.00; the financing component is 0.00.",
    );
    for (const [name, input] of answered) {
      expect(await instructionOf(input), name).toBe(sharedClaims(input));
      expect(await instructionOf(input), name).not.toMatch(NEVER);
    }
  });

  it("the instructions carry the teaching sentences and never judge the rate", () => {
    for (const sentence of significantFinancingTeaching("en"))
      expect(significantFinancingInstructions).toContain(sentence);
    expect(significantFinancingInstructions).toContain("Never judge the discount rate");
  });
});

describe("FA-48 request-scope wiring (D1364)", () => {
  it("the registry's entry is this scope, right after unequalLifeProjects", () => {
    expect(interpretScopes.significantFinancing).toBe(scope);
    expect(checkedInterpretRequest(request(sample) as never)).toBe(scope);
    const kinds = Object.keys(interpretScopes);
    expect(kinds.indexOf("significantFinancing")).toBe(kinds.indexOf("unequalLifeProjects") + 1);
  });

  it("the request check refuses a field issue, a number or an extra key", () => {
    const inputs = [fieldErrors[0], { ...sample, years: 2 }, { ...sample, note: "" }];
    for (const input of inputs)
      expect(() => checkedInterpretRequest(request(input) as never)).toThrow();
  });

  it("the server schema takes exactly the four keys, refusing a result or any field issue", () => {
    const parses = (input: unknown) =>
      aiInterpretServerRequestSchema.safeParse(request(input)).success;
    expect(parses(sample)).toBe(true);
    for (const [name, input] of answered) expect(parses(input), name).toBe(true);
    expect(parses({ ...sample, result: {} })).toBe(false);
    expect(parses({ ...sample, note: "" })).toBe(false);
    const { discountRate: _, ...missing } = sample;
    expect(parses(missing)).toBe(false);
    for (const input of fieldErrors) expect(parses(input), JSON.stringify(input)).toBe(false);
  });
});
