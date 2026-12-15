// FAMA-58 (D1217 ③④) AC 5–6: the interpret scope's whitelist (five result keys, two claims), each
// claim value's words against the 三端措辞 table — what it says and what it never says, cases a,
// c and i included — the fixed note, and one calculation per request (S62 rule 30).
import {
  type ShareBasedPaymentInput,
  shareBasedPaymentClaimFigures,
  shareBasedPaymentClaimText,
  shareBasedPaymentContextResult,
  shareBasedPaymentPrinciple,
} from "@erp/core/application";
import {
  fa29Contrasts as contrasts,
  fa29ShareBasedPayment as fa29,
  withFa29,
} from "@erp/core/textbook";
import { beforeAll, describe, expect, it, vi } from "vitest";
import {
  shareBasedPaymentInstructions,
  shareBasedPaymentScope,
} from "../../src/application/ai-interpret-scopes/share-based-payment.ts";
import { figuresOf } from "../support/share-based-payment.ts";

type Language = "zh" | "en";
const request = (input: unknown, language: Language = "zh") =>
  ({
    company: "AI",
    month: "2026-01",
    scope: { kind: "shareBasedPayment", input },
    teaching: false,
    language,
  }) as const;
const grouped = (value: string) => value.replace(/\B(?=(\d{3})+(?!\d))/gu, ",");

function claimText(language: Language, input: ShareBasedPaymentInput) {
  const result = shareBasedPaymentContextResult(figuresOf(input));
  return shareBasedPaymentClaimText(
    language,
    result.claims,
    shareBasedPaymentClaimFigures(result, input, grouped),
  );
}
const fullText = (language: Language, input: ShareBasedPaymentInput) => {
  const { reversal, exercise } = claimText(language, input);
  return `${reversal}${exercise}`;
};

/** Each value's whole branch phrase (#947: never a short word the principle may also hold). */
const markers = {
  zh: {
    reversal: { none: "各年确认的费用都不为负", some: "冲减管理费用" },
    exercise: {
      none: "本页未录入行权",
      partial: "不冲回已确认的费用",
      full: "人全部行权",
    },
  },
  en: {
    reversal: {
      none: "No year's expense is negative",
      some: "credited to administrative expenses",
    },
    exercise: {
      none: "No exercise was entered on this page",
      partial: "reverses no recognised expense",
      full: "vested persons exercised",
    },
  },
} as const;

function expectOnlyOwnWords(language: Language, input: ShareBasedPaymentInput) {
  const text = fullText(language, input);
  const { claims } = figuresOf(input);
  for (const claim of ["reversal", "exercise"] as const) {
    for (const [value, words] of Object.entries(markers[language][claim])) {
      expect(text.includes(words), words).toBe(value === claims[claim]);
    }
  }
}

const cases = [
  ["sample", fa29.inputs],
  ...Object.entries(contrasts).map(([n, c]) => [n, c.inputs]),
] as [string, ShareBasedPaymentInput][];
const never = [
  /追溯调整|调整以前年度|每年费用相同|股价|估值|税|现金流|支付现金|行权确认了收入|应冲回费用|再调整/u,
  /retrospective|earlier years|same each year|share price|stock price|valuation|\btax/iu,
  /cash flow|paying cash|Black-Scholes|recognises? (?:revenue|income)/iu,
];

describe("FA-29 claim words (三端措辞)", () => {
  it.each(cases)("%s says only its own values' words, in Chinese and English", (_, input) => {
    for (const language of ["zh", "en"] as const) {
      expectOnlyOwnWords(language, input);
      for (const words of never) expect(fullText(language, input)).not.toMatch(words);
    }
  });

  it("quotes the sample's figures as the table gives them", () => {
    expect(claimText("zh", fa29.inputs)).toEqual({
      reversal: "等待期内各年确认的费用都不为负，累计成本 302,400.00。",
      exercise: "可行权的 126 人全部行权，资本公积—其他资本公积 302,400.00 全部转出。",
    });
  });

  it("a: one reversal year; c: the rest is not reversed; i: years 2 and 3 in one sentence", () => {
    expect(claimText("zh", contrasts.leaversRise.inputs).reversal).toBe(
      "第 2 年预计可行权人数下降，累计成本低于上年，当年冲减管理费用 4,000.00。",
    );
    expect(claimText("zh", contrasts.partialExercise.inputs).exercise).toBe(
      "100 人行权，转出资本公积—其他资本公积 240,000.00；其余 62,400.00 不冲回已确认的费用。",
    );
    expect(claimText("zh", contrasts.allLeft.inputs).reversal).toBe(
      "第 2、3 年预计可行权人数下降，累计成本低于上年，当年分别冲减管理费用 4,000.00、96,000.00。",
    );
    expect(claimText("en", contrasts.allLeft.inputs).reversal).toBe(
      "Years 2 and 3: lower vesting estimates cut the cumulative cost; 4,000.00 and 96,000.00 credited to administrative expenses respectively.",
    );
  });

  it("M is normalised from the typed text", () => {
    expect(claimText("en", withFa29({ exercisedPersons: " 0100 " })).exercise).toBe(
      "100 persons exercised; 240,000.00 moved out of capital reserve (other); the other 62,400.00 reverses no recognised expense.",
    );
  });

  it("the fixed note names every point of the 口径 in both languages", () => {
    expect(shareBasedPaymentPrinciple("zh")).toMatch(
      /以权益结算、只附服务期限条件.*授予日后公允价值变动不调整成本.*修正的影响只进入当年.*舍入只发生在累计数上.*行权只在权益内部结转.*不冲回已确认的费用/u,
    );
    expect(shareBasedPaymentPrinciple("en")).toMatch(
      /Equity-settled, service-only options at grant-date fair value.*re-estimates of vesting hit that year alone.*expense may be negative.*Only cumulatives are rounded.*Exercise stays in equity.*unexercised part reverses no expense/u,
    );
    for (const language of ["zh", "en"] as const) {
      for (const words of never) expect(shareBasedPaymentPrinciple(language)).not.toMatch(words);
    }
  });
});

describe("FA-29 interpret scope (D1217 ④)", () => {
  it("the context result is the whitelist: exactly five keys and two claims", async () => {
    const context = await shareBasedPaymentScope.read(undefined, request(fa29.inputs) as never);
    expect(Object.keys(context)).toEqual(["scope", "teaching", "language", "input", "result"]);
    expect(Object.keys(context.input)).toEqual(Object.keys(fa29.inputs));
    expect(Object.keys(context.result)).toEqual([
      "years",
      "vested",
      "totalExpense",
      "exercise",
      "claims",
    ]);
    expect(Object.keys(context.result.claims)).toEqual(["reversal", "exercise"]);
    expect(JSON.stringify(context)).not.toMatch(/"status"/u);
  });

  it("the Copilot claims instruction reads result.claims", async () => {
    const context = await shareBasedPaymentScope.read(
      undefined,
      request(contrasts.reversalPartialExercise.inputs, "en") as never,
    );
    const instruction = shareBasedPaymentScope.claims(context);
    expect(instruction).toContain(markers.en.reversal.some);
    expect(instruction).toContain(markers.en.exercise.partial);
    expect(instruction).not.toContain(markers.en.reversal.none);
    expect(instruction).not.toContain(markers.en.exercise.full);
    expect(shareBasedPaymentInstructions).toContain(shareBasedPaymentPrinciple("en"));
  });
});

/** Fresh modules whose claim gate counts its calls: one call is one calculation. */
async function countingModules() {
  const gate = "../../src/contracts/share-based-payment-claims.ts";
  const calls = { count: 0 };
  vi.resetModules();
  vi.doMock(gate, async (original) => {
    const actual =
      await original<typeof import("../../src/contracts/share-based-payment-claims.ts")>();
    return {
      ...actual,
      shareBasedPaymentClaims: (...args: Parameters<typeof actual.shareBasedPaymentClaims>) => {
        calls.count += 1;
        return actual.shareBasedPaymentClaims(...args);
      },
    };
  });
  const application = await import("../../src/application/index.ts");
  const scope = await import("../../src/application/ai-interpret-scopes/share-based-payment.ts");
  vi.doUnmock(gate);
  return { calls, application, scope: scope.shareBasedPaymentScope };
}

describe("FA-29 interpret calculates once (S62 rule 30)", () => {
  let modules: Awaited<ReturnType<typeof countingModules>>;
  beforeAll(async () => {
    modules = await countingModules();
  });

  it("accepts only validates and rejects field issues, an attached result or extra keys", () => {
    const { calls, scope } = modules;
    calls.count = 0;
    expect(scope.accepts(request(fa29.inputs) as never)).toBe(true);
    expect(scope.accepts(request(withFa29({ grantees: "9" })) as never)).toBe(false);
    expect(scope.accepts(request({ ...fa29.inputs, result: fa29.expected }) as never)).toBe(false);
    expect(scope.accepts(request({ ...fa29.inputs, vestedPersons: "126" }) as never)).toBe(false);
    expect(scope.accepts(request(withFa29({ left: ["10", "18"] })) as never)).toBe(false);
    expect(calls.count).toBe(0);
  });

  it("a valid request is calculated exactly once on its way to the model", async () => {
    const { calls, application } = modules;
    const { AiInterpretService, readInterpretContext } = application;
    const port = { complete: async () => "answer" };
    const valid = request(fa29.inputs);
    const reads = { context: () => readInterpretContext(undefined as never, valid as never) };
    calls.count = 0;
    const answer = await new AiInterpretService(reads, port as never).interpret(valid as never);
    expect(answer).toEqual({ status: "answer", text: "answer" });
    expect(calls.count).toBe(1);
  });
});
