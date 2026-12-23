// FAMA-89 (D1337) AC 4 and 5: the interpret scope's whitelist (five keys: prior, current, steps,
// effects and claims — no status, the ten inputs only in `input`), the whole-set rules x1, x1′, x2,
// x2″, x3, x3″ and x1+x2 refused before the model is asked (200 with invalid, no model call), the
// request-scope wiring (registry right after `projectSensitivity`, server schema, request check),
// the claims instruction carrying the method, substitution and claim sentences, and each claim
// value's words against the 三端措辞 table — what it says and what it never says, over every
// fixed case, teaching included.
import {
  AiInterpretService,
  type ManagerialStatementAnalysisInput,
  managerialStatementAnalysisTeaching,
  readInterpretContext,
} from "@erp/core/application";
import {
  ma41Contrasts as contrasts,
  ma41FieldErrors,
  ma41ManagerialStatementAnalysis as ma41,
  ma41RuleBreaks,
} from "@erp/core/textbook";
import { describe, expect, it } from "vitest";
import { checkedInterpretRequest } from "../../src/application/ai-interpret-scopes/index.ts";
import {
  managerialStatementAnalysisInstructions,
  managerialStatementAnalysisScope,
} from "../../src/application/ai-interpret-scopes/managerial-statement-analysis.ts";
import { interpretScopes } from "../../src/application/ai-interpret-scopes/registry.ts";
import { aiInterpretServerRequestSchema } from "../../src/contracts/ai-interpret-request.ts";
import {
  claimText,
  figuresOf,
  type Language,
  shownOf,
} from "../support/managerial-statement-analysis.ts";

const request = (input: unknown, language: Language = "zh") =>
  ({
    company: "AI",
    month: "2026-01",
    scope: { kind: "managerialStatementAnalysis", input },
    teaching: false,
    language,
  }) as const;
const read = (input: unknown, language?: Language) =>
  managerialStatementAnalysisScope.read(undefined, request(input, language) as never);
const refusalOf = (issues: readonly string[]) => ({
  status: "invalid",
  issues: issues.map((code) => ({ path: [], code })),
});

/** Each claim value's phrase. */
const markers = {
  zh: {
    positive: "为正：",
    negative: "为负：",
    zero: "本年经营差异率为 0",
    operating: "主要来自经营",
    interestRate: "主要来自借款成本",
    leverage: "主要来自借款比重",
    tie: "没有单一的主要因素",
  },
  en: {
    positive: "is positive",
    negative: "is negative",
    zero: "spread is 0",
    operating: "mainly with operations",
    interestRate: "mainly with the cost of debt",
    leverage: "mainly with the share of debt",
    tie: "no single factor leads",
  },
} as const;
/**
 * The 不说 list for every result (D1337 三端措辞, this page's NEVER list), teaching included. The
 * instructions name some of these words only to forbid them, so they are not checked against it.
 */
const never = {
  zh: /分录|一定|保证|应当|建议|可持续增长|企业价值|平均余额|传统杜邦/u,
  en: /journal|guarantee|\bshould\b|recommend|sustainable growth|valuation|average balance/iu,
};

const cases = [
  ["sample", ma41.inputs],
  ...Object.entries(contrasts).map(([name, example]) => [name, example.inputs]),
] as [string, ManagerialStatementAnalysisInput][];

describe("MA-41 claim words (三端措辞)", () => {
  it.each(cases)("%s says only its own values' words, in Chinese and English", (_, input) => {
    const { spread, mainDriver } = figuresOf(input).claims;
    const said: string[] = [spread, mainDriver];
    for (const language of ["zh", "en"] as const) {
      const text = claimText(language, input).join("");
      for (const [value, words] of Object.entries(markers[language]))
        expect(text.includes(words), words).toBe(said.includes(value));
      const full = [text, ...managerialStatementAnalysisTeaching(language)].join("");
      expect(full).not.toMatch(never[language]);
    }
  });
});

describe("MA-41 interpret scope (D1337)", () => {
  it("the context result is the whitelist, each part exactly its keys", async () => {
    const context = await read(ma41.inputs, "en");
    expect(Object.keys(context)).toEqual(["scope", "teaching", "language", "input", "result"]);
    expect([context.scope, context.teaching, context.language]).toEqual([
      "managerialStatementAnalysis",
      false,
      "en",
    ]);
    expect(context.input).toEqual(ma41.inputs);
    const { result } = context;
    if ("status" in result) throw new Error("expected figures");
    expect(Object.keys(result)).toEqual(["prior", "current", "steps", "effects", "claims"]);
    const year = [
      ...["equity", "netProfit", "operatingMargin", "turnover", "returnOnNetOperatingAssets"],
      ...["interestRate", "spread", "leverage", "leverageContribution", "returnOnEquity"],
    ];
    expect([Object.keys(result.prior), Object.keys(result.current)]).toEqual([year, year]);
    expect(Object.keys(result.steps)).toEqual(["afterOperating", "afterInterestRate"]);
    expect(Object.keys(result.effects)).toEqual(["operating", "interestRate", "leverage", "total"]);
    expect(Object.keys(result.claims)).toEqual(["spread", "mainDriver"]);
    expect(result).toEqual(shownOf(ma41.inputs));
    expect(JSON.stringify(result)).toMatch(/^\{[^[]*\}$/u);
    expect(JSON.stringify(context)).not.toMatch(/"status"/u);
    for (const field of Object.keys(ma41.inputs)) expect(result).not.toHaveProperty(field);
  });

  it("accepts the ten keys without field issues; a broken whole-set rule still reads", () => {
    const accepts = (input: unknown) =>
      managerialStatementAnalysisScope.accepts(request(input) as never);
    expect(accepts(ma41.inputs)).toBe(true);
    expect(accepts({ ...ma41.inputs, result: ma41.expected })).toBe(false);
    for (const { inputs } of ma41FieldErrors) expect(accepts(inputs)).toBe(false);
    expect(accepts({ ...ma41.inputs, currentInterest: 84000 })).toBe(false);
    for (const { inputs } of ma41RuleBreaks) expect(accepts(inputs)).toBe(true);
  });

  const names = ["x1", "x1′", "x2", "x2″", "x3", "x3″", "x1+x2"];
  it.each(
    ma41RuleBreaks.map((example, at) => [names[at], example.issues.join(", "), example] as const),
  )("%s (%s): refused with its rule, no claims", async (_, __, { inputs, issues }) => {
    const context = await read(inputs);
    expect(context.result).toEqual(refusalOf(issues));
    expect(managerialStatementAnalysisScope.refusal(context as never)).toEqual(
      refusalOf(issues).issues,
    );
    expect(managerialStatementAnalysisScope.claims(context as never)).toBe("");
  });

  it("the seven rule breaks are answered invalid without asking the model; each fixed case asks it once", async () => {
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
    for (const { inputs, issues } of ma41RuleBreaks)
      expect(await interpret(inputs)).toEqual(refusalOf(issues));
    expect(calls.count).toBe(0);
    for (const [name, input] of cases)
      expect(await interpret(input), name).toEqual({ status: "answer", text: "answer" });
    expect(calls.count).toBe(cases.length);
  });

  it("a calculated result is not refused; the claims instruction has the claim sentences", async () => {
    const instructionOf = async (input: ManagerialStatementAnalysisInput) => {
      const context = await read(input, "en");
      expect(managerialStatementAnalysisScope.refusal(context as never)).toBeUndefined();
      return managerialStatementAnalysisScope.claims(context as never);
    };
    expect(await instructionOf(ma41.inputs)).toBe(
      "Claims allowed for this result: Prior year: RNOA 15.00%, after-tax interest rate 6.00%, leverage 0.50, ROE 19.50%; this year: 14.00%, 7.00%, 0.80, 19.60%; change 0.10 points. Chain substitution (RNOA, then the interest rate, then leverage) gives effects of -1.50, -0.50 and 2.10 points. This year's operating spread (7.00%) is positive: RNOA exceeds the after-tax interest rate, so debt raises ROE. The leverage change has the largest effect (2.10 points): ROE moved mainly with the share of debt.",
    );
    expect(await instructionOf(contrasts.operatingDown.inputs)).toContain(markers.en.operating);
    expect(await instructionOf(contrasts.interestRateLeads.inputs)).toContain(
      markers.en.interestRate,
    );
    expect(await instructionOf(contrasts.tied.inputs)).toContain(markers.en.tie);
    expect(await instructionOf(contrasts.zeroSpread.inputs)).toContain(markers.en.zero);
    expect(await instructionOf(contrasts.widest.inputs)).toContain("-1,010,000.00");
    for (const sentence of managerialStatementAnalysisTeaching("en"))
      expect(managerialStatementAnalysisInstructions).toContain(sentence);
  });
});

describe("MA-41 request-scope wiring (D1337)", () => {
  it("the registry's managerialStatementAnalysis entry is this scope, right after projectSensitivity", () => {
    expect(interpretScopes.managerialStatementAnalysis).toBe(managerialStatementAnalysisScope);
    expect(checkedInterpretRequest(request(ma41.inputs) as never)).toBe(
      managerialStatementAnalysisScope,
    );
    const kinds = Object.keys(interpretScopes);
    expect(kinds.indexOf("managerialStatementAnalysis")).toBe(
      kinds.indexOf("projectSensitivity") + 1,
    );
  });

  it("the request check refuses a field issue, a number or an extra key", () => {
    for (const input of [
      ma41FieldErrors[0]?.inputs,
      { ...ma41.inputs, currentInterest: 84000 },
      { ...ma41.inputs, note: "" },
    ]) {
      expect(() => checkedInterpretRequest(request(input) as never)).toThrow();
    }
  });

  it("the server schema takes the ten keys, refusing a result or any field issue", () => {
    const parses = (input: unknown) =>
      aiInterpretServerRequestSchema.safeParse(request(input)).success;
    expect(parses(ma41.inputs)).toBe(true);
    for (const { inputs } of ma41RuleBreaks) expect(parses(inputs)).toBe(true);
    expect(parses({ ...ma41.inputs, result: ma41.expected })).toBe(false);
    const { currentNetDebt: _, ...missing } = ma41.inputs;
    expect(parses(missing)).toBe(false);
    for (const { inputs, issues } of ma41FieldErrors)
      expect(parses(inputs), issues.join(", ")).toBe(false);
  });
});
