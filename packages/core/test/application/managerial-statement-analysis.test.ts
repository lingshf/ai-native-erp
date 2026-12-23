// FAMA-89 (D1337) AC 1 and 3: MA-41's sample and contrasts a–k, z′, u, o, r, x2′, x3′, w in every
// figure, keys in order; the sample's exact ROE as N ÷ E and by chain substitution; w's widths;
// the three whole-set rules in order (x1, x1′, x2, x2″, x3, x3″, x1+x2) and their exact edges; the
// eleven claim pairs' witnesses and the boundaries h / z′, u, o and r. The Claim 渲染清单 is in
// managerial-statement-analysis-claim-text.test.ts.
import {
  calculateManagerialStatementAnalysis,
  managerialStatementAnalysisRuleCodes,
} from "@erp/core/contracts/managerial-statement-analysis";
import {
  type ManagerialStatementAnalysisContrast,
  ma41Contrasts as contrasts,
  ma41ManagerialStatementAnalysis as ma41,
  ma41RuleBreaks,
  withMa41,
} from "@erp/core/textbook";
import { describe, expect, it } from "vitest";
import {
  codesOf,
  compare,
  type Fraction,
  figuresOf,
  grouped,
  ratiosOf,
  shownOf,
  substitutionOf,
  yearsOf,
  ZERO,
} from "../support/managerial-statement-analysis.ts";

type Name = "sample" | keyof typeof contrasts;
const guards: Record<Name, string> = {
  sample: "sample: ROE 19.50% → 19.60%, leverage adds 2.10 and leads, spread positive",
  operatingDown: "a: P1 270,000, RNOA's fall of 7.50 points leads",
  interestRateLeads: "b: RNOA unchanged, the interest rate's -3.00 leads",
  tied: "c: I1 108,000, |-1.50| = |-1.50| = |1.50| exactly, a tie",
  negativeOperating: "d: P1 135,000 turns the spread negative, operating leads",
  negativeInterestRate: "e: a negative spread, the interest rate leads",
  negativeProfit: "f: a net loss of 5,000 at leverage 20.00, leverage leads",
  negativeTied: "g: interest rate and leverage tie at -5.00",
  zeroSpread: "h: P1 189,000, R = i = 7% exactly, a zero spread",
  zeroInterestRate: "j: R = i = 15%, the interest rate leads",
  zeroTied: "k: R = i = 19.5%, 6.75 and -6.75 tie, ROE unchanged",
  spreadJustPositive: "z′: P1 189,000.01 shows h's spread 0.00 yet is positive",
  unchanged: "u: both years alike, three zero effects tie",
  zeroAtFloor: "o: P1 and I1 at 0, net profit 0.00",
  roundingGap: "r: total 0.11 while the shown effects sum to 0.10",
  interestAtHundred: "x2′: I1 = D1, an interest rate of 100.00% is allowed",
  leverageBelowHundred: "x3′: leverage shown 100.00, exactly below 100, allowed",
  widest: "w: every table at its widest, on the edges of rules 2 and 3",
};
const cases = [["sample", ma41], ...Object.entries(contrasts)].map(
  ([name, example]) => [guards[name as Name], example] as const,
) as [string, ManagerialStatementAnalysisContrast][];
/** The sample and a–k: the eleven reachable claim pairs (zero × leverage is not). */
const witnesses = [
  ma41,
  ...(["operatingDown", "interestRateLeads", "tied", "negativeOperating"] as const),
  ...(["negativeInterestRate", "negativeProfit", "negativeTied", "zeroSpread"] as const),
  ...(["zeroInterestRate", "zeroTied"] as const),
].map((key) => (typeof key === "string" ? contrasts[key] : key));

describe("MA-41 managerial statement analysis", () => {
  it.each(cases)("%s: every hand-calculated figure and claim, keys in order", (_, example) => {
    expect(JSON.stringify(shownOf(example.inputs))).toBe(JSON.stringify(example.expected));
    expect(calculateManagerialStatementAnalysis(example.inputs)).toEqual({
      status: "calculated",
      ...example.expected,
    });
  });

  it("the result's keys in order", () => {
    const figures = figuresOf(ma41.inputs);
    expect(Object.keys(figures)).toEqual([
      ...["status", "prior", "current", "steps", "effects", "claims"],
    ]);
    for (const year of [figures.prior, figures.current])
      expect(Object.keys(year)).toEqual([
        ...["equity", "netProfit", "operatingMargin", "turnover", "returnOnNetOperatingAssets"],
        ...["interestRate", "spread", "leverage", "leverageContribution", "returnOnEquity"],
      ]);
    expect(Object.keys(figures.steps)).toEqual(["afterOperating", "afterInterestRate"]);
    expect(Object.keys(figures.effects)).toEqual([
      ...["operating", "interestRate", "leverage", "total"],
    ]);
    expect(Object.keys(figures.claims)).toEqual(["spread", "mainDriver"]);
  });

  it("the sample's exact ROE 39/200 → 49/250, its effects -3/200, -1/200 and 21/1000", () => {
    const [prior, current] = yearsOf(ma41.inputs).map(ratiosOf);
    if (!prior || !current) throw new Error("two years");
    const { F, effects, total } = substitutionOf(prior, current);
    expect([F[0], F[3]]).toEqual([
      [39n, 200n],
      [49n, 250n],
    ]);
    expect(effects).toEqual([
      [-3n, 200n],
      [-1n, 200n],
      [21n, 1_000n],
    ]);
    expect(total).toEqual([1n, 1_000n]);
  });

  it("the sample's net profit ÷ equity is exactly its ROE, 312,000 ÷ 1,600,000 and 294,000 ÷ 1,500,000", () => {
    const { prior, current } = figuresOf(ma41.inputs);
    expect([prior.netProfit, prior.equity, prior.returnOnEquity]).toEqual([
      "312000.00",
      "1600000.00",
      "19.50",
    ]);
    expect([current.netProfit, current.equity, current.returnOnEquity]).toEqual([
      "294000.00",
      "1500000.00",
      "19.60",
    ]);
  });
});

describe("MA-41 widths (D1337 宽度)", () => {
  const amounts = (input: typeof ma41.inputs) => {
    const { prior, current } = figuresOf(input);
    return [prior, current].flatMap(({ equity, netProfit }) => [equity, netProfit]);
  };
  const ratios = (input: typeof ma41.inputs) => {
    const { prior, current } = figuresOf(input);
    return [prior, current].flatMap(({ equity: _, netProfit: __, ...rest }) => Object.values(rest));
  };
  const effects = (input: typeof ma41.inputs) => {
    const { prior, current, steps, effects } = figuresOf(input);
    return [prior.returnOnEquity, current.returnOnEquity, ...Object.values(steps)].concat(
      Object.values(effects),
    );
  };
  const widest = (values: readonly string[]) =>
    Math.max(...values.map((value) => grouped(value).length));

  it("w: the ratio table 12 characters, the substitution table 13", () => {
    const { inputs } = contrasts.widest;
    const { prior, current, effects: e } = figuresOf(inputs);
    expect(grouped(prior.returnOnEquity)).toBe("1,010,000.00");
    expect(grouped(current.returnOnEquity)).toBe("-10,000.00");
    expect(grouped(current.netProfit)).toBe("-990,099,009.00");
    expect([grouped(e.total), grouped(e.operating)]).toEqual(["-1,020,000.00", "-1,010,000.00"]);
    expect([widest(ratios(inputs)), widest(effects(inputs))]).toEqual([12, 13]);
    expect(widest(amounts(inputs))).toBe(15);
  });

  it("the sample's and the eleven witnesses' table values are at most 12 characters", () => {
    const values = witnesses.flatMap(({ inputs }) => [
      ...amounts(inputs),
      ...ratios(inputs),
      ...effects(inputs),
    ]);
    expect(widest(values)).toBe(12);
  });
});

describe("MA-41 whole-set rules (x1, x1′, x2, x2″, x3, x3″, x1+x2)", () => {
  const names = ["x1", "x1′", "x2", "x2″", "x3", "x3″", "x1+x2"];
  const breaks = ma41RuleBreaks.map((example, at) => [names[at], example] as const);

  it.each(breaks)("%s: the first broken rule, no figures", (_, { inputs, issues }) => {
    expect(calculateManagerialStatementAnalysis(inputs)).toEqual({
      status: "invalid",
      issues: issues.map((code) => ({ path: [], code })),
    });
  });

  it("the three rules in order, each witnessed", () => {
    expect(managerialStatementAnalysisRuleCodes).toEqual([
      "equity_not_positive",
      "rate_over_hundred",
      "times_over_hundred",
    ]);
    expect(new Set(ma41RuleBreaks.flatMap(({ issues }) => issues))).toEqual(
      new Set(managerialStatementAnalysisRuleCodes),
    );
  });

  it("each rule's edge: i = 100% and leverage just below 100 are allowed, a cent more is not", () => {
    expect(codesOf(contrasts.interestAtHundred.inputs)).toEqual([]);
    expect(codesOf(withMa41({ currentInterest: "1200000.01" }))).toEqual(["rate_over_hundred"]);
    expect(codesOf(withMa41({ currentOperatingProfit: "7560000" }))).toEqual([]);
    expect(codesOf(contrasts.leverageBelowHundred.inputs)).toEqual([]);
    expect(codesOf(withMa41({ currentNetDebt: "2673267.33" }))).toEqual(["times_over_hundred"]);
    expect(codesOf(withMa41({ currentRevenue: "270000000" }))).toEqual([]);
    expect(codesOf(withMa41({ currentRevenue: "270000000.01" }))).toEqual(["times_over_hundred"]);
  });

  it("x1′: equity 0.01 passes rule 1, its leverage above 100 blocks", () => {
    expect(codesOf(withMa41({ priorNetDebt: "2399999.99" }))).toEqual(["times_over_hundred"]);
    expect(codesOf(withMa41({ priorNetDebt: "2400000.01" }))).toEqual(["equity_not_positive"]);
  });
});

describe("MA-41 claims (D1337 ⑤)", () => {
  it("eleven fixed witnesses cover every reachable pair: the sample and a–k", () => {
    expect(
      witnesses.map(({ inputs }) => {
        const { spread, mainDriver } = figuresOf(inputs).claims;
        return `${spread}/${mainDriver}`;
      }),
    ).toEqual([
      ...["positive/leverage", "positive/operating", "positive/interestRate", "positive/tie"],
      ...["negative/operating", "negative/interestRate", "negative/leverage", "negative/tie"],
      ...["zero/operating", "zero/interestRate", "zero/tie"],
    ]);
  });

  it("h and z′ both show a spread of 0.00, yet only h is zero", () => {
    const [h, zPrime] = [contrasts.zeroSpread, contrasts.spreadJustPositive].map(({ inputs }) =>
      figuresOf(inputs),
    );
    expect([h?.current.spread, zPrime?.current.spread]).toEqual(["0.00", "0.00"]);
    expect([h?.claims.spread, zPrime?.claims.spread]).toEqual(["zero", "positive"]);
    const [, current] = yearsOf(contrasts.spreadJustPositive.inputs).map(ratiosOf);
    expect(compare(current?.s as Fraction, ZERO) > 0n).toBe(true);
  });

  it("u: three zero effects are a tie; o: two zero effects, operating leads", () => {
    expect(figuresOf(contrasts.unchanged.inputs).claims).toEqual({
      spread: "positive",
      mainDriver: "tie",
    });
    const o = figuresOf(contrasts.zeroAtFloor.inputs);
    expect([o.current.netProfit, o.effects.leverage, o.claims.mainDriver]).toEqual([
      "0.00",
      "0.00",
      "operating",
    ]);
  });

  it("r: the shown effects sum to 0.10, the total shows 0.11, and 14.00 + 5.60 ≠ 19.61", () => {
    const { current, effects } = figuresOf(contrasts.roundingGap.inputs);
    const cents = [effects.operating, effects.interestRate, effects.leverage].map((v) =>
      Math.round(Number(v) * 100),
    );
    expect(cents.reduce((sum, value) => sum + value, 0)).toBe(10);
    expect(effects.total).toBe("0.11");
    expect([current.returnOnNetOperatingAssets, current.leverageContribution]).toEqual([
      "14.00",
      "5.60",
    ]);
    expect(current.returnOnEquity).toBe("19.61");
  });
});
