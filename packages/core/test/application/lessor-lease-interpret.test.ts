// FAMA-75 (D1309) AC 3, 4 and 5: the interpret scope's whitelist (exactly nine result keys, the
// claims exactly two, no status and no schedule; an operating lease's G, N, UF and I1 null), the
// whole-set rule n4 refused before the model is asked (200 with invalid, no model call), the
// request-scope wiring (registry right after `enterpriseValuation`, server schema, request check),
// the claims instruction carrying the claim and detail sentences, each claim value's words against
// the 三端措辞 table — what it says and what it never says, over every fixed case — and the
// teaching paragraph's three sentences in Chinese and English.
import {
  AiInterpretService,
  type LessorLeaseInput,
  lessorLeaseTeaching,
  readInterpretContext,
} from "@erp/core/application";
import {
  fa38Contrasts as contrasts,
  fa38LessorLease as fa38,
  fa38FieldErrors,
  fa38RuleBreaks,
  withFa38,
} from "@erp/core/textbook";
import { describe, expect, it } from "vitest";
import { checkedInterpretRequest } from "../../src/application/ai-interpret-scopes/index.ts";
import {
  lessorLeaseInstructions,
  lessorLeaseScope,
} from "../../src/application/ai-interpret-scopes/lessor-lease.ts";
import { interpretScopes } from "../../src/application/ai-interpret-scopes/registry.ts";
import { aiInterpretServerRequestSchema } from "../../src/contracts/ai-interpret-request.ts";
import { claimText, figuresOf, type Language } from "../support/lessor-lease.ts";

const request = (input: unknown, language: Language = "zh") =>
  ({
    company: "AI",
    month: "2026-01",
    scope: { kind: "lessorLease", input },
    teaching: false,
    language,
  }) as const;
const read = (input: unknown, language?: Language) =>
  lessorLeaseScope.read(undefined, request(input, language) as never);
const [n4] = fa38RuleBreaks as [(typeof fa38RuleBreaks)[number]];
const refused = { status: "invalid", issues: [{ path: [], code: "term_exceeds_life" }] };

/** Each value's phrase, per claim and for the classification. */
const markers = {
  zh: {
    term: { met: "，满足租赁期标准", notMet: "不满足租赁期标准" },
    presentValue: { met: "，满足现值标准", notMet: "不满足现值标准" },
    classification: { finance: "分类为融资租赁", operating: "分类为经营租赁" },
  },
  en: {
    term: { met: "the term test is met", notMet: "the term test is not met" },
    presentValue: { met: "present-value test is met", notMet: "present-value test is not met" },
    classification: { finance: "a finance lease", operating: "an operating lease" },
  },
} as const;
/** The 不说 list for every result (D1309). */
const never = {
  zh: /承租人|租赁负债|使用权资产|所有权转移|优惠购买|专用资产|折旧|售后租回|转租|租赁变更|应当出租|应当购买|经营得/u,
  en: /lessee|lease liability|right-of-use|transfer of ownership|bargain purchase|specialised asset|depreciation|sale and leaseback|sublease|lease modification|should lease|should buy|well run/iu,
};

const cases = [
  ["sample", fa38.inputs],
  ...Object.entries(contrasts).map(([name, example]) => [name, example.inputs]),
] as [string, LessorLeaseInput][];

describe("FA-38 claim words (三端措辞)", () => {
  it.each(cases)("%s says only its own values' words, in Chinese and English", (_, input) => {
    const { claims, classification } = figuresOf(input);
    const values = { ...claims, classification } as Record<string, string>;
    for (const language of ["zh", "en"] as const) {
      const text = claimText(language, input).join("");
      for (const [claim, phrases] of Object.entries(markers[language]))
        for (const [value, words] of Object.entries(phrases))
          expect(text.includes(words), words).toBe(value === values[claim]);
      expect(text).not.toMatch(never[language]);
    }
  });

  it("the teaching paragraph is the task book's three sentences, never the forbidden words", () => {
    expect(lessorLeaseTeaching("zh")).toEqual([
      "实质上转移了与资产所有权有关的几乎全部风险和报酬的租赁，出租人分为融资租赁，其余为经营租赁。",
      "融资租赁下，出租人按租赁投资净额（租赁收款额与未担保余值按内含利率折成的现值）入账，投资总额超出净额的部分按实际利率法确认为利息收入。",
      "经营租赁下，出租人保留该资产，按直线法把租金确认为收入。",
    ]);
    expect(lessorLeaseTeaching("en")).toEqual([
      "A lessor classifies a lease as a finance lease if it transfers substantially all the risks and rewards of ownership, and otherwise as an operating lease.",
      "Under a finance lease the lessor carries the net investment, the receipts and unguaranteed residual discounted at the implicit rate, and earns the rest of the gross investment as interest by the effective-interest method.",
      "Under an operating lease the lessor keeps the asset and recognises the rent as income on a straight-line basis.",
    ]);
    for (const language of ["zh", "en"] as const)
      expect(lessorLeaseTeaching(language).join("")).not.toMatch(never[language]);
  });
});

describe("FA-38 interpret scope (D1309)", () => {
  it("the context result is the nine-key whitelist, its claims exactly two keys", async () => {
    const context = await read(fa38.inputs, "en");
    expect(Object.keys(context)).toEqual(["scope", "teaching", "language", "input", "result"]);
    expect([context.scope, context.teaching, context.language]).toEqual([
      "lessorLease",
      false,
      "en",
    ]);
    expect(context.input).toEqual(fa38.inputs);
    const { result } = context;
    if ("status" in result) throw new Error("expected figures");
    expect(Object.keys(result)).toEqual([
      "receiptsPresentValue",
      "fairValue",
      "classification",
      "grossInvestment",
      "netInvestment",
      "unearnedFinanceIncome",
      "firstPeriodInterest",
      "totalRentalIncome",
      "claims",
    ]);
    expect(Object.keys(result.claims)).toEqual(["term", "presentValue"]);
    const { status: _, ...whitelisted } = fa38.expected;
    expect(result).toEqual(whitelisted);
    expect(JSON.stringify(context)).not.toMatch(/"status"|"schedule"|"opening"|"closing"/u);
  });

  it("an operating lease (c): G, N, UF and I1 are null, the rent over the term is sent", async () => {
    const { result } = await read(contrasts.operating.inputs);
    if ("status" in result) throw new Error("expected figures");
    const { grossInvestment, netInvestment, unearnedFinanceIncome, firstPeriodInterest } = result;
    expect([grossInvestment, netInvestment, unearnedFinanceIncome, firstPeriodInterest]).toEqual([
      null,
      null,
      null,
      null,
    ]);
    expect([result.classification, result.totalRentalIncome]).toEqual(["operating", "500000.00"]);
  });

  it("accepts the five keys without field issues; a broken whole-set rule still reads", () => {
    const accepts = (input: unknown) => lessorLeaseScope.accepts(request(input) as never);
    expect(accepts(fa38.inputs)).toBe(true);
    expect(accepts({ ...fa38.inputs, result: fa38.expected })).toBe(false);
    expect(accepts(withFa38({ rent: "" }))).toBe(false);
    expect(accepts({ ...fa38.inputs, periods: 5 })).toBe(false);
    for (const { inputs } of fa38RuleBreaks) expect(accepts(inputs)).toBe(true);
  });

  it("n4: refused with term_exceeds_life, no claims", async () => {
    const context = await read(n4.inputs);
    expect(lessorLeaseScope.refusal(context as never)).toEqual(refused.issues);
    expect(lessorLeaseScope.claims(context as never)).toBe("");
  });

  it("n4 is answered invalid without asking the model; the sample asks it once", async () => {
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
    for (const { inputs } of fa38RuleBreaks) expect(await interpret(inputs)).toEqual(refused);
    expect(calls.count).toBe(0);
    expect(await interpret(fa38.inputs)).toEqual({ status: "answer", text: "answer" });
    expect(calls.count).toBe(1);
  });

  it("a calculated result is not refused; the claims instruction has the claim sentences", async () => {
    const instructionOf = async (input: LessorLeaseInput) => {
      const context = await read(input, "en");
      expect(lessorLeaseScope.refusal(context as never)).toBeUndefined();
      return lessorLeaseScope.claims(context as never);
    };
    expect(await instructionOf(fa38.inputs)).toBe(
      "Claims allowed for this result: The 5-period term is at least 75% of the 6-period useful life, so the term test is met. The receipts' present value of 421236.38 is at least 90% of the 436181.54 fair value, so the present-value test is met. So it is a finance lease: gross investment 520000.00, net investment 436181.54, unearned finance income 83818.46.",
    );
    const operating = await instructionOf(contrasts.operating.inputs);
    expect(operating).toContain(markers.en.term.notMet);
    expect(operating).toContain(markers.en.presentValue.notMet);
    expect(operating).toContain(
      "So it is an operating lease: rental income of 100000.00 each period, 500000.00 over the term.",
    );
    for (const sentence of lessorLeaseTeaching("en"))
      expect(lessorLeaseInstructions).toContain(sentence);
  });
});

describe("FA-38 request-scope wiring (D1309)", () => {
  it("the registry's lessorLease entry is this scope, right after enterpriseValuation", () => {
    expect(interpretScopes.lessorLease).toBe(lessorLeaseScope);
    expect(checkedInterpretRequest(request(fa38.inputs) as never)).toBe(lessorLeaseScope);
    const kinds = Object.keys(interpretScopes);
    expect(kinds.indexOf("lessorLease")).toBe(kinds.indexOf("enterpriseValuation") + 1);
  });

  it("the request check refuses a field issue, a number or an extra key", () => {
    for (const input of [
      withFa38({ rent: "" }),
      { ...fa38.inputs, periods: 5 },
      { ...fa38.inputs, note: "" },
    ]) {
      expect(() => checkedInterpretRequest(request(input) as never)).toThrow();
    }
  });

  it("the server schema takes the five keys, refusing a result or any field issue", () => {
    const parses = (input: unknown) =>
      aiInterpretServerRequestSchema.safeParse(request(input)).success;
    expect(parses(fa38.inputs)).toBe(true);
    expect(parses(n4.inputs)).toBe(true);
    expect(parses({ ...fa38.inputs, result: fa38.expected })).toBe(false);
    for (const { inputs, issues } of fa38FieldErrors)
      expect(parses(inputs), issues.join(", ")).toBe(false);
  });
});
