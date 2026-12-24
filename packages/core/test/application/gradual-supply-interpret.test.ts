// FAMA-95 (D1353) AC 5: the interpret scope's whitelist (three keys: make, buy and claims — no
// status, the eight inputs only in `input`), the whole-set rule x1 and x2 refused before the model
// is asked (200 with invalid, no model call), the request-scope wiring (registry right after
// `salesWithRightOfReturn`, FA-46 having merged first; server schema; request check), the claims
// instruction carrying the method and claim sentences, and each claim value's words against the
// 三端措辞 table — what it says and what it never says, over every fixed case, teaching included.
import {
  AiInterpretService,
  type GradualSupplyInput,
  gradualSupplyClaimText,
  gradualSupplyTeaching,
  readInterpretContext,
} from "@erp/core/application";
import {
  ma44Contrasts as contrasts,
  ma44FieldErrors,
  ma44RuleBreaks,
  ma44GradualSupply as ma44,
} from "@erp/core/textbook";
import { describe, expect, it } from "vitest";
import {
  gradualSupplyInstructions,
  gradualSupplyScope,
} from "../../src/application/ai-interpret-scopes/gradual-supply.ts";
import { checkedInterpretRequest } from "../../src/application/ai-interpret-scopes/index.ts";
import { interpretScopes } from "../../src/application/ai-interpret-scopes/registry.ts";
import { aiInterpretServerRequestSchema } from "../../src/contracts/ai-interpret-request.ts";
import { figuresOf } from "../support/gradual-supply.ts";

type Language = "zh" | "en";
const request = (input: unknown, language: Language = "zh") =>
  ({
    company: "AI",
    month: "2026-01",
    scope: { kind: "gradualSupply", input },
    teaching: false,
    language,
  }) as const;
const read = (input: unknown, language?: Language) =>
  gradualSupplyScope.read(undefined, request(input, language) as never);
const refusalOf = (issues: readonly string[]) => ({
  status: "invalid",
  issues: issues.map((code) => ({ path: [], code })),
});

/** Each claim value's sentence, by claim. */
const markers = {
  zh: {
    cheaper: { make: "自制的总成本低于外购", buy: "外购的总成本低于自制", same: "总成本相同" },
    tradeOff: { yes: "所以比较两项之和", no: "都不高于另一个" },
  },
  en: {
    cheaper: {
      make: "Making costs less in total",
      buy: "Buying costs less in total",
      same: "cost the same in total",
    },
    tradeOff: { yes: "so the totals are compared", no: "no higher on both" },
  },
} as const;
/** The 不说 list (D1353, this page's NEVER list) for every result, teaching included. */
const never = {
  zh: /分录|一定|保证|应当|应该|建议|最优|最佳|数量折扣|缺货|保险储备/u,
  en: /journal|guarantee|\bshould\b|recommend|optimal|\bbest\b|quantity discount|shortage|stock-?out|safety stock/iu,
};

const cases = [
  ["sample", ma44.inputs],
  ...Object.entries(contrasts).map(([name, example]) => [name, example.inputs]),
] as [string, GradualSupplyInput][];

describe("MA-44 claim words (三端措辞)", () => {
  it.each(cases)("%s says only its own values' words, in Chinese and English", (_, input) => {
    const { claims } = figuresOf(input);
    for (const language of ["zh", "en"] as const) {
      const text = gradualSupplyClaimText(language, claims).join("");
      for (const claim of ["cheaper", "tradeOff"] as const)
        for (const [value, words] of Object.entries(markers[language][claim]))
          expect(text.includes(words), words).toBe(claims[claim] === value);
      const full = [text, ...gradualSupplyTeaching(language)].join("");
      expect(full).not.toMatch(never[language]);
    }
  });
});

describe("MA-44 interpret scope (D1353)", () => {
  it("the context result is the whitelist, each part exactly its keys", async () => {
    const context = await read(ma44.inputs, "en");
    expect(Object.keys(context)).toEqual(["scope", "teaching", "language", "input", "result"]);
    expect([context.scope, context.teaching, context.language]).toEqual([
      "gradualSupply",
      false,
      "en",
    ]);
    expect(context.input).toEqual(ma44.inputs);
    const { result } = context;
    if ("status" in result) throw new Error("expected figures");
    expect(Object.keys(result)).toEqual(["make", "buy", "claims"]);
    const buy = [
      "carryingCost",
      "lot",
      "peakStock",
      "averageStock",
      "lotsPerYear",
      "inventoryCost",
      "acquisitionCost",
      "totalCost",
    ];
    expect(Object.keys(result.buy)).toEqual(buy);
    expect(Object.keys(result.make)).toEqual([
      "carryingCost",
      "lot",
      "deliveryDays",
      ...buy.slice(2),
    ]);
    expect(Object.keys(result.claims)).toEqual(["cheaper", "tradeOff"]);
    expect(result).toEqual(ma44.expected);
    expect(JSON.stringify(context)).not.toMatch(/"status"/u);
    for (const field of Object.keys(ma44.inputs)) expect(result).not.toHaveProperty(field);
  });

  it("accepts the eight keys without field issues; a broken whole-set rule still reads", () => {
    const accepts = (input: unknown) => gradualSupplyScope.accepts(request(input) as never);
    expect(accepts(ma44.inputs)).toBe(true);
    expect(accepts({ ...ma44.inputs, result: ma44.expected })).toBe(false);
    for (const { inputs } of ma44FieldErrors) expect(accepts(inputs)).toBe(false);
    expect(accepts({ ...ma44.inputs, annualDemand: 3600 })).toBe(false);
    for (const { inputs } of ma44RuleBreaks) expect(accepts(inputs)).toBe(true);
  });

  it.each(ma44RuleBreaks.map((example, at) => [`x${at + 1}`, example] as const))(
    "%s: refused with its rule, no claims",
    async (_, { inputs, issues }) => {
      const context = await read(inputs);
      expect(context.result).toEqual(refusalOf(issues));
      expect(gradualSupplyScope.refusal(context as never)).toEqual(refusalOf(issues).issues);
      expect(gradualSupplyScope.claims(context as never)).toBe("");
    },
  );

  it("the rule breaks are answered invalid without asking the model; each fixed case asks it once", async () => {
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
    for (const { inputs, issues } of ma44RuleBreaks)
      expect(await interpret(inputs)).toEqual(refusalOf(issues));
    expect(calls.count).toBe(0);
    for (const [name, input] of cases)
      expect(await interpret(input), name).toEqual({ status: "answer", text: "answer" });
    expect(calls.count).toBe(cases.length);
  });

  it("a calculated result is not refused; the claims instruction has the method and claim sentences", async () => {
    const instructionOf = async (input: GradualSupplyInput) => {
      const context = await read(input, "en");
      expect(gradualSupplyScope.refusal(context as never)).toBeUndefined();
      return gradualSupplyScope.claims(context as never);
    };
    expect(await instructionOf(ma44.inputs)).toBe(
      "Claims allowed for this result: Make (gradual supply): lot 3,000.00, delivered over 60.00 days, inventory cost 1,440.00, acquisition cost 10,800.00, total 12,240.00. Buy (basic model): order quantity 300.00, inventory cost 240.00, acquisition cost 14,400.00, total 14,640.00. Making costs less in total than buying. One option costs less to acquire and the other less to hold, so the totals are compared.",
    );
    const { cheaper, tradeOff } = markers.en;
    const same = await instructionOf(contrasts.sameNoTradeOff.inputs);
    expect([same.includes(cheaper.same), same.includes(tradeOff.no)]).toEqual([true, true]);
    expect(await instructionOf(contrasts.highSetup.inputs)).toContain(cheaper.buy);
    for (const sentence of gradualSupplyTeaching("en"))
      expect(gradualSupplyInstructions).toContain(sentence);
  });
});

describe("MA-44 request-scope wiring (D1353)", () => {
  it("the registry's gradualSupply entry is this scope, right after salesWithRightOfReturn", () => {
    expect(interpretScopes.gradualSupply).toBe(gradualSupplyScope);
    expect(checkedInterpretRequest(request(ma44.inputs) as never)).toBe(gradualSupplyScope);
    const kinds = Object.keys(interpretScopes);
    expect(kinds.indexOf("gradualSupply")).toBe(kinds.indexOf("salesWithRightOfReturn") + 1);
  });

  it("the request check refuses a field issue, a number or an extra key", () => {
    for (const input of [
      ma44FieldErrors[0]?.inputs,
      { ...ma44.inputs, annualDemand: 3600 },
      { ...ma44.inputs, note: "" },
    ]) {
      expect(() => checkedInterpretRequest(request(input) as never)).toThrow();
    }
  });

  it("the server schema takes the eight keys, refusing a result or any field issue", () => {
    const parses = (input: unknown) =>
      aiInterpretServerRequestSchema.safeParse(request(input)).success;
    expect(parses(ma44.inputs)).toBe(true);
    for (const { inputs } of ma44RuleBreaks) expect(parses(inputs)).toBe(true);
    expect(parses({ ...ma44.inputs, result: ma44.expected })).toBe(false);
    const { buyUnitPrice: _, ...missing } = ma44.inputs;
    expect(parses(missing)).toBe(false);
    for (const { inputs, issues } of ma44FieldErrors)
      expect(parses(inputs), issues.join(", ")).toBe(false);
  });
});
