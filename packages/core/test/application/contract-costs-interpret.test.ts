// FAMA-96 (D1361): the interpret scope's whitelist (the 18 figures and `claims` with only
// `expedient` and `impairment`; no status; the eight inputs only in `input`; nothing of the
// company or month), the whole-set rule x1, x1″ and x1‴ refused before the model is asked (200
// with invalid, no model call), the request-scope wiring (registered right after gradualSupply,
// the strict eight-key server schema, request check) and the claims instruction word for word,
// made of the shared method, claim and total sentences.
import {
  AiInterpretService,
  type ContractCostsInput,
  calculateContractCosts,
  contractCostsClaimFigures,
  contractCostsClaimText,
  contractCostsMethodText,
  contractCostsTeaching,
  contractCostsTotalText,
  readInterpretContext,
} from "@erp/core/application";
import { describe, expect, it } from "vitest";
import {
  contractCostsInstructions,
  contractCostsScope as scope,
} from "../../src/application/ai-interpret-scopes/contract-costs.ts";
import { checkedInterpretRequest } from "../../src/application/ai-interpret-scopes/index.ts";
import { interpretScopes } from "../../src/application/ai-interpret-scopes/registry.ts";
import { aiInterpretServerRequestSchema } from "../../src/contracts/ai-interpret-request.ts";
import {
  fa47ContractCosts,
  fa47FieldErrors,
  fa47RuleBreaks,
  withFa47,
} from "../../src/textbook/fa47-contract-costs.ts";
import { fa47Contrasts } from "../../src/textbook/fa47-contract-costs-contrasts.ts";

type Language = "zh" | "en";
const request = (input: unknown, language: Language = "zh") =>
  ({
    company: "AI",
    month: "2026-01",
    scope: { kind: "contractCosts", input },
    teaching: false,
    language,
  }) as const;
const read = (input: unknown, language?: Language) =>
  scope.read(undefined, request(input, language) as never);
const refused = { status: "invalid", issues: [{ path: [], code: "elapsed_exceeds_period" }] };

/** The task book's NEVER list (D1361 三端措辞 · 不说), 23 words, case-insensitive. */
const NEVER = new RegExp(
  [
    "分录|一定|保证|应当|建议|可变对价|退货|积分|预计负债|增值税|坏账|存货",
    "journal|guarantee|should|recommend|variable consideration|refund|loyalty|provision",
    "\\bvat\\b|bad debt|inventor",
  ].join("|"),
  "iu",
);
const sample = fa47ContractCosts.inputs;
const fieldErrors = fa47FieldErrors.map(({ inputs }) => inputs);
const ruleBreaks = fa47RuleBreaks.map(({ inputs }) => inputs);
const answered = [["sample", fa47ContractCosts] as const, ...Object.entries(fa47Contrasts)].map(
  ([name, { inputs }]): [string, ContractCostsInput] => [name, inputs],
);
/** The claims instruction built from the shared sentences, as the page and the demo say them. */
const sharedClaims = (input: ContractCostsInput) => {
  const result = calculateContractCosts(input);
  if (result.status !== "calculated") throw new Error(JSON.stringify(result));
  const figures = contractCostsClaimFigures(result, input);
  const text = [
    contractCostsMethodText("en", figures),
    ...contractCostsClaimText("en", result.claims, figures),
    contractCostsTotalText("en", figures),
  ];
  return `Claims allowed for this result: ${text.join(" ")}`;
};
const method =
  "Expensed 25000.00 and 50000.00; assets 120000.00 and 360000.00, amortised so far 24000.00 " +
  "and 72000.00.";

describe("FA-47 interpret scope (D1361)", () => {
  it("the context result is the whitelist: 18 figures and two claims", async () => {
    const context = await read(sample, "en");
    expect(Object.keys(context)).toEqual(["scope", "teaching", "language", "input", "result"]);
    expect([context.scope, context.teaching, context.language]).toEqual([
      "contractCosts",
      false,
      "en",
    ]);
    expect(context.input).toEqual(sample);
    expect(JSON.stringify(context.result)).toBe(
      JSON.stringify({
        costsIncurredToObtain: "145000.00",
        costsIncurredToFulfil: "410000.00",
        expensedToObtain: "25000.00",
        expensedToFulfil: "50000.00",
        assetToObtain: "120000.00",
        assetToFulfil: "360000.00",
        monthlyToObtain: "2000.00",
        monthlyToFulfil: "6000.00",
        amortisedToObtain: "24000.00",
        amortisedToFulfil: "72000.00",
        carryingToObtain: "96000.00",
        carryingToFulfil: "288000.00",
        carryingTotal: "384000.00",
        considerationLeft: "1000000.00",
        costsToComeShown: "700000.00",
        difference: "300000.00",
        impairmentLoss: "84000.00",
        carryingAfter: "300000.00",
        claims: { expedient: "capitalised", impairment: "partial" },
      }),
    );
    expect(JSON.stringify(context)).not.toMatch(/"status"|"company"|"month"|2026-01/u);
    for (const field of Object.keys(sample)) expect(context.result).not.toHaveProperty(field);
  });

  it("accepts the eight keys without field issues; a broken whole-set rule still reads", () => {
    const accepts = (input: unknown) => scope.accepts(request(input) as never);
    expect(accepts(sample)).toBe(true);
    expect(accepts(withFa47({ incrementalCost: " 0120000.5 ", elapsedMonths: " 012 " }))).toBe(
      true,
    );
    expect(accepts({ ...sample, result: {} })).toBe(false);
    expect(accepts({ ...sample, elapsedMonths: 12 })).toBe(false);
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

  it("the rule is answered invalid without the model; each result asks it once", async () => {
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

  it("the claims instruction: the shared method, claim and total sentences", async () => {
    const instructionOf = async (input: ContractCostsInput) => {
      const context = await read(input, "en");
      expect(scope.refusal(context as never)).toBeUndefined();
      return scope.claims(context as never);
    };
    expect(await instructionOf(sample)).toBe(
      `Claims allowed for this result: ${method} 60 months is over a year: the incremental cost ` +
        "120000.00 is an asset, amortised 2000.00 a month. The carrying amount 384000.00 exceeds " +
        "1000000.00 less 700000.00, which is 300000.00: an impairment of 84000.00 leaves " +
        "300000.00. After impairment the assets total 300000.00.",
    );
    expect(await instructionOf(withFa47({ amortisationMonths: "12", elapsedMonths: "6" }))).toBe(
      "Claims allowed for this result: Expensed 145000.00 and 50000.00; assets 0.00 and " +
        "360000.00, amortised so far 0.00 and 180000.00. 12 months is a year or less: the " +
        "incremental cost 120000.00 is expensed as incurred. The carrying amount 180000.00 does " +
        "not exceed 1000000.00 less 700000.00, which is 300000.00: no impairment. After " +
        "impairment the assets total 180000.00.",
    );
    for (const [name, input] of answered) {
      expect(await instructionOf(input), name).toBe(sharedClaims(input));
      expect(await instructionOf(input), name).not.toMatch(NEVER);
    }
  });

  it("the instructions carry the teaching sentences and never judge the sorting", () => {
    for (const sentence of contractCostsTeaching("en"))
      expect(contractCostsInstructions).toContain(sentence);
    expect(contractCostsInstructions).toContain("Never judge how the costs were sorted");
  });
});

describe("FA-47 request-scope wiring (D1361)", () => {
  it("the registry's contractCosts entry is this scope, right after gradualSupply", () => {
    expect(interpretScopes.contractCosts).toBe(scope);
    expect(checkedInterpretRequest(request(sample) as never)).toBe(scope);
    const kinds = Object.keys(interpretScopes);
    expect(kinds.indexOf("contractCosts")).toBe(kinds.indexOf("gradualSupply") + 1);
  });

  it("the request check refuses a field issue, a number or an extra key", () => {
    const inputs = [fieldErrors[0], { ...sample, elapsedMonths: 12 }, { ...sample, note: "" }];
    for (const input of inputs)
      expect(() => checkedInterpretRequest(request(input) as never)).toThrow();
  });

  it("the server schema takes exactly the eight keys, refusing a result or any field issue", () => {
    const parses = (input: unknown) =>
      aiInterpretServerRequestSchema.safeParse(request(input)).success;
    expect(parses(sample)).toBe(true);
    for (const input of ruleBreaks) expect(parses(input)).toBe(true);
    expect(parses({ ...sample, result: {} })).toBe(false);
    expect(parses({ ...sample, note: "" })).toBe(false);
    const { costsToCome: _, ...missing } = sample;
    expect(parses(missing)).toBe(false);
    for (const input of fieldErrors) expect(parses(input), JSON.stringify(input)).toBe(false);
  });
});
