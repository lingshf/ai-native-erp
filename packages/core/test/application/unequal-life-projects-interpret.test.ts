// FAMA-97 (D1362) AC 4 and 5: the interpret scope's whitelist (four keys: projectA, projectB,
// commonLife and claims — no status, the seven inputs only in `input`), the whole-set rule x1 and
// x1′ refused before the model is asked (200 with invalid, no model call), the request-scope
// wiring (registry right after `contractCosts`; server schema; request check), the claims
// instruction carrying the method, claim and closing sentences, and each claim value's words
// against the 三端措辞 table — what it says and what it never says (the 19-word NEVER list), over
// every fixed case, teaching included.
import {
  AiInterpretService,
  readInterpretContext,
  type UnequalLifeProjectsInput,
  unequalLifeProjectsClaimFigures,
  unequalLifeProjectsClaimText,
  unequalLifeProjectsTeaching,
} from "@erp/core/application";
import {
  ma45Contrasts as contrasts,
  ma45FieldErrors,
  ma45RuleBreaks,
  ma45UnequalLifeProjects as ma45,
} from "@erp/core/textbook";
import { describe, expect, it } from "vitest";
import { checkedInterpretRequest } from "../../src/application/ai-interpret-scopes/index.ts";
import { interpretScopes } from "../../src/application/ai-interpret-scopes/registry.ts";
import {
  unequalLifeProjectsInstructions,
  unequalLifeProjectsScope as scope,
} from "../../src/application/ai-interpret-scopes/unequal-life-projects.ts";
import { aiInterpretServerRequestSchema } from "../../src/contracts/ai-interpret-request.ts";
import { figuresOf } from "../support/unequal-life-projects.ts";

type Language = "zh" | "en";
const request = (input: unknown, language: Language = "zh") =>
  ({
    company: "AI",
    month: "2026-01",
    scope: { kind: "unequalLifeProjects", input },
    teaching: false,
    language,
  }) as const;
const read = (input: unknown, language?: Language) =>
  scope.read(undefined, request(input, language) as never);
const refusalOf = (issues: readonly string[]) => ({
  status: "invalid",
  issues: issues.map((code) => ({ path: [], code })),
});

/** Each claim value's sentence, by claim. */
const markers = {
  zh: {
    choice: {
      projectA: "选择项目 A",
      projectB: "选择项目 B",
      tie: "按等额年金无法区分",
      neither: "两个都不可取",
    },
    naive: { agrees: "得出的排序与等额年金相同", misleads: "净现值不能直接比较" },
  },
  en: {
    choice: {
      projectA: "choose project A",
      projectB: "choose project B",
      tie: "cannot tell them apart",
      neither: "neither project is acceptable",
    },
    naive: { agrees: "gives the same ranking", misleads: "gives a different ranking" },
  },
} as const;
/** The 不说 list (D1362, this page's 19-word NEVER list) for every result, teaching included. */
const never = {
  zh: /分录|一定|保证|应当|建议|内含报酬率|回收期|现值指数|敏感|通货膨胀/u,
  en: /journal|guarantee|should|recommend|internal rate|payback|profitability index|sensitivity|inflation/iu,
};

const cases = [
  ["sample", ma45.inputs],
  ...Object.entries(contrasts).map(([name, example]) => [name, example.inputs]),
] as [string, UnequalLifeProjectsInput][];

describe("MA-45 claim words (三端措辞)", () => {
  it.each(cases)("%s says only its own values' words, in Chinese and English", (_, input) => {
    const result = figuresOf(input);
    const figures = unequalLifeProjectsClaimFigures(result, input);
    for (const language of ["zh", "en"] as const) {
      const text = unequalLifeProjectsClaimText(language, result.claims, figures).join("");
      for (const claim of ["choice", "naive"] as const)
        for (const [value, words] of Object.entries(markers[language][claim]))
          expect(text.includes(words), words).toBe(result.claims[claim] === value);
      const full = [text, ...unequalLifeProjectsTeaching(language)].join("");
      expect(full).not.toMatch(never[language]);
    }
  });

  it("the fixed cases witness all eight claim pairs", () => {
    const pairs = new Set(cases.map(([, input]) => JSON.stringify(figuresOf(input).claims)));
    expect(pairs.size).toBe(8);
  });
});

describe("MA-45 interpret scope (D1362)", () => {
  it("the context result is the whitelist, each part exactly its keys", async () => {
    const context = await read(ma45.inputs, "en");
    expect(Object.keys(context)).toEqual(["scope", "teaching", "language", "input", "result"]);
    expect([context.scope, context.teaching, context.language]).toEqual([
      "unequalLifeProjects",
      false,
      "en",
    ]);
    expect(context.input).toEqual(ma45.inputs);
    const { result } = context;
    if ("status" in result) throw new Error("expected figures");
    expect(Object.keys(result)).toEqual(["projectA", "projectB", "commonLife", "claims"]);
    const project = [
      "annuityFactor",
      "netPresentValue",
      "equivalentAnnuity",
      "commonPeriodValue",
      "timesInvested",
    ];
    expect(Object.keys(result.projectA)).toEqual(project);
    expect(Object.keys(result.projectB)).toEqual(project);
    expect(Object.keys(result.claims)).toEqual(["choice", "naive"]);
    expect(result).toEqual(ma45.expected);
    expect(JSON.stringify(context)).not.toMatch(/"status"/u);
    for (const field of Object.keys(ma45.inputs)) expect(result).not.toHaveProperty(field);
  });

  it("accepts the seven keys without field issues; a broken whole-set rule still reads", () => {
    const accepts = (input: unknown) => scope.accepts(request(input) as never);
    expect(accepts(ma45.inputs)).toBe(true);
    expect(accepts({ ...ma45.inputs, result: ma45.expected })).toBe(false);
    for (const { inputs } of ma45FieldErrors) expect(accepts(inputs)).toBe(false);
    expect(accepts({ ...ma45.inputs, lifeA: 3 })).toBe(false);
    for (const { inputs } of ma45RuleBreaks) expect(accepts(inputs)).toBe(true);
  });

  it.each(ma45RuleBreaks.map((example, at) => [at ? "x1′" : "x1", example] as const))(
    "%s: refused with its rule, no claims",
    async (_, { inputs, issues }) => {
      const context = await read(inputs);
      expect(context.result).toEqual(refusalOf(issues));
      expect(scope.refusal(context as never)).toEqual(refusalOf(issues).issues);
      expect(scope.claims(context as never)).toBe("");
    },
  );

  it("the rule breaks are answered invalid without asking the model; each case asks once", async () => {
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
    for (const { inputs, issues } of ma45RuleBreaks)
      expect(await interpret(inputs)).toEqual(refusalOf(issues));
    expect(calls.count).toBe(0);
    for (const [name, input] of cases)
      expect(await interpret(input), name).toEqual({ status: "answer", text: "answer" });
    expect(calls.count).toBe(cases.length);
  });

  it("a calculated result is not refused; the instruction has the method, claims and close", async () => {
    const instructionOf = async (input: UnequalLifeProjectsInput) => {
      const context = await read(input, "en");
      expect(scope.refusal(context as never)).toBeUndefined();
      return scope.claims(context as never);
    };
    expect(await instructionOf(ma45.inputs)).toBe(
      "Claims allowed for this result: Annuity factors 2.4869 and 4.3553; net present values 11,908.34 and 14,210.43; equivalent annuities 4,788.52 and 3,262.82. Project A's equivalent annuity 4,788.52 is higher than B's 3,262.82: choose project A. Comparing net present values directly gives a different ranking: with unequal lives they are not comparable. Repeated over a common 6 years (A × 2, B × 1), the net present values are 20,855.25 and 14,210.43, ranked as the annuities are.",
    );
    const { choice, naive } = markers.en;
    const g = await instructionOf(contrasts.neitherMisleads.inputs);
    expect([g.includes(choice.neither), g.includes(naive.misleads)]).toEqual([true, true]);
    expect(g).toContain("-3,091.66");
    expect(await instructionOf(contrasts.agreesB.inputs)).toContain(choice.projectB);
    for (const sentence of unequalLifeProjectsTeaching("en"))
      expect(unequalLifeProjectsInstructions).toContain(sentence);
  });
});

describe("MA-45 request-scope wiring (D1362)", () => {
  it("the registry's unequalLifeProjects entry is this scope, right after contractCosts", () => {
    expect(interpretScopes.unequalLifeProjects).toBe(scope);
    expect(checkedInterpretRequest(request(ma45.inputs) as never)).toBe(scope);
    const kinds = Object.keys(interpretScopes);
    expect(kinds.indexOf("unequalLifeProjects")).toBe(kinds.indexOf("contractCosts") + 1);
  });

  it("the request check refuses a field issue, a number or an extra key", () => {
    for (const input of [
      ma45FieldErrors[0]?.inputs,
      { ...ma45.inputs, lifeA: 3 },
      { ...ma45.inputs, note: "" },
    ]) {
      expect(() => checkedInterpretRequest(request(input) as never)).toThrow();
    }
  });

  it("the server schema takes the seven keys, refusing a result or any field issue", () => {
    const parses = (input: unknown) =>
      aiInterpretServerRequestSchema.safeParse(request(input)).success;
    expect(parses(ma45.inputs)).toBe(true);
    for (const { inputs } of ma45RuleBreaks) expect(parses(inputs)).toBe(true);
    expect(parses({ ...ma45.inputs, result: ma45.expected })).toBe(false);
    const { discountRate: _, ...missing } = ma45.inputs;
    expect(parses(missing)).toBe(false);
    for (const { inputs, issues } of ma45FieldErrors)
      expect(parses(inputs), issues.join(", ")).toBe(false);
  });
});
