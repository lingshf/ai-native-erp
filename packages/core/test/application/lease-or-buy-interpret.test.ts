// FAMA-77 (D1311) AC 3, 4 and 5: the interpret scope's whitelist (exactly fifteen figures and the
// two claims, no status, the eight inputs only in `input`), the whole-set rule x refused before the
// model is asked (200 with invalid, no model call), the request-scope wiring (registry right after
// `lessorLease`, server schema, request check), the claims instruction carrying the claim and
// detail sentences, each claim value's words against the 三端措辞 table — what it says and what it
// never says, over every fixed case — and the teaching paragraph in the instruction.
import {
  AiInterpretService,
  type LeaseOrBuyInput,
  leaseOrBuyTeaching,
  readInterpretContext,
} from "@erp/core/application";
import { describe, expect, it } from "vitest";
import { checkedInterpretRequest } from "../../src/application/ai-interpret-scopes/index.ts";
import {
  leaseOrBuyInstructions,
  leaseOrBuyScope,
} from "../../src/application/ai-interpret-scopes/lease-or-buy.ts";
import { interpretScopes } from "../../src/application/ai-interpret-scopes/registry.ts";
import { aiInterpretServerRequestSchema } from "../../src/contracts/ai-interpret-request.ts";
import {
  claimText,
  figuresOf,
  inputOf,
  type Language,
  type LeaseOrBuyCaseName,
  leaseOrBuyCases,
  refused,
  ruleBreak,
  sampleInput,
  withSample,
} from "../support/lease-or-buy.ts";

const request = (input: unknown, language: Language = "zh") =>
  ({
    company: "AI",
    month: "2026-01",
    scope: { kind: "leaseOrBuy", input },
    teaching: false,
    language,
  }) as const;
const read = (input: unknown, language?: Language) =>
  leaseOrBuyScope.read(undefined, request(input, language) as never);

/** Each value's phrase, per claim. */
const markers = {
  zh: {
    decision: { leaseBetter: "租赁更划算", leaseNotBetter: "租赁不比购买划算" },
    residualTax: { gainTaxed: "要交所得税", noGainTax: "没有利得要交税" },
  },
  en: {
    decision: { leaseBetter: "is positive", leaseNotBetter: "is not positive" },
    residualTax: { gainTaxed: "gain is taxed", noGainTax: "so no gain is taxed" },
  },
} as const;
/** The 不说 list for every result (D1311). */
const never = {
  zh: /融资租赁|经营租赁|使用权资产|租赁负债|增值税|加速折旧|税法残值|出租人|内含利率|会计分录/u,
  en: /finance lease|operating lease|right-of-use|lease liability|\bVAT\b|accelerated depreciation|tax residual|lessor|implicit rate|journal entr/iu,
};

const names = Object.keys(leaseOrBuyCases) as LeaseOrBuyCaseName[];
const cases = names.map((name) => [name, inputOf(name)] as [string, LeaseOrBuyInput]);

describe("MA-34 claim words (三端措辞)", () => {
  it.each(cases)("%s says only its own values' words, in Chinese and English", (_, input) => {
    const { claims } = figuresOf(input);
    for (const language of ["zh", "en"] as const) {
      const [decision = "", residualTax = "", detail = ""] = claimText(language, input);
      const said = markers[language];
      for (const [value, words] of Object.entries(said.decision))
        expect(decision.includes(words), words).toBe(value === claims.decision);
      const taxed = residualTax.includes(said.residualTax.gainTaxed);
      const untaxed = residualTax.includes(said.residualTax.noGainTax);
      expect([taxed && !untaxed, untaxed]).toEqual([
        claims.residualTax === "gainTaxed",
        claims.residualTax === "noGainTax",
      ]);
      expect(decision + residualTax + detail).not.toMatch(never[language]);
    }
  });

  it("the teaching paragraph never says the forbidden words", () => {
    for (const language of ["zh", "en"] as const)
      expect(leaseOrBuyTeaching(language).join("")).not.toMatch(never[language]);
  });
});

describe("MA-34 interpret scope (D1311)", () => {
  it("the context result is the sixteen-key whitelist, its claims exactly two keys", async () => {
    const context = await read(sampleInput, "en");
    expect(Object.keys(context)).toEqual(["scope", "teaching", "language", "input", "result"]);
    expect([context.scope, context.teaching, context.language]).toEqual([
      "leaseOrBuy",
      false,
      "en",
    ]);
    expect(context.input).toEqual(sampleInput);
    const { result } = context;
    if ("status" in result) throw new Error("expected figures");
    const { status: _, ...whitelisted } = figuresOf(sampleInput);
    expect(Object.keys(result)).toEqual(Object.keys(whitelisted));
    expect(Object.keys(result)).toHaveLength(16);
    expect(Object.keys(result.claims)).toEqual(["decision", "residualTax"]);
    expect(result).toEqual(whitelisted);
    expect(JSON.stringify(context)).not.toMatch(/"status"/u);
    for (const field of Object.keys(sampleInput)) expect(result).not.toHaveProperty(field);
  });

  it("accepts the eight keys without field issues; a broken whole-set rule still reads", () => {
    const accepts = (input: unknown) => leaseOrBuyScope.accepts(request(input) as never);
    expect(accepts(sampleInput)).toBe(true);
    expect(accepts({ ...sampleInput, result: figuresOf(sampleInput) })).toBe(false);
    expect(accepts(withSample({ annualRent: "" }))).toBe(false);
    expect(accepts({ ...sampleInput, taxLife: 8 })).toBe(false);
    expect(accepts(ruleBreak)).toBe(true);
  });

  it("x: refused with lease_exceeds_tax_life, no claims", async () => {
    const context = await read(ruleBreak);
    expect(context.result).toEqual(refused);
    expect(leaseOrBuyScope.refusal(context as never)).toEqual(refused.issues);
    expect(leaseOrBuyScope.claims(context as never)).toBe("");
  });

  it("x is answered invalid without asking the model; each fixed case asks it once", async () => {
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
    expect(await interpret(ruleBreak)).toEqual(refused);
    expect(calls.count).toBe(0);
    for (const [name, input] of cases)
      expect(await interpret(input), name).toEqual({ status: "answer", text: "answer" });
    expect(calls.count).toBe(cases.length);
  });

  it("a calculated result is not refused; the claims instruction has the claim sentences", async () => {
    const context = await read(inputOf("c"), "en");
    expect(leaseOrBuyScope.refusal(context as never)).toBeUndefined();
    expect(leaseOrBuyScope.claims(context as never)).toBe(
      "Claims allowed for this result: Net advantage of leasing 14271.75 is positive: after-tax rent costs 811354.50 in present value, less than the 825626.25 net cost of buying. Residual proceeds 400000.00 exceed book value 300000.00; the 100000.00 gain is taxed 25000.00, leaving 375000.00 after tax. PV of tax shields 184398.75; PV of residual 189975.00; after-tax borrowing rate 6.00%, annuity factor 4.9173, discount factor 0.5066.",
    );
    for (const sentence of leaseOrBuyTeaching("en"))
      expect(leaseOrBuyInstructions).toContain(sentence);
  });
});

describe("MA-34 request-scope wiring (D1311)", () => {
  it("the registry's leaseOrBuy entry is this scope, right after lessorLease", () => {
    expect(interpretScopes.leaseOrBuy).toBe(leaseOrBuyScope);
    expect(checkedInterpretRequest(request(sampleInput) as never)).toBe(leaseOrBuyScope);
    const kinds = Object.keys(interpretScopes);
    expect(kinds.indexOf("leaseOrBuy")).toBe(kinds.indexOf("lessorLease") + 1);
  });

  it("the request check refuses a field issue, a number or an extra key", () => {
    for (const input of [
      withSample({ annualRent: "" }),
      { ...sampleInput, taxLife: 8 },
      { ...sampleInput, note: "" },
    ]) {
      expect(() => checkedInterpretRequest(request(input) as never)).toThrow();
    }
  });

  it("the server schema takes the eight keys, refusing a result or any field issue", () => {
    const parses = (input: unknown) =>
      aiInterpretServerRequestSchema.safeParse(request(input)).success;
    expect(parses(sampleInput)).toBe(true);
    expect(parses(ruleBreak)).toBe(true);
    expect(parses({ ...sampleInput, result: figuresOf(sampleInput) })).toBe(false);
    const { residualRate: _, ...missing } = sampleInput;
    expect(parses(missing)).toBe(false);
    for (const changes of [{ taxLife: "8.0" }, { taxRate: "100" }, { borrowingRate: "8%" }])
      expect(parses(withSample(changes)), JSON.stringify(changes)).toBe(false);
  });
});
