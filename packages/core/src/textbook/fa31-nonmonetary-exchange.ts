// FA-31 (FAMA-62, D1240): non-monetary asset exchange (CAS 7, 2019). 甲公司 gives 乙公司 a
// production machine (cost 1,000,000, accumulated depreciation 400,000, so carried at 600,000.00;
// fair value 750,000.00) for a patent, pays a boot of 50,000.00 and 10,000.00 of related taxes.
// The exchange has commercial substance and a reliable fair value; VAT excluded. The boot ratio is
// 50,000 ÷ 800,000 = 6.25%; the patent costs 750,000 + 50,000 + 10,000 = 810,000.00 and the
// disposal gain is 750,000 − 600,000 = 150,000.00. The PO's own data in the style of textbook
// examples (CPA 会计's non-monetary exchange chapter); every expected value is a hand-calculated
// constant checked by an exact-fraction script, never computed by the system under test (D841).
import type {
  NonmonetaryExchangeExpectation,
  NonmonetaryExchangeFieldErrorCase,
  NonmonetaryExchangeSampleClaims,
  NonmonetaryExchangeSampleInputs,
  NonmonetaryExchangeScenario,
} from "./nonmonetary-exchange-types.ts";

export const fa31Inputs = {
  fairValueBasis: "yes",
  carryingAmount: "600000.00",
  fairValue: "750000.00",
  bootDirection: "paid",
  boot: "50000.00",
  fees: "10000.00",
} as const satisfies NonmonetaryExchangeSampleInputs;

/** A change to the sample; a boot direction of `none` drops the boot. */
export interface Fa31Change {
  readonly fairValueBasis?: "yes" | "no";
  readonly carryingAmount?: string;
  readonly fairValue?: string;
  readonly bootDirection?: "none" | "paid" | "received";
  readonly boot?: string;
  readonly fees?: string;
}

/** The sample with some fields changed, in Tab order; the contrasts change only what they say. */
export function withFa31(change: Fa31Change): NonmonetaryExchangeSampleInputs {
  const { boot, bootDirection, ...rest } = { ...fa31Inputs, ...change };
  const { fairValueBasis, carryingAmount, fairValue, fees } = rest;
  const common = { fairValueBasis, carryingAmount, fairValue };
  if (bootDirection === "none") return { ...common, bootDirection, fees };
  return { ...common, bootDirection, boot, fees };
}

/** The chosen basis as [cost, gain], the other as [cost, gain] or null when it does not apply. */
export type Fa31Row = readonly [string, string];

/** A result from the ratio, its rows and the claims. */
export function fa31Expectation(
  bootRatio: string,
  [cost, gain]: Fa31Row,
  alternative: Fa31Row | null,
  claims: NonmonetaryExchangeSampleClaims,
): NonmonetaryExchangeExpectation {
  return {
    status: "calculated",
    basis: claims.basis,
    bootRatio,
    cost,
    gain,
    alternative: alternative ? { cost: alternative[0], gain: alternative[1] } : null,
    claims,
  };
}

export const fa31NonmonetaryExchange: NonmonetaryExchangeScenario = {
  id: "FA-31",
  title: "非货币性资产交换 / Non-monetary asset exchange",
  source: "自编，仿教材例题风格",
  references: [{ book: "cpa-kuaiji", chapters: ["非货币性资产交换"] }],
  inputs: fa31Inputs,
  expected: fa31Expectation("6.25%", ["810000.00", "150000.00"], ["660000.00", "0.00"], {
    basis: "fairValue",
    gainLoss: "gain",
  }),
  total: "810000.00",
  entries: [
    ["assetReceived", "debit", "810000.00"],
    ["assetGivenUp", "credit", "600000.00"],
    ["bankBootPaid", "credit", "50000.00"],
    ["bankFees", "credit", "10000.00"],
    ["disposalGainLoss", "credit", "150000.00"],
  ],
};

/** Cases n1–n3: the inputs and every issue they raise, in Tab order. */
export const fa31FieldErrors: readonly NonmonetaryExchangeFieldErrorCase[] = [
  {
    inputs: withFa31({ carryingAmount: "", fairValue: "750000.001", fees: "100000000.00" }),
    issues: ["carryingAmount required", "fairValue invalid", "fees out_of_range"],
  },
  {
    inputs: withFa31({ carryingAmount: "1000000000.00", fairValue: "0", boot: "" }),
    issues: ["carryingAmount out_of_range", "fairValue out_of_range", "boot required"],
  },
  {
    inputs: withFa31({
      fairValue: "000000000000750000.00",
      bootDirection: "received",
      boot: "0",
      fees: "abc",
    }),
    issues: ["fairValue invalid", "boot out_of_range", "fees invalid"],
  },
];
