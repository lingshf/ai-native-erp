// FAMA-57 (D1213 ③④) AC 5–6: the interpret scope's whitelist (seven result keys, two claims), each
// claim value's words against the 三端措辞 table — what it says and what it never says, cases a,
// d, e, h and i included — the fixed note, and one calculation per request (S62 rule 30).
import {
  type EconomicValueAddedInput,
  economicValueAddedClaimFigures,
  economicValueAddedClaimText,
  economicValueAddedContextResult,
  economicValueAddedPrinciple,
} from "@erp/core/application";
import {
  ma24Contrasts as contrasts,
  ma24EconomicValueAdded as ma24,
  withMa24,
} from "@erp/core/textbook";
import { beforeAll, describe, expect, it, vi } from "vitest";
import {
  economicValueAddedInstructions,
  economicValueAddedScope,
} from "../../src/application/ai-interpret-scopes/economic-value-added.ts";
import { figuresOf } from "../support/economic-value-added.ts";

type Language = "zh" | "en";
const request = (input: unknown, language: Language = "zh") =>
  ({
    company: "AI",
    month: "2026-01",
    scope: { kind: "economicValueAdded", input },
    teaching: false,
    language,
  }) as const;
const grouped = (value: string) => value.replace(/\B(?=(\d{3})+(?!\d))/gu, ",");

function claimText(language: Language, input: EconomicValueAddedInput) {
  const result = economicValueAddedContextResult(figuresOf(input));
  return economicValueAddedClaimText(
    language,
    result.claims,
    economicValueAddedClaimFigures(result, input, grouped),
  );
}
const fullText = (language: Language, input: EconomicValueAddedInput) =>
  Object.values(claimText(language, input)).join("");

/** Each value's whole branch phrase (#947: never a short word the principle may also hold). */
const markers = {
  zh: {
    value: {
      created: "创造了价值",
      breakEven: "既没有创造也没有损失价值",
      destroyed: "损失了价值",
    },
    profit: { profitable: " 为正。", notProfitable: " 不为正。" },
  },
  en: {
    value: {
      created: "so value was created",
      breakEven: "so value was neither created nor lost",
      destroyed: "so value was lost",
    },
    profit: { profitable: "is positive.", notProfitable: "is not positive." },
  },
} as const;
const combinations = {
  zh: { withoutValue: "有会计利润但没有创造价值", withoutProfit: "净利润不为正，但加回" },
  en: { withoutValue: "accounting profit but no value created", withoutProfit: "added back (" },
} as const;

function expectOnlyOwnWords(language: Language, input: EconomicValueAddedInput) {
  const text = fullText(language, input);
  const { claims } = figuresOf(input);
  for (const claim of ["value", "profit"] as const) {
    for (const [value, words] of Object.entries(markers[language][claim])) {
      expect(text.includes(words), words).toBe(value === claims[claim]);
    }
  }
  const { withoutValue, withoutProfit } = combinations[language];
  const profitable = claims.profit === "profitable";
  expect(text.includes(withoutValue)).toBe(profitable && claims.value === "destroyed");
  expect(text.includes(withoutProfit)).toBe(!profitable && claims.value === "created");
}

const cases = [
  ["sample", ma24.inputs],
  ...Object.entries(contrasts).map(([n, c]) => [n, c.inputs]),
] as [string, EconomicValueAddedInput][];
const never = [
  /亏损|回报率等于资本成本率|高 \d|应该投资|提高薪酬|法定|统一标准|最优资本结构|股价|市值|估值/u,
  /剩余收益|研发支出越多/u,
  /\bloss\b|return equals the cost rate|should invest|raise pay|statutory|uniform rate/iu,
  /optimal capital structure|share price|market value|valuation|residual income/iu,
];

describe("MA-24 claim words (三端措辞)", () => {
  it.each(cases)("%s says only its own values' words, in Chinese and English", (_, input) => {
    for (const language of ["zh", "en"] as const) {
      expectOnlyOwnWords(language, input);
      for (const words of never) expect(fullText(language, input)).not.toMatch(words);
    }
  });

  it("quotes the sample's figures as the table gives them", () => {
    expect(claimText("zh", ma24.inputs)).toEqual({
      value:
        "经济增加值为 7,550,000.00：税后净营业利润 12,500,000.00 超过资本成本 4,950,000.00，创造了价值。",
      profit: "净利润 8,000,000.00 为正。",
      combined: undefined,
      roic: "投入资本回报率 13.89%，只作对照。",
    });
  });

  it("a: the profit-without-value sentence; d: the value-without-profit sentence", () => {
    expect(claimText("zh", contrasts.profitWithoutValue.inputs).combined).toBe(
      "有会计利润但没有创造价值：会计利润只扣除了债务的利息，没有扣除股权资本的成本。",
    );
    expect(claimText("zh", contrasts.valueWithoutProfit.inputs).combined).toBe(
      "净利润不为正，但加回利息与研究开发费用调整项（税后 16,500,000.00）后，税后净营业利润超过资本成本。",
    );
  });

  it("j2: ROIC beyond the display range says so; NI is normalised from the typed text", () => {
    expect(claimText("en", contrasts.widestPositive.inputs).roic).toBe(
      "Return on invested capital is beyond the display range and is not shown.",
    );
    expect(claimText("zh", withMa24({ netProfit: " 8000000 " })).profit).toBe(
      "净利润 8,000,000.00 为正。",
    );
  });

  it("the fixed note names every point of the 口径 in both languages", () => {
    expect(economicValueAddedPrinciple("zh")).toMatch(
      /简化口径.*利息按税后加回.*研究开发费用按投资对待.*在建工程.*不计入调整后资本.*没有扣除股权资本的成本.*按未舍入的值，EVA = \(ROIC − 资本成本率\) × 调整后资本/u,
    );
    expect(economicValueAddedPrinciple("en")).toMatch(
      /Simplified basis.*interest is added back after tax.*R&D counts as an investment.*construction in progress.*left out of capital.*but not the cost of equity.*Unrounded, EVA = \(ROIC − cost rate\) × adjusted capital/u,
    );
  });
});

describe("MA-24 interpret scope (D1213 ④)", () => {
  it("the context result is the whitelist: exactly seven keys and two claims", async () => {
    const context = await economicValueAddedScope.read(undefined, request(ma24.inputs) as never);
    expect(Object.keys(context)).toEqual(["scope", "teaching", "language", "input", "result"]);
    expect(Object.keys(context.input)).toEqual(Object.keys(ma24.inputs));
    expect(Object.keys(context.result)).toEqual([
      "adjustment",
      "nopat",
      "capital",
      "charge",
      "eva",
      "roic",
      "claims",
    ]);
    expect(Object.keys(context.result.claims)).toEqual(["value", "profit"]);
    expect(JSON.stringify(context)).not.toMatch(/"status"/u);
  });

  it("the Copilot claims instruction reads result.claims", async () => {
    const context = await economicValueAddedScope.read(
      undefined,
      request(contrasts.profitWithoutValue.inputs, "en") as never,
    );
    const instruction = economicValueAddedScope.claims(context);
    expect(instruction).toContain("so value was lost");
    expect(instruction).toContain("accounting profit but no value created");
    expect(instruction).not.toContain("so value was created");
    expect(economicValueAddedInstructions).toContain(economicValueAddedPrinciple("en"));
  });
});

/** Fresh modules whose claim gate counts its calls: one call is one calculation. */
async function countingModules() {
  const gate = "../../src/contracts/economic-value-added-claims.ts";
  const calls = { count: 0 };
  vi.resetModules();
  vi.doMock(gate, async (original) => {
    const actual =
      await original<typeof import("../../src/contracts/economic-value-added-claims.ts")>();
    return {
      ...actual,
      economicValueAddedClaims: (...args: Parameters<typeof actual.economicValueAddedClaims>) => {
        calls.count += 1;
        return actual.economicValueAddedClaims(...args);
      },
    };
  });
  const application = await import("../../src/application/index.ts");
  const scope = await import("../../src/application/ai-interpret-scopes/economic-value-added.ts");
  vi.doUnmock(gate);
  return { calls, application, scope: scope.economicValueAddedScope };
}

describe("MA-24 interpret calculates once (S62 rule 30)", () => {
  let modules: Awaited<ReturnType<typeof countingModules>>;
  beforeAll(async () => {
    modules = await countingModules();
  });

  it("accepts only validates and rejects field issues, an attached result or extra keys", () => {
    const { calls, scope } = modules;
    calls.count = 0;
    expect(scope.accepts(request(ma24.inputs) as never)).toBe(true);
    expect(scope.accepts(request(withMa24({ construction: "100000000" })) as never)).toBe(false);
    expect(scope.accepts(request({ ...ma24.inputs, result: ma24.expected }) as never)).toBe(false);
    expect(scope.accepts(request({ ...ma24.inputs, goodwill: "0" }) as never)).toBe(false);
    expect(calls.count).toBe(0);
  });

  it("a valid request is calculated exactly once on its way to the model", async () => {
    const { calls, application } = modules;
    const { AiInterpretService, readInterpretContext } = application;
    const port = { complete: async () => "answer" };
    const valid = request(ma24.inputs);
    const reads = { context: () => readInterpretContext(undefined as never, valid as never) };
    calls.count = 0;
    const answer = await new AiInterpretService(reads, port as never).interpret(valid as never);
    expect(answer).toEqual({ status: "answer", text: "answer" });
    expect(calls.count).toBe(1);
  });
});
