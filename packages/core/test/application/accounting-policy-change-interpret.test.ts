// FAMA-69 (D1271) AC 4 and 5: the interpret scope's whitelist (exactly ten result keys, the
// first five null when applied prospectively, three claims, no status), the request-scope wiring
// (registry, server schema, request check), each claim value's words against the 三端措辞 table —
// what it says and what it never says, over every fixed case — and the teaching paragraph's three
// sentences in Chinese and English.
import {
  type AccountingPolicyChangeInput,
  accountingPolicyChangeTeaching,
} from "@erp/core/application";
import {
  fa36Contrasts as contrasts,
  fa36AccountingPolicyChange as fa36,
  withFa36,
} from "@erp/core/textbook";
import { describe, expect, it } from "vitest";
import {
  accountingPolicyChangeInstructions,
  accountingPolicyChangeScope,
} from "../../src/application/ai-interpret-scopes/accounting-policy-change.ts";
import { checkedInterpretRequest } from "../../src/application/ai-interpret-scopes/index.ts";
import { interpretScopes } from "../../src/application/ai-interpret-scopes/registry.ts";
import { aiInterpretServerRequestSchema } from "../../src/contracts/ai-interpret-request.ts";
import { claimText, figuresOf, type Language } from "../support/accounting-policy-change.ts";

const request = (input: unknown, language: Language = "zh") =>
  ({
    company: "AI",
    month: "2026-01",
    scope: { kind: "accountingPolicyChange", input },
    teaching: false,
    language,
  }) as const;
const read = (input: unknown, language?: Language) =>
  accountingPolicyChangeScope.read(undefined, request(input, language) as never);

/** Each value's phrase, per claim. */
const markers = {
  zh: {
    method: {
      retrospective_application: "采用追溯调整法",
      prospective_application: "采用未来适用法",
    },
    cumulative: {
      increase: "本年年初留存收益调增",
      decrease: "本年年初留存收益调减",
      none: "累积影响数为 0.00",
      not_determined: "以前各年的差异不追溯",
    },
    current: {
      increase: "本年税前利润增加",
      decrease: "本年税前利润减少",
      none: "本年净利润不受影响",
    },
  },
  en: {
    method: {
      retrospective_application: "the change is applied retrospectively",
      prospective_application: "the change is applied prospectively",
    },
    cumulative: {
      increase: "raising opening retained earnings",
      decrease: "lowering opening retained earnings",
      none: "The cumulative effect is 0.00",
      not_determined: "differences are not carried back",
    },
    current: {
      increase: "profit before tax rises by",
      decrease: "profit before tax falls by",
      none: "net profit is unaffected",
    },
  },
} as const;
/** The 不说 list for every result: FA-35's words, estimates, the tax split, cash flows, notes. */
const never = {
  zh: /前期差错|追溯重述|以前年度损益调整|会计估计变更|应交所得税|递延所得税|现金流量|附注/u,
  en: /prior-period error|restate|P&L adjustment|change in (accounting )?estimate|tax payable|deferred tax|cash flow|notes/iu,
};
/** What each method must never say (三端措辞). */
const neverFor = {
  retrospective_application: {
    zh: /不追溯|不能切实可行|未来适用法/u,
    en: /not carried back|impracticable|prospectively/iu,
  },
  prospective_application: {
    zh: /累积影响数（税后）为|留存收益调增|留存收益调减|追溯调整法/u,
    en: /cumulative effect after tax|raising opening|lowering opening|retrospectively/iu,
  },
} as const;

const cases = [
  ["sample", fa36.inputs],
  ...Object.entries(contrasts).map(([name, example]) => [name, example.inputs]),
] as [string, AccountingPolicyChangeInput][];
const claimKinds = ["method", "cumulative", "current"] as const;

describe("FA-36 claim words (三端措辞)", () => {
  it.each(cases)("%s says only its own values' words, in Chinese and English", (_, input) => {
    const { claims } = figuresOf(input);
    for (const language of ["zh", "en"] as const) {
      const text = claimText(language, input).join("");
      for (const kind of claimKinds)
        for (const [value, words] of Object.entries(markers[language][kind]))
          expect(text.includes(words), words).toBe(value === claims[kind]);
      expect(text).not.toMatch(never[language]);
      expect(text).not.toMatch(neverFor[claims.method][language]);
    }
  });

  it("the teaching paragraph is the task book's three sentences, never the forbidden words", () => {
    expect(accountingPolicyChangeTeaching("zh")).toEqual([
      "累积影响数能切实可行地确定时采用追溯调整法，否则采用未来适用法。",
      "累积影响数是以前各年税前利润差异的税后合计，调整本年年初留存收益，分为盈余公积与未分配利润。",
      "本页只给所得税影响净额，假定差异全部计入损益。",
    ]);
    expect(accountingPolicyChangeTeaching("en")).toEqual([
      "Retrospective if the cumulative effect is practicable, otherwise prospective.",
      "The cumulative effect, earlier years' after-tax differences, adjusts opening retained earnings (surplus reserve and undistributed profit).",
      "Net tax effect only; all differences go through profit or loss.",
    ]);
    for (const language of ["zh", "en"] as const)
      expect(accountingPolicyChangeTeaching(language).join("")).not.toMatch(never[language]);
  });
});

const fiveBefore = [
  "earlierTaxEffect",
  "priorOpeningAdjustment",
  "priorTaxEffect",
  "priorNetProfitAdjustment",
  "cumulativeEffect",
] as const;

describe("FA-36 interpret scope (D1271)", () => {
  it("the context result is the ten-key whitelist, its claims exactly three keys", async () => {
    const context = await read(fa36.inputs);
    expect(Object.keys(context)).toEqual(["scope", "teaching", "language", "input", "result"]);
    expect(context.input).toEqual(fa36.inputs);
    expect(Object.keys(context.result)).toEqual([
      ...fiveBefore,
      "surplusReserveAdjustment",
      "retainedEarningsAdjustment",
      "currentTaxEffect",
      "currentNetProfitEffect",
      "claims",
    ]);
    expect(Object.keys(context.result.claims)).toEqual(["method", "cumulative", "current"]);
    const { status: _, ...whitelisted } = fa36.expected;
    expect(context.result).toEqual(whitelisted);
    expect(JSON.stringify(context)).not.toMatch(/"status"/u);
  });

  it("applied prospectively, the first five keys are present and null", async () => {
    const { result } = await read(contrasts.prospective.inputs);
    expect(fiveBefore.map((key) => [key in result, result[key]])).toEqual(
      fiveBefore.map(() => [true, null]),
    );
    const { status: _, ...whitelisted } = contrasts.prospective.expected;
    expect(result).toEqual(whitelisted);
  });

  it("accepts exactly the six keys without field issues", () => {
    const accepts = (input: unknown) =>
      accountingPolicyChangeScope.accepts(request(input) as never);
    expect(accepts(fa36.inputs)).toBe(true);
    expect(accepts(withFa36({ practicable: "no" }))).toBe(true);
    expect(accepts({ ...fa36.inputs, result: fa36.expected })).toBe(false);
    expect(accepts(withFa36({ earlierDifference: "" }))).toBe(false);
    expect(accepts(withFa36({ practicable: "no", priorDifference: "" }))).toBe(false);
    expect(accepts(withFa36({ practicable: "maybe" }))).toBe(false);
  });

  it("the Copilot claims instruction reads result.claims; the instructions carry the teaching", async () => {
    const claimsOf = async (input: AccountingPolicyChangeInput) =>
      accountingPolicyChangeScope.claims((await read(input, "en")) as never);
    const decrease = await claimsOf(contrasts.cumulativeDecrease.inputs);
    expect(decrease).toContain(markers.en.method.retrospective_application);
    expect(decrease).toContain(
      "a reduction of 600000.00, lowering opening retained earnings: surplus reserve 60000.00, undistributed profit 540000.00.",
    );
    expect(decrease).toContain("rises by 200000.00, tax expense by 50000.00");
    expect(decrease).not.toContain(markers.en.cumulative.increase);
    const prospective = await claimsOf(contrasts.prospectiveDecrease.inputs);
    expect(prospective).toContain(markers.en.cumulative.not_determined);
    expect(prospective).toContain("falls by 200000.00, tax expense by 50000.00");
    expect(prospective).not.toMatch(neverFor.prospective_application.en);
    for (const sentence of accountingPolicyChangeTeaching("en"))
      expect(accountingPolicyChangeInstructions).toContain(sentence);
  });
});

describe("FA-36 request-scope wiring (D1271)", () => {
  it("the registry's accountingPolicyChange entry is this scope", () => {
    expect(interpretScopes.accountingPolicyChange).toBe(accountingPolicyChangeScope);
    expect(checkedInterpretRequest(request(fa36.inputs) as never)).toBe(
      accountingPolicyChangeScope,
    );
  });

  it("the request check refuses a field issue, an unknown practicability or an extra key", () => {
    for (const input of [
      withFa36({ currentDifference: "" }),
      withFa36({ practicable: "maybe" }),
      { ...fa36.inputs, note: "" },
    ]) {
      expect(() => checkedInterpretRequest(request(input) as never)).toThrow();
    }
  });

  it("the server schema takes the strict six keys and refuses a result or a field issue", () => {
    const parses = (input: unknown) =>
      aiInterpretServerRequestSchema.safeParse(request(input)).success;
    expect(parses(fa36.inputs)).toBe(true);
    expect(parses({ ...fa36.inputs, result: fa36.expected })).toBe(false);
    expect(parses(withFa36({ taxRate: "1.001" }))).toBe(false);
    expect(parses(withFa36({ earlierDifference: "-1000000000" }))).toBe(false);
    expect(parses(withFa36({ practicable: "maybe" }))).toBe(false);
  });
});
