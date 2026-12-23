// FAMA-84 (D1326) AC 4 and 5: the interpret scope's whitelist (exactly twelve result keys: the
// eleven amounts and the claims with only `remeasurement`; no status; the eight inputs only in
// `input`), the whole-set rules d, e, e2 and g refused before the model is asked (200 with
// invalid, no model call), the request-scope wiring (registry right after `portfolioRisk`, the
// strict eight-key server schema, request check), the claims instruction carrying the claim
// sentence word for word as the recompute output, each claim value's words against the 三端措辞
// table — what it says and what it never says, over every fixed case — and the teaching
// paragraph's three sentences in Chinese and English.
import {
  AiInterpretService,
  calculateDefinedBenefitPlan as calculate,
  type DefinedBenefitPlanInput,
  definedBenefitPlanClaimFigures,
  definedBenefitPlanClaimText,
  definedBenefitPlanTeaching,
  readInterpretContext,
} from "@erp/core/application";
import {
  fa41Contrasts as contrasts,
  fa41DefinedBenefitPlan as fa41,
  fa41FieldErrors,
  fa41RuleBreaks,
} from "@erp/core/textbook";
import { describe, expect, it } from "vitest";
import {
  definedBenefitPlanInstructions,
  definedBenefitPlanScope,
} from "../../src/application/ai-interpret-scopes/defined-benefit-plan.ts";
import { checkedInterpretRequest } from "../../src/application/ai-interpret-scopes/index.ts";
import { interpretScopes } from "../../src/application/ai-interpret-scopes/registry.ts";
import { aiInterpretServerRequestSchema } from "../../src/contracts/ai-interpret-request.ts";

type Language = "zh" | "en";
const request = (input: unknown, language: Language = "zh") =>
  ({
    company: "AI",
    month: "2026-01",
    scope: { kind: "definedBenefitPlan", input },
    teaching: false,
    language,
  }) as const;
const read = (input: unknown, language?: Language) =>
  definedBenefitPlanScope.read(undefined, request(input, language) as never);
const refusedWith = (code: string) => ({ status: "invalid", issues: [{ path: [], code }] });

/** Each claim value's phrase: whole claim words, never the teaching paragraph's. */
const markers = {
  zh: { loss: "重新计量为损失", gain: "重新计量为利得", none: "重新计量合计为 0.00" },
  en: {
    loss: "Remeasurements are a loss of",
    gain: "Remeasurements are a gain of",
    none: "Remeasurements net to 0.00",
  },
} as const;
/** The 不说 list for every result (D1326 三端措辞, this page's NEVER list). */
const never = {
  zh: /设定提存|资产上限|净资产|过去服务成本|计划修改|缩减|结算|死亡率|离职率|薪酬增长|债券|分录|过账|税|建议/u,
  en: /defined contribution|asset ceiling|net (defined benefit )?asset|past service|amendment|curtailment|settlement|mortality|turnover|salary growth|bond|journal|posting|\btax|advi[cs]e|recommend/iu,
};

const cases = [
  ["sample", fa41.inputs],
  ...Object.entries(contrasts).map(([name, example]) => [name, example.inputs]),
] as [string, DefinedBenefitPlanInput][];

/** A valid input's claim sentence, amounts as the result gives them. */
function claimText(language: Language, input: DefinedBenefitPlanInput) {
  const result = calculate(input);
  if (result.status !== "calculated") throw new Error(`no figures for ${JSON.stringify(input)}`);
  const figures = definedBenefitPlanClaimFigures(result);
  return {
    remeasurement: result.claims.remeasurement,
    text: definedBenefitPlanClaimText(language, result.claims, figures),
  };
}

describe("FA-41 claim words (三端措辞)", () => {
  it.each(cases)("%s says only its own value's words, in Chinese and English", (_, input) => {
    for (const language of ["zh", "en"] as const) {
      const { remeasurement, text } = claimText(language, input);
      for (const [value, words] of Object.entries(markers[language]))
        expect(text.includes(words), words).toBe(value === remeasurement);
      expect(text).not.toMatch(never[language]);
    }
  });

  it("the teaching paragraph is the task book's three sentences, never the forbidden words", () => {
    expect(definedBenefitPlanTeaching("zh")).toEqual([
      "设定受益计划的净负债等于设定受益义务现值减计划资产公允价值。",
      "当期服务成本与净利息（期初净负债乘以折现率，即利息费用减利息收入）计入当期损益。",
      "精算利得或损失与计划资产回报扣除利息收入后的部分属于重新计量，计入其他综合收益，以后不得转入损益。",
    ]);
    expect(definedBenefitPlanTeaching("en")).toEqual([
      "The net defined benefit liability is the present value of the obligation less the fair value of plan assets.",
      "Service cost and net interest (the opening net liability times the discount rate) go to profit or loss.",
      "Actuarial gains and losses and the return on plan assets excluding interest income are remeasurements, in other comprehensive income and never reclassified.",
    ]);
    for (const language of ["zh", "en"] as const) {
      const teaching = definedBenefitPlanTeaching(language).join("");
      expect(teaching).not.toMatch(never[language]);
      for (const words of Object.values(markers[language])) expect(teaching).not.toContain(words);
    }
  });
});

describe("FA-41 interpret scope (D1326)", () => {
  it("the context result is the twelve-key whitelist, its claims exactly one key", async () => {
    const context = await read(fa41.inputs, "en");
    expect(Object.keys(context)).toEqual(["scope", "teaching", "language", "input", "result"]);
    expect([context.scope, context.teaching, context.language]).toEqual([
      "definedBenefitPlan",
      false,
      "en",
    ]);
    expect(context.input).toEqual(fa41.inputs);
    const { result } = context;
    if ("status" in result) throw new Error("expected figures");
    const { status: _, ...whitelisted } = fa41.expected;
    expect(Object.keys(result)).toEqual(Object.keys(whitelisted));
    expect(Object.keys(result)).toHaveLength(12);
    expect(Object.keys(result.claims)).toEqual(["remeasurement"]);
    expect(result).toEqual(whitelisted);
    expect(JSON.stringify(context)).not.toMatch(/"status"/u);
    for (const field of Object.keys(fa41.inputs)) expect(result).not.toHaveProperty(field);
  });

  it("accepts the eight keys without field issues; a broken whole-set rule still reads", () => {
    const accepts = (input: unknown) => definedBenefitPlanScope.accepts(request(input) as never);
    expect(accepts(fa41.inputs)).toBe(true);
    expect(accepts({ ...fa41.inputs, result: fa41.expected })).toBe(false);
    for (const { inputs } of fa41FieldErrors) expect(accepts(inputs)).toBe(false);
    expect(accepts({ ...fa41.inputs, discountRate: 5 })).toBe(false);
    for (const { inputs } of fa41RuleBreaks) expect(accepts(inputs)).toBe(true);
  });

  it.each(fa41RuleBreaks.map(({ inputs, issues }) => [issues[0] ?? "", inputs] as const))(
    "%s: refused, no claims",
    async (code, inputs) => {
      const context = await read(inputs);
      expect(context.result).toEqual(refusedWith(code));
      expect(definedBenefitPlanScope.refusal(context as never)).toEqual([{ path: [], code }]);
      expect(definedBenefitPlanScope.claims(context as never)).toBe("");
    },
  );

  it("d, e, e2 and g are answered invalid without asking the model; each fixed case asks it once", async () => {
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
    for (const { inputs, issues } of fa41RuleBreaks)
      expect(await interpret(inputs)).toEqual(refusedWith(issues[0] ?? ""));
    expect(calls.count).toBe(0);
    for (const [name, input] of cases)
      expect(await interpret(input), name).toEqual({ status: "answer", text: "answer" });
    expect(calls.count).toBe(cases.length);
  });

  it("a calculated result is not refused; the claims instruction has the claim sentence", async () => {
    const instructionOf = async (input: DefinedBenefitPlanInput) => {
      const context = await read(input, "en");
      expect(definedBenefitPlanScope.refusal(context as never)).toBeUndefined();
      return definedBenefitPlanScope.claims(context as never);
    };
    expect(await instructionOf(fa41.inputs)).toBe(
      "Claims allowed for this result: Remeasurements are a loss of 50.00, in other comprehensive income and never reclassified: an actuarial loss of 40.00 on the obligation; plan assets returned 10.00 less than interest income.",
    );
    expect(await instructionOf(contrasts.none.inputs)).toBe(
      "Claims allowed for this result: Remeasurements net to 0.00, so other comprehensive income is unchanged: an actuarial loss of 40.00 on the obligation; plan assets returned 40.00 more than interest income.",
    );
    expect(await instructionOf(contrasts.w1.inputs)).toContain(
      "an actuarial gain of 2999999999.96",
    );
    for (const [name, input] of cases)
      expect(await instructionOf(input), name).not.toMatch(never.en);
    for (const sentence of definedBenefitPlanTeaching("en"))
      expect(definedBenefitPlanInstructions).toContain(sentence);
  });
});

describe("FA-41 request-scope wiring (D1326)", () => {
  it("the registry's definedBenefitPlan entry is this scope, right after portfolioRisk", () => {
    expect(interpretScopes.definedBenefitPlan).toBe(definedBenefitPlanScope);
    expect(checkedInterpretRequest(request(fa41.inputs) as never)).toBe(definedBenefitPlanScope);
    const kinds = Object.keys(interpretScopes);
    expect(kinds.indexOf("definedBenefitPlan")).toBe(kinds.indexOf("portfolioRisk") + 1);
  });

  it("the request check refuses a field issue, a number or an extra key", () => {
    for (const input of [
      fa41FieldErrors[0]?.inputs,
      { ...fa41.inputs, closingAssets: 870 },
      { ...fa41.inputs, note: "" },
    ]) {
      expect(() => checkedInterpretRequest(request(input) as never)).toThrow();
    }
  });

  it("the server schema takes exactly the eight keys, refusing a result or any field issue", () => {
    const parses = (input: unknown) =>
      aiInterpretServerRequestSchema.safeParse(request(input)).success;
    expect(parses(fa41.inputs)).toBe(true);
    for (const { inputs } of fa41RuleBreaks) expect(parses(inputs)).toBe(true);
    expect(parses({ ...fa41.inputs, result: fa41.expected })).toBe(false);
    expect(parses({ ...fa41.inputs, note: "" })).toBe(false);
    const { benefitsPaid: _, ...missing } = fa41.inputs;
    expect(parses(missing)).toBe(false);
    for (const { inputs, issues } of fa41FieldErrors)
      expect(parses(inputs), issues.join(", ")).toBe(false);
  });
});
