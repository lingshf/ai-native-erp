// FAMA-82 (D1321) AC 1 and 3: FA-40's hand-calculated sample and contrasts a–c, d′, e′, f, g, w1
// and w2 in every key and its order (each title names the mistake its case catches); the table's
// relations on every case (N ≤ F, 0 < FV ≤ P_M, FV = F_M, without a principal market N_M > N_O);
// the whole-set rules d and e, `net_not_positive` before `markets_tied` and only the first
// reported; a fixed witness for each of the four claim values and the two equality boundaries
// (d′ equal nets → principal, f equal prices less transport → mostAdvantageous); the widest
// figures; and the Claim 渲染清单 row by row in Chinese and English, amounts grouped.
import {
  calculateFairValueMeasurement as calculate,
  type FairValueMeasurementFigures,
  type FairValueMeasurementInput,
  fairValueMeasurementClaimFigures,
  fairValueMeasurementClaimText,
} from "@erp/core/application";
import { fairValueMeasurementClaims } from "@erp/core/contracts/fair-value-measurement-claims";
import {
  fa40Contrasts as contrasts,
  fa40FairValueMeasurement as fa40,
  type FairValueMeasurementContrast,
  fa40RuleBreaks,
  withFa40,
} from "@erp/core/textbook";
import { describe, expect, it } from "vitest";

type Name = "sample" | keyof typeof contrasts;
const guards: Record<Name, string> = {
  sample: "sample: B nets more so is most advantageous, yet its fair value is below A's",
  principalA: "a: a principal market applies even though the other market nets more",
  principalB: "b: the principal market that also nets more",
  cheaperA: "c: the higher net picks A, transaction costs left out of fair value",
  tiedPrincipalA: "d′: equal nets with a principal market are no rule break and count as principal",
  oneCent: "e′: a net of one cent is legal",
  equalPrices: "f: equal prices less transport count as mostAdvantageous",
  principalBLower: "g: B is principal although A nets more",
  w1: "w1: the widest fair value without a principal market",
  w2: "w2: the widest fair value with a principal market",
};
const cases = [["sample", fa40], ...Object.entries(contrasts)].map(
  ([name, example]) => [guards[name as Name], example] as const,
) as [string, FairValueMeasurementContrast][];

const cents = (text: string) => BigInt(text.replace(".", ""));
/** "999999999.99" → "999,999,999.99", as the page groups digits. */
const grouped = (value: string) => value.replace(/\B(?=(\d{3})+(?!\d))/gu, ",");
const other = (market: "A" | "B") => (market === "A" ? "B" : "A");

function figuresOf(input: FairValueMeasurementInput): FairValueMeasurementFigures {
  const result = calculate(input);
  if (result.status !== "calculated") throw new Error(`no figures for ${JSON.stringify(input)}`);
  return result;
}

/** The claim sentence for a valid input, amounts grouped as the page shows them. */
function claimText(language: "zh" | "en", input: FairValueMeasurementInput) {
  const result = figuresOf(input);
  const figures = fairValueMeasurementClaimFigures(result, input, grouped);
  return fairValueMeasurementClaimText(language, result.claims, figures);
}

describe("FA-40 fair value measurement", () => {
  it.each(cases)("%s: every hand-calculated figure, keys in order", (_, example) => {
    expect(JSON.stringify(calculate(example.inputs))).toBe(JSON.stringify(example.expected));
  });

  it("the result's keys in order", () => {
    expect(Object.keys(figuresOf(fa40.inputs))).toEqual([
      "status",
      "netA",
      "netB",
      "priceLessTransportA",
      "priceLessTransportB",
      "fairValue",
      "market",
      "claims",
    ]);
  });

  it.each(cases)("%s: N ≤ F, 0 < FV = F_M ≤ P_M, no principal → N_M > N_O", (_, { inputs }) => {
    const got = figuresOf(inputs);
    const used = got.market;
    expect(cents(got.netA) <= cents(got.priceLessTransportA)).toBe(true);
    expect(cents(got.netB) <= cents(got.priceLessTransportB)).toBe(true);
    expect(got.fairValue).toBe(got[`priceLessTransport${used}`]);
    expect(cents(got.fairValue) > 0n).toBe(true);
    expect(cents(got.fairValue) <= cents(inputs[`price${used}`])).toBe(true);
    if (inputs.principalMarket === "none")
      expect(cents(got[`net${used}`]) > cents(got[`net${other(used)}`])).toBe(true);
    else expect(used).toBe(inputs.principalMarket);
  });

  it("w1 and w2: the widest fair values are 14 characters grouped", () => {
    const widest = [contrasts.w1, contrasts.w2].map(({ inputs }) =>
      grouped(figuresOf(inputs).fairValue),
    );
    expect(widest).toEqual(["999,999,999.99", "999,999,999.98"]);
    expect(widest.map((text) => text.length)).toEqual([14, 14]);
  });
});

describe("FA-40 whole-set rules (cases d and e)", () => {
  it.each(fa40RuleBreaks.map((example) => [JSON.stringify(example.inputs), example] as const))(
    "%s: the first rule broken, no figures",
    (_, { inputs, issues }) => {
      expect(calculate(inputs)).toEqual({
        status: "invalid",
        issues: issues.map((code) => ({ path: [], code })),
      });
    },
  );

  it("d: equal nets without a principal market are markets_tied; d′ with one calculates", () => {
    expect(calculate(withFa40({ transactionCostA: "2" })).status).toBe("invalid");
    expect(calculate(contrasts.tiedPrincipalA.inputs).status).toBe("calculated");
    expect(calculate(withFa40({ transactionCostA: "2", principalMarket: "B" })).status).toBe(
      "calculated",
    );
  });

  it("e and e′: a net of 0.00 breaks the rule, 0.01 does not", () => {
    expect(calculate(withFa40({ transportCostA: "23" }))).toEqual({
      status: "invalid",
      issues: [{ path: [], code: "net_not_positive" }],
    });
    expect(figuresOf(contrasts.oneCent.inputs).netA).toBe("0.01");
  });

  it("both markets are checked, with or without a principal market", () => {
    const rule = (change: Parameters<typeof withFa40>[0]) => {
      const result = calculate(withFa40(change));
      return result.status === "invalid" ? result.issues.map(({ code }) => code) : [];
    };
    expect(rule({ transportCostB: "24" })).toEqual(["net_not_positive"]);
    expect(rule({ principalMarket: "A", transportCostB: "24" })).toEqual(["net_not_positive"]);
    expect(rule({ principalMarket: "B", transactionCostA: "30" })).toEqual(["net_not_positive"]);
  });
});

describe("FA-40 claim (D1321 ⑤)", () => {
  it("fixed witnesses cover all four values: b, a, c and the sample", () => {
    const witnesses = [contrasts.principalB, contrasts.principalA, contrasts.cheaperA, fa40];
    expect(witnesses.map(({ inputs }) => figuresOf(inputs).claims.basis)).toEqual([
      "principal",
      "principalOverAdvantageous",
      "mostAdvantageous",
      "mostAdvantageousNotHighest",
    ]);
  });

  it("the boundaries: equal nets go to principal, equal prices less transport to mostAdvantageous", () => {
    type Amounts = readonly [net: bigint, priceLessTransport: bigint];
    const market = ([net, priceLessTransport]: Amounts) => ({ net, priceLessTransport });
    const basis = (pm: "none" | "A", used: Amounts, against: Amounts) =>
      fairValueMeasurementClaims(pm, market(used), market(against)).basis;
    expect(basis("A", [2200n, 2400n], [2200n, 2300n])).toBe("principal");
    expect(basis("A", [2199n, 2400n], [2200n, 2300n])).toBe("principalOverAdvantageous");
    expect(basis("none", [2200n, 2300n], [2100n, 2300n])).toBe("mostAdvantageous");
    expect(basis("none", [2200n, 2299n], [2100n, 2300n])).toBe("mostAdvantageousNotHighest");
    expect(figuresOf(contrasts.tiedPrincipalA.inputs).claims.basis).toBe("principal");
    expect(figuresOf(contrasts.equalPrices.inputs).claims.basis).toBe("mostAdvantageous");
  });
});

describe("FA-40 Claim 渲染清单 (D1253 ②)", () => {
  const both = (input: FairValueMeasurementInput) => [
    claimText("zh", input),
    claimText("en", input),
  ];

  it("mostAdvantageousNotHighest (sample)", () => {
    expect(both(fa40.inputs)).toEqual([
      "没有主要市场，市场 B 扣除交易费用和运输费用后的净额 22.00 高于市场 A 的 21.00，是最有利市场；公允价值为其价格 25.00 减运输费用 2.00，即 23.00，低于市场 A 的 24.00：交易费用只用来选市场，不计入公允价值。",
      "With no principal market, market B is the most advantageous: its 22.00 net after transaction and transport costs beats market A's 21.00. Fair value is its 25.00 price less 2.00 transport, 23.00, below market A's 24.00: transaction costs only pick the market and are not part of fair value.",
    ]);
  });

  it("principalOverAdvantageous (a) and principal (b)", () => {
    expect(both(contrasts.principalA.inputs)).toEqual([
      "市场 A 是主要市场，按其价格 26.00 减运输费用 2.00 计量，公允价值 24.00；市场 B 的净额 22.00 虽高于本市场的 21.00，有主要市场时仍用主要市场。",
      "Market A is the principal market, so fair value is its 26.00 price less 2.00 transport, 24.00; market B's 22.00 net beats its 21.00, but the principal market still applies.",
    ]);
    expect(both(contrasts.principalB.inputs)).toEqual([
      "市场 B 是主要市场，按其价格 25.00 减运输费用 2.00 计量，公允价值 23.00；本市场的净额 22.00 也不低于市场 A 的 21.00。",
      "Market B is the principal market, so fair value is its 25.00 price less 2.00 transport, 23.00; its 22.00 net is also not below market A's 21.00.",
    ]);
  });

  it("mostAdvantageous (c)", () => {
    expect(both(contrasts.cheaperA.inputs)).toEqual([
      "没有主要市场，市场 A 扣除交易费用和运输费用后的净额 23.00 高于市场 B 的 22.00，是最有利市场；公允价值为其价格 26.00 减运输费用 2.00，即 24.00，不低于市场 B 的 23.00。",
      "With no principal market, market A is the most advantageous: its 23.00 net after transaction and transport costs beats market B's 22.00. Fair value is its 26.00 price less 2.00 transport, 24.00, not below market B's 23.00.",
    ]);
  });

  it("w1 groups every amount; the inputs are quoted normalised", () => {
    expect(claimText("en", contrasts.w1.inputs)).toBe(
      "With no principal market, market A is the most advantageous: its 999,999,999.99 net after transaction and transport costs beats market B's 999,999,999.98. Fair value is its 999,999,999.99 price less 0.00 transport, 999,999,999.99, not below market B's 999,999,999.99.",
    );
    const typed = withFa40({ priceB: "025", transportCostB: " 2 " });
    expect(claimText("zh", typed)).toBe(claimText("zh", fa40.inputs));
  });
});
