// FAMA-84 (D1326) AC 1 and 3: FA-41's hand-calculated sample and contrasts a–c, d′, e′, e2′, f,
// h, w1 and w2 in every key and its order (each title names the mistake its case catches); the
// table's relations on every case (NI = IC − II, PL = SC + NI, OCI = RA − AGL, NL1 = NL0 + PL −
// OCI − C, NL0, NL1, NI, EO and EA never below zero); the whole-set rules d, e, e2 and g,
// `benefits_exceed_balance` before `plan_surplus` and only the first reported; a fixed witness for
// each of the three claim values; the widest figures; and the Claim 渲染清单 row by row in Chinese
// and English, amounts grouped.
import {
  calculateDefinedBenefitPlan as calculate,
  type DefinedBenefitPlanFigures,
  type DefinedBenefitPlanInput,
  definedBenefitPlanClaimFigures,
  definedBenefitPlanClaimText,
} from "@erp/core/application";
import { definedBenefitPlanClaims } from "@erp/core/contracts/defined-benefit-plan-claims";
import {
  type DefinedBenefitPlanContrast,
  fa41Contrasts as contrasts,
  fa41DefinedBenefitPlan as fa41,
  fa41RuleBreaks,
  withFa41,
} from "@erp/core/textbook";
import { describe, expect, it } from "vitest";

type Name = "sample" | keyof typeof contrasts;
const guards: Record<Name, string> = {
  sample: "sample: an actuarial loss and a return below interest income, a loss in OCI",
  gain: "a: a return above interest income outweighs the actuarial loss, a gain",
  none: "b: the two parts cancel exactly, no remeasurement",
  actuarialGain: "c: the obligation closes below expected, an actuarial gain",
  fullyFunded: "d′: assets equal to the obligation leave no net asset and break no rule",
  assetsUsedUp: "e′: benefits exactly use up the assets, and OCI does not depend on them",
  obligationUsedUp: "e2′: benefits exactly use up the obligation, equal openings net no interest",
  zeroRate: "f: a zero discount rate means no interest at all",
  halfUp: "h: interest cost 50.005 rounds half up to 50.01",
  w1: "w1: the widest actuarial gain",
  w2: "w2: the widest return below interest income",
};
const cases = [["sample", fa41], ...Object.entries(contrasts)].map(
  ([name, example]) => [guards[name as Name], example] as const,
) as [string, DefinedBenefitPlanContrast][];

/** "-10.00", "500" → whole cents; the contrasts type some inputs without places. */
function cents(text: string) {
  const [whole = "", fraction = ""] = text.split(".");
  return BigInt(whole + fraction.padEnd(2, "0"));
}
/** "-2999999999.96" → "-2,999,999,999.96", as the page groups digits. */
const grouped = (value: string) => value.replace(/\B(?=(\d{3})+(?!\d))/gu, ",");

function figuresOf(input: DefinedBenefitPlanInput): DefinedBenefitPlanFigures {
  const result = calculate(input);
  if (result.status !== "calculated") throw new Error(`no figures for ${JSON.stringify(input)}`);
  return result;
}

/** The claim sentence for a valid input, amounts grouped as the page shows them. */
function claimText(language: "zh" | "en", input: DefinedBenefitPlanInput) {
  const result = figuresOf(input);
  const figures = definedBenefitPlanClaimFigures(result, grouped);
  return definedBenefitPlanClaimText(language, result.claims, figures);
}

describe("FA-41 defined benefit plan", () => {
  it.each(cases)("%s: every hand-calculated figure, keys in order", (_, example) => {
    expect(JSON.stringify(calculate(example.inputs))).toBe(JSON.stringify(example.expected));
  });

  it("the result's keys in order", () => {
    expect(Object.keys(figuresOf(fa41.inputs))).toEqual([
      "status",
      "interestCost",
      "interestIncome",
      "netInterest",
      "profitOrLoss",
      "expectedObligation",
      "actuarialLoss",
      "expectedAssets",
      "returnExcludingInterest",
      "otherComprehensiveIncome",
      "openingNetLiability",
      "closingNetLiability",
      "claims",
    ]);
  });

  it.each(cases)("%s: the table's relations hold", (_, { inputs }) => {
    const got = figuresOf(inputs);
    const [ic, ii, ni, pl] = [
      got.interestCost,
      got.interestIncome,
      got.netInterest,
      got.profitOrLoss,
    ];
    expect(cents(ni)).toBe(cents(ic) - cents(ii));
    expect(cents(pl)).toBe(cents(inputs.currentServiceCost) + cents(ni));
    const oci = cents(got.otherComprehensiveIncome);
    expect(oci).toBe(cents(got.returnExcludingInterest) - cents(got.actuarialLoss));
    expect(cents(got.closingNetLiability)).toBe(
      cents(got.openingNetLiability) + cents(pl) - oci - cents(inputs.contributions),
    );
    const neverNegative = [
      got.openingNetLiability,
      got.closingNetLiability,
      ni,
      got.expectedObligation,
      got.expectedAssets,
    ];
    expect(neverNegative.filter((text) => cents(text) < 0n)).toEqual([]);
  });

  it("e′: OCI does not depend on the benefits paid", () => {
    const oci = [fa41.inputs, contrasts.assetsUsedUp.inputs].map(
      (inputs) => figuresOf(inputs).otherComprehensiveIncome,
    );
    expect(oci).toEqual(["-50.00", "-50.00"]);
  });

  it("only the interest is rounded, half up to the cent", () => {
    expect(figuresOf(contrasts.halfUp.inputs).interestCost).toBe("50.01");
    expect(figuresOf(withFa41({ openingObligation: "1000.09" })).interestCost).toBe("50.00");
    expect(figuresOf(withFa41({ openingAssets: "800.10" })).interestIncome).toBe("40.01");
    expect(figuresOf(withFa41({ openingAssets: "800.09" })).interestIncome).toBe("40.00");
  });

  it("w1 and w2: the widest figures are 17 characters grouped", () => {
    const widest = [
      figuresOf(contrasts.w1.inputs).actuarialLoss,
      figuresOf(contrasts.w2.inputs).returnExcludingInterest,
    ].map(grouped);
    expect(widest).toEqual(["-2,999,999,999.96", "-2,999,999,999.97"]);
    expect(widest.map((text) => text.length)).toEqual([17, 17]);
  });
});

describe("FA-41 whole-set rules (cases d, e, e2 and g)", () => {
  it.each(fa41RuleBreaks.map((example) => [JSON.stringify(example.inputs), example] as const))(
    "%s: the first rule broken, no figures",
    (_, { inputs, issues }) => {
      expect(calculate(inputs)).toEqual({
        status: "invalid",
        issues: issues.map((code) => ({ path: [], code })),
      });
    },
  );

  const rule = (change: Parameters<typeof withFa41>[0]) => {
    const result = calculate(withFa41(change));
    return result.status === "invalid" ? result.issues.map(({ code }) => code) : [];
  };

  it.each([
    [
      "d′/d: closing assets",
      { closingAssets: "1150" },
      { closingAssets: "1150.01" },
      "plan_surplus",
    ],
    ["g: opening assets", { openingAssets: "1000" }, { openingAssets: "1000.01" }, "plan_surplus"],
    [
      "e′/e: benefits against the assets",
      { benefitsPaid: "940" },
      { benefitsPaid: "940.01" },
      "benefits_exceed_balance",
    ],
    [
      "e2′/e2: benefits against the obligation",
      { openingAssets: "1000", contributions: "500", benefitsPaid: "1170" },
      { openingAssets: "1000", contributions: "500", benefitsPaid: "1170.01" },
      "benefits_exceed_balance",
    ],
  ] as const)("%s: equal is legal, one cent more breaks %s", (_, legal, broken, code) => {
    expect([rule(legal), rule(broken)]).toEqual([[], [code]]);
  });
});

describe("FA-41 claim (D1326 ⑤)", () => {
  it("fixed witnesses cover all three values: the sample, a and b", () => {
    const witnesses = [fa41, contrasts.gain, contrasts.none];
    expect(witnesses.map(({ inputs }) => figuresOf(inputs).claims.remeasurement)).toEqual([
      "loss",
      "gain",
      "none",
    ]);
  });

  it("the boundary: OCI below zero is a loss, above a gain, at zero none", () => {
    expect([-1n, 0n, 1n].map((oci) => definedBenefitPlanClaims(oci).remeasurement)).toEqual([
      "loss",
      "none",
      "gain",
    ]);
  });
});

describe("FA-41 Claim 渲染清单 (D1253 ②)", () => {
  const both = (input: DefinedBenefitPlanInput) => [claimText("zh", input), claimText("en", input)];
  const inOciZh = "，计入其他综合收益，以后不转入损益：";
  const inOci = ", in other comprehensive income and never reclassified: ";

  it.each([
    [
      "loss: actuarial loss, return below interest (sample)",
      fa41.inputs,
      `重新计量为损失 50.00${inOciZh}义务的精算损失 40.00，计划资产回报比利息收入少 10.00。`,
      `Remeasurements are a loss of 50.00${inOci}an actuarial loss of 40.00 on the obligation; plan assets returned 10.00 less than interest income.`,
    ],
    [
      "gain: actuarial loss, return above interest (a)",
      contrasts.gain.inputs,
      `重新计量为利得 10.00${inOciZh}义务的精算损失 40.00，计划资产回报比利息收入多 50.00。`,
      `Remeasurements are a gain of 10.00${inOci}an actuarial loss of 40.00 on the obligation; plan assets returned 50.00 more than interest income.`,
    ],
    [
      "none (b)",
      contrasts.none.inputs,
      "重新计量合计为 0.00，其他综合收益不变：义务的精算损失 40.00，计划资产回报比利息收入多 40.00。",
      "Remeasurements net to 0.00, so other comprehensive income is unchanged: an actuarial loss of 40.00 on the obligation; plan assets returned 40.00 more than interest income.",
    ],
    [
      "gain: actuarial gain (c)",
      contrasts.actuarialGain.inputs,
      `重新计量为利得 50.00${inOciZh}义务的精算利得 60.00，计划资产回报比利息收入少 10.00。`,
      `Remeasurements are a gain of 50.00${inOci}an actuarial gain of 60.00 on the obligation; plan assets returned 10.00 less than interest income.`,
    ],
    [
      "no actuarial gain or loss (closing obligation 1,110)",
      withFa41({ closingObligation: "1110" }),
      `重新计量为损失 10.00${inOciZh}义务没有精算利得或损失，计划资产回报比利息收入少 10.00。`,
      `Remeasurements are a loss of 10.00${inOci}no actuarial gain or loss on the obligation; plan assets returned 10.00 less than interest income.`,
    ],
    [
      "a return of exactly interest income, every amount grouped (w1)",
      contrasts.w1.inputs,
      `重新计量为利得 2,999,999,999.96${inOciZh}义务的精算利得 2,999,999,999.96，计划资产回报等于利息收入。`,
      `Remeasurements are a gain of 2,999,999,999.96${inOci}an actuarial gain of 2,999,999,999.96 on the obligation; plan assets returned exactly interest income.`,
    ],
  ])("%s", (_, input, zh, en) => {
    expect(both(input)).toEqual([zh, en]);
  });

  it("the inputs are read normalised", () => {
    const typed = withFa41({ openingObligation: " 1000 ", closingAssets: "0870.0" });
    expect(claimText("zh", typed)).toBe(claimText("zh", fa41.inputs));
  });
});
