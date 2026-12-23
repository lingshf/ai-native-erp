// FAMA-87 (D1332) AC 4 and 5: the interpret scope's whitelist (seven keys: the five figures, the
// variables and the claims — no status, no present value, the eight inputs only in `input`), the
// whole-set rules h′, k′, z, z′, y and x refused before the model is asked (200 with invalid, no
// model call), the request-scope wiring (registry right after `convertibleBond`, server schema,
// request check), the claims instruction carrying the method, price and claim sentences, each
// claim value's words against the 三端措辞 table — what it says and what it never says, over every
// fixed case — and the teaching paragraph's three sentences in Chinese and English.
import {
  AiInterpretService,
  type ProjectSensitivityInput,
  projectSensitivityTeaching,
  readInterpretContext,
} from "@erp/core/application";
import {
  ma40Contrasts as contrasts,
  ma40FieldErrors,
  ma40ProjectSensitivity as ma40,
  ma40RuleBreaks,
} from "@erp/core/textbook";
import { describe, expect, it } from "vitest";
import { checkedInterpretRequest } from "../../src/application/ai-interpret-scopes/index.ts";
import {
  projectSensitivityInstructions,
  projectSensitivityScope,
} from "../../src/application/ai-interpret-scopes/project-sensitivity.ts";
import { interpretScopes } from "../../src/application/ai-interpret-scopes/registry.ts";
import { aiInterpretServerRequestSchema } from "../../src/contracts/ai-interpret-request.ts";
import { claimText, figuresOf, type Language } from "../support/project-sensitivity.ts";

const request = (input: unknown, language: Language = "zh") =>
  ({
    company: "AI",
    month: "2026-01",
    scope: { kind: "projectSensitivity", input },
    teaching: false,
    language,
  }) as const;
const read = (input: unknown, language?: Language) =>
  projectSensitivityScope.read(undefined, request(input, language) as never);
const refusalOf = (issues: readonly string[]) => ({
  status: "invalid",
  issues: issues.map((code) => ({ path: [], code })),
});

/** Each claim value's phrase. */
const markers = {
  zh: {
    volume: "其次是销量",
    unitVariableCost: "其次是单位变动成本",
    tie: "并列其次",
    fragile: "就会使净现值不为正",
    robust: "净现值仍为正",
  },
  en: {
    volume: "Next is volume",
    unitVariableCost: "Next is unit variable cost",
    tie: "tie next",
    fragile: "leaves NPV not positive",
    robust: "NPV stays positive",
  },
} as const;
/**
 * The 不说 list for every result (D1332 三端措辞, this page's NEVER list), teaching included. The
 * instructions name some of these words only to forbid them, so they are not checked against it.
 */
const never = {
  zh: /情景分析|概率|蒙特卡洛|期望值|标准差|实物期权|风险调整|分录|一定|保证|应当|建议/u,
  en: /scenario|probabilit|monte carlo|expected value|standard deviation|real option|risk-adjusted|journal|guarantee|\bshould\b|recommend/iu,
};

const cases = [
  ["sample", ma40.inputs],
  ...Object.entries(contrasts).map(([name, example]) => [name, example.inputs]),
] as [string, ProjectSensitivityInput][];

describe("MA-40 claim words (三端措辞)", () => {
  it.each(cases)("%s says only its own values' words, in Chinese and English", (_, input) => {
    const { runnerUp, adverseTen } = figuresOf(input).claims;
    const said: string[] = [runnerUp, adverseTen.kind];
    for (const language of ["zh", "en"] as const) {
      const text = claimText(language, input).join("");
      for (const [value, words] of Object.entries(markers[language]))
        expect(text.includes(words), words).toBe(said.includes(value));
      const full = [text, ...projectSensitivityTeaching(language)].join("");
      expect(full).not.toMatch(never[language]);
    }
  });

  it("the teaching paragraph is the task book's three sentences", () => {
    expect(projectSensitivityTeaching("zh")).toEqual([
      "临界值是使净现值为 0 的变量取值，变动率 = −1 ÷ 敏感系数。",
      "敏感系数绝对值越大，净现值对该变量越敏感。",
      "净现值为正时，单价总是最敏感。",
    ]);
    expect(projectSensitivityTeaching("en")).toEqual([
      "A break-even value makes NPV 0; its change = −1 ÷ the coefficient.",
      "The larger the coefficient's size, the more sensitive NPV is.",
      "With a positive NPV, price always ranks first.",
    ]);
  });
});

describe("MA-40 interpret scope (D1332)", () => {
  it("the context result is the whitelist, its claims exactly two keys", async () => {
    const context = await read(ma40.inputs, "en");
    expect(Object.keys(context)).toEqual(["scope", "teaching", "language", "input", "result"]);
    expect([context.scope, context.teaching, context.language]).toEqual([
      "projectSensitivity",
      false,
      "en",
    ]);
    expect(context.input).toEqual(ma40.inputs);
    const { result } = context;
    if ("status" in result) throw new Error("expected figures");
    expect(Object.keys(result)).toEqual([
      ...["contributionMargin", "depreciation", "operatingCashFlow", "netPresentValue"],
      ...["annuityFactor", "variables", "claims"],
    ]);
    expect(Object.keys(result.claims)).toEqual(["runnerUp", "adverseTen"]);
    const { status: _, presentValue: __, ...whitelisted } = figuresOf(ma40.inputs);
    expect(result).toEqual(whitelisted);
    expect(JSON.stringify(context)).not.toMatch(/"status"|"presentValue"/u);
    for (const field of Object.keys(ma40.inputs)) expect(result).not.toHaveProperty(field);
  });

  it("accepts the eight keys without field issues; a broken whole-set rule still reads", () => {
    const accepts = (input: unknown) => projectSensitivityScope.accepts(request(input) as never);
    expect(accepts(ma40.inputs)).toBe(true);
    expect(accepts({ ...ma40.inputs, result: ma40.expected })).toBe(false);
    for (const { inputs } of ma40FieldErrors) expect(accepts(inputs)).toBe(false);
    expect(accepts({ ...ma40.inputs, life: 5 })).toBe(false);
    for (const { inputs } of ma40RuleBreaks) expect(accepts(inputs)).toBe(true);
  });

  const names = ["h′", "k′", "z", "z′", "y", "x"];
  it.each(
    ma40RuleBreaks.map((example, at) => [names[at], example.issues.join(", "), example] as const),
  )("%s (%s): refused with its rule, no claims", async (_, __, { inputs, issues }) => {
    const context = await read(inputs);
    expect(context.result).toEqual(refusalOf(issues));
    expect(projectSensitivityScope.refusal(context as never)).toEqual(refusalOf(issues).issues);
    expect(projectSensitivityScope.claims(context as never)).toBe("");
  });

  it("h′, k′, z, z′, y and x are answered invalid without asking the model; each fixed case asks it once", async () => {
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
    for (const { inputs, issues } of ma40RuleBreaks)
      expect(await interpret(inputs)).toEqual(refusalOf(issues));
    expect(calls.count).toBe(0);
    for (const [name, input] of cases)
      expect(await interpret(input), name).toEqual({ status: "answer", text: "answer" });
    expect(calls.count).toBe(cases.length);
  });

  it("a calculated result is not refused; the claims instruction has the claim sentences", async () => {
    const instructionOf = async (input: ProjectSensitivityInput) => {
      const context = await read(input, "en");
      expect(projectSensitivityScope.refusal(context as never)).toBeUndefined();
      return projectSensitivityScope.claims(context as never);
    };
    expect(await instructionOf(ma40.inputs)).toBe(
      "Claims allowed for this result: Depreciation 120000.00, after-tax operating cash flow 180000.00 a year, annuity factor 3.7908, NPV 82341.62; coefficient = % change in NPV ÷ % change in the variable (each +10% alone). Price is the most sensitive (coefficient 34.53; break-even 97.10, change -2.90%). Next is unit variable cost (-20.72): 60.00 exceeds the unit contribution margin 40.00. On this page's basis, a 10% adverse change in price, volume or unit variable cost alone leaves NPV not positive.",
    );
    expect(await instructionOf(contrasts.volumeNext.inputs)).toContain(markers.en.volume);
    expect(await instructionOf(contrasts.tied.inputs)).toContain(markers.en.tie);
    expect(await instructionOf(contrasts.robust.inputs)).toContain(markers.en.robust);
    for (const sentence of projectSensitivityTeaching("en"))
      expect(projectSensitivityInstructions).toContain(sentence);
  });
});

describe("MA-40 request-scope wiring (D1332)", () => {
  it("the registry's projectSensitivity entry is this scope, right after equityMethodTransition", () => {
    expect(interpretScopes.projectSensitivity).toBe(projectSensitivityScope);
    expect(checkedInterpretRequest(request(ma40.inputs) as never)).toBe(projectSensitivityScope);
    const kinds = Object.keys(interpretScopes);
    expect(kinds.indexOf("projectSensitivity")).toBe(kinds.indexOf("equityMethodTransition") + 1);
  });

  it("the request check refuses a field issue, a number or an extra key", () => {
    for (const input of [
      ma40FieldErrors[0]?.inputs,
      { ...ma40.inputs, life: 5 },
      { ...ma40.inputs, note: "" },
    ]) {
      expect(() => checkedInterpretRequest(request(input) as never)).toThrow();
    }
  });

  it("the server schema takes the eight keys, refusing a result or any field issue", () => {
    const parses = (input: unknown) =>
      aiInterpretServerRequestSchema.safeParse(request(input)).success;
    expect(parses(ma40.inputs)).toBe(true);
    for (const { inputs } of ma40RuleBreaks) expect(parses(inputs)).toBe(true);
    expect(parses({ ...ma40.inputs, result: ma40.expected })).toBe(false);
    const { discountRate: _, ...missing } = ma40.inputs;
    expect(parses(missing)).toBe(false);
    for (const { inputs, issues } of ma40FieldErrors)
      expect(parses(inputs), issues.join(", ")).toBe(false);
  });
});
