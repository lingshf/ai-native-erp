// FAMA-56 (D1195 ③④) AC 5–6: the interpret scope's whitelist (eight result keys, two claims), each
// claim value's words against the 三端措辞 table — what it says and what it never says, cases e,
// o and p included — the fixed note, and one calculation per request (S62 rule 30).
import {
  type CostOfCapitalInput,
  costOfCapitalClaimFigures,
  costOfCapitalClaimText,
  costOfCapitalContextResult,
  costOfCapitalPrinciple,
} from "@erp/core/application";
import {
  ma23Contrasts as contrasts,
  ma23CostOfCapital as ma23,
  withMa23,
} from "@erp/core/textbook";
import { beforeAll, describe, expect, it, vi } from "vitest";
import {
  costOfCapitalInstructions,
  costOfCapitalScope,
} from "../../src/application/ai-interpret-scopes/cost-of-capital.ts";
import { figuresOf } from "../support/cost-of-capital.ts";

type Language = "zh" | "en";
const request = (input: unknown, language: Language = "zh") =>
  ({
    company: "AI",
    month: "2026-01",
    scope: { kind: "costOfCapital", input },
    teaching: false,
    language,
  }) as const;
const grouped = (value: string) => value.replace(/\B(?=(\d{3})+(?!\d))/gu, ",");

function claimText(language: Language, input: CostOfCapitalInput) {
  const result = costOfCapitalContextResult(figuresOf(input));
  return costOfCapitalClaimText(
    language,
    result.claims,
    costOfCapitalClaimFigures(result, input, grouped),
  );
}
const fullText = (language: Language, input: CostOfCapitalInput) =>
  Object.values(claimText(language, input)).join("");

/** Each value's whole branch phrase (#947: never a short word the principle may also hold). */
const markers = {
  zh: {
    debt: {
      absent: "没有债务，WACC 等于股权资本成本",
      cheaper: "低于两种方法估计的股权资本成本",
      notCheaper: "不低于至少一种方法估计的股权资本成本",
    },
    equityGap: {
      capmHigher: "高于股利增长模型估计",
      ddmHigher: "高于 CAPM 估计",
      equal: "两种方法估计的股权资本成本相同",
    },
  },
  en: {
    debt: {
      absent: "There is no debt",
      cheaper: "is below both estimates",
      notCheaper: "is not below at least one estimate",
    },
    equityGap: {
      capmHigher: "is above the dividend growth model's",
      ddmHigher: "is above the CAPM's",
      equal: "Both methods estimate the cost of equity at",
    },
  },
} as const;

function expectOnlyOwnWords(language: Language, input: CostOfCapitalInput) {
  const text = fullText(language, input);
  const { claims } = figuresOf(input);
  for (const claim of ["debt", "equityGap"] as const) {
    for (const [value, words] of Object.entries(markers[language][claim])) {
      expect(text.includes(words)).toBe(value === claims[claim]);
    }
  }
}

const cases = [
  ["sample", ma23.inputs],
  ...Object.entries(contrasts).map(([n, c]) => [n, c.inputs]),
] as [string, CostOfCapitalInput][];
const never = [
  /多借|越多越好|应采用|更准确|更合适的是|最优资本结构|财务杠杆风险|股价/u,
  /模型前提不成立|股权成本等于增长率|本期已付股利|两个 WACC 相差|低 0\.00|输入错误/u,
  /borrow(?:ing)? more|should use|more accurate|optimal capital structure|share price/iu,
  /both WACCs differ by|lower by 0\.00|inputs are wrong/iu,
];

describe("MA-23 claim words (三端措辞)", () => {
  it.each(cases)("%s says only its own values' words, in Chinese and English", (_, input) => {
    for (const language of ["zh", "en"] as const) {
      expectOnlyOwnWords(language, input);
      for (const words of never) expect(fullText(language, input)).not.toMatch(words);
    }
  });

  it("quotes the sample's figures as the table gives them", () => {
    expect(claimText("zh", ma23.inputs)).toEqual({
      debt: "税后债务成本 4.50%（税前 6.00% × (1 − 25.00%)）低于两种方法估计的股权资本成本；利息可在税前扣除，按未舍入的债务权重计算，税盾效应为 0.60 个百分点。",
      equityGap:
        "股利增长模型估计 11.00% 高于 CAPM 估计 10.20%，相差 0.80 个百分点，对应 WACC 分别为 8.40% 与 7.92%。",
    });
  });

  it("a: no debt quotes no tax shield; b: equal quotes one estimate and one WACC", () => {
    expect(claimText("zh", contrasts.noDebt.inputs).debt).toBe(
      "没有债务，WACC 等于股权资本成本（CAPM 10.20%，股利增长模型 11.00%），没有利息抵税效应。",
    );
    expect(fullText("en", contrasts.noDebt.inputs)).not.toMatch(/tax shield is/u);
    expect(claimText("zh", contrasts.equalEstimates.inputs).equityGap).toBe(
      "两种方法估计的股权资本成本相同，均为 10.20%，WACC 都是 7.92%。",
    );
  });

  it("d: not cheaper asks to review the inputs and keeps the tax shield sentence", () => {
    const debt = claimText("zh", contrasts.debtNotCheaper.inputs).debt;
    expect(debt).toContain("税后债务成本 10.50% 不低于至少一种方法估计的股权资本成本");
    expect(debt).toContain("宜复核输入");
    expect(debt).toContain("税盾效应为 1.40 个百分点");
  });

  it("e, o and p: 0.00 shield, 0.59 not 0.60, and a DDM estimate shown as g", () => {
    expect(claimText("zh", contrasts.noTax.inputs).debt).toContain("税盾效应为 0.00 个百分点");
    const shield = fullText("en", contrasts.shieldNotDifference.inputs);
    expect(shield).toContain("tax shield is 0.59 percentage points");
    expect(shield).not.toContain("0.60");
    expect(claimText("zh", contrasts.ddmShowsGrowth.inputs).equityGap).toContain(
      "CAPM 估计 10.20% 高于股利增长模型估计 5.00%，相差 5.20 个百分点",
    );
  });

  it("groups digits and normalises the typed rd and T", () => {
    expect(claimText("en", contrasts.widest.inputs).debt).toContain("99,999,920.00%");
    expect(claimText("zh", withMa23({ debtRate: "6", taxRate: "025" })).debt).toContain(
      "（税前 6.00% × (1 − 25.00%)）",
    );
  });

  it("the fixed note names every point of the 口径 in both languages", () => {
    expect(costOfCapitalPrinciple("zh")).toMatch(
      /市场价值.*rd × \(1 − T\).*D1 是下一期预计每股股利.*发放股利且股利按固定比率增长.*本页不判断哪一种更合适.*不能直接用作该项目的折现率/u,
    );
    expect(costOfCapitalPrinciple("en")).toMatch(
      /market-value weights.*next period's expected dividend.*constant rate.*judgement the page does not make.*not the discount rate/u,
    );
  });
});

describe("MA-23 interpret scope (D1195 ④)", () => {
  it("the context result is the whitelist: exactly eight keys and two claims", async () => {
    const context = await costOfCapitalScope.read(undefined, request(ma23.inputs) as never);
    expect(Object.keys(context)).toEqual(["scope", "teaching", "language", "input", "result"]);
    expect(Object.keys(context.input)).toEqual(Object.keys(ma23.inputs));
    expect(Object.keys(context.result)).toEqual([
      "afterTaxDebt",
      "equityCapm",
      "equityDdm",
      "debtWeight",
      "waccCapm",
      "waccDdm",
      "taxShield",
      "claims",
    ]);
    expect(Object.keys(context.result.claims)).toEqual(["debt", "equityGap"]);
    expect(JSON.stringify(context)).not.toMatch(/"status"|"equityWeight"/u);
  });

  it("the Copilot claims instruction reads result.claims", async () => {
    const context = await costOfCapitalScope.read(
      undefined,
      request(contrasts.debtNotCheaper.inputs, "en") as never,
    );
    const instruction = costOfCapitalScope.claims(context);
    expect(instruction).toContain("is not below at least one estimate");
    expect(instruction).not.toContain("is below both estimates");
    expect(costOfCapitalInstructions).toContain(costOfCapitalPrinciple("en"));
  });
});

/** Fresh modules whose claim gate counts its calls: one call is one calculation. */
async function countingModules() {
  const gate = "../../src/contracts/cost-of-capital-claims.ts";
  const calls = { count: 0 };
  vi.resetModules();
  vi.doMock(gate, async (original) => {
    const actual = await original<typeof import("../../src/contracts/cost-of-capital-claims.ts")>();
    return {
      ...actual,
      costOfCapitalClaims: (...args: Parameters<typeof actual.costOfCapitalClaims>) => {
        calls.count += 1;
        return actual.costOfCapitalClaims(...args);
      },
    };
  });
  const application = await import("../../src/application/index.ts");
  const scope = await import("../../src/application/ai-interpret-scopes/cost-of-capital.ts");
  vi.doUnmock(gate);
  return { calls, application, scope: scope.costOfCapitalScope };
}

describe("MA-23 interpret calculates once (S62 rule 30)", () => {
  let modules: Awaited<ReturnType<typeof countingModules>>;
  beforeAll(async () => {
    modules = await countingModules();
  });

  it("accepts only validates and rejects field issues, an attached result or extra keys", () => {
    const { calls, scope } = modules;
    calls.count = 0;
    expect(scope.accepts(request(ma23.inputs) as never)).toBe(true);
    expect(scope.accepts(request(withMa23({ marketReturn: "2.00" })) as never)).toBe(false);
    expect(scope.accepts(request({ ...ma23.inputs, result: ma23.expected }) as never)).toBe(false);
    expect(scope.accepts(request({ ...ma23.inputs, preferred: "0" }) as never)).toBe(false);
    expect(calls.count).toBe(0);
  });

  it("a valid request is calculated exactly once on its way to the model", async () => {
    const { calls, application } = modules;
    const { AiInterpretService, readInterpretContext } = application;
    const port = { complete: async () => "answer" };
    const valid = request(ma23.inputs);
    const reads = { context: () => readInterpretContext(undefined as never, valid as never) };
    calls.count = 0;
    const answer = await new AiInterpretService(reads, port as never).interpret(valid as never);
    expect(answer).toEqual({ status: "answer", text: "answer" });
    expect(calls.count).toBe(1);
  });
});
