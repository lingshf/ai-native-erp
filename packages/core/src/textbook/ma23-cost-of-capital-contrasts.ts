// MA-23 (FAMA-56, D1195): the task book's contrasts a–m and o–r (case n is the field errors in
// ma23-cost-of-capital.ts), every key by hand (D841), plus the explicit witnesses of the nine
// claim combinations the sample and a–d do not cover alone: a+b, a+c, d+b and d+c.
import type { CostOfCapitalContrast } from "./cost-of-capital-types.ts";
import { withMa23, withMa23Expected as expect } from "./ma23-cost-of-capital.ts";

const MAX_AMOUNT = "99999999999.99";
/** Case b's growth makes the two equity estimates equal; c's puts CAPM above. */
const EQUAL_GROWTH = { growth: "4.20" };
const LOW_GROWTH = { growth: "3.00" };
const HIGH_DEBT_RATE = { debtRate: "14.00" };
const NO_DEBT = { debtValue: "0.00" };
/** D = 0: both WACCs are the equity estimates and there is no tax shield. */
const noDebtFigures = { debtWeight: "0.00", equityWeight: "100.00", taxShield: "0.00" };
/** rd 14.00: after tax 10.50, at least the lower equity estimate. */
const highDebtFigures = { afterTaxDebt: "10.50", waccCapm: "10.32", taxShield: "1.40" };

export const ma23Contrasts = {
  // a. No debt: WACC = the cost of equity.
  noDebt: {
    inputs: withMa23(NO_DEBT),
    expected: expect({ ...noDebtFigures, waccCapm: "10.20", waccDdm: "11.00" }, { debt: "absent" }),
  },
  // b. g 4.20: Rs_DDM 10.20 = Rs_CAPM.
  equalEstimates: {
    inputs: withMa23(EQUAL_GROWTH),
    expected: expect({ equityDdm: "10.20", waccDdm: "7.92" }, { equityGap: "equal" }),
  },
  // c. g 3.00: Rs_DDM 9.00, below CAPM.
  capmHigher: {
    inputs: withMa23(LOW_GROWTH),
    expected: expect({ equityDdm: "9.00", waccDdm: "7.20" }, { equityGap: "capmHigher" }),
  },
  // d. rd 14.00: rd_after 10.50 is not below Rs_CAPM 10.20.
  debtNotCheaper: {
    inputs: withMa23(HIGH_DEBT_RATE),
    expected: expect({ ...highDebtFigures, waccDdm: "10.80" }, { debt: "notCheaper" }),
  },
  // e. T 0.00: no tax shield.
  noTax: {
    inputs: withMa23({ taxRate: "0.00" }),
    expected: expect({
      afterTaxDebt: "6.00",
      waccCapm: "8.52",
      waccDdm: "9.00",
      taxShield: "0.00",
    }),
  },
  // f. D : E = 1 : 2: the weights 33.33 / 66.67, WACC_DDM exactly 8.8333… → 8.83.
  thirds: {
    inputs: withMa23({ debtValue: "1000000.00", equityValue: "2000000.00" }),
    expected: expect({
      debtWeight: "33.33",
      equityWeight: "66.67",
      waccCapm: "8.30",
      waccDdm: "8.83",
      taxShield: "0.50",
    }),
  },
  // g. Rm 9.02, β 1.25: Rs_CAPM 10.525 → 10.53, and WACC_CAPM uses the rounded 10.53.
  capmRounded: {
    inputs: withMa23({ marketReturn: "9.02", beta: "1.25" }),
    expected: expect({ equityCapm: "10.53", waccCapm: "8.12" }),
  },
  // h. D1 1.00, P0 3.00: Rs_DDM 38.333… → 38.33, WACC_DDM 24.798 → 24.80.
  ddmRounded: {
    inputs: withMa23({ dividend: "1.00", price: "3.00" }),
    expected: expect({ equityDdm: "38.33", waccDdm: "24.80" }),
  },
  // i. Rm = Rf: no risk premium; debt after tax is above the CAPM estimate.
  noPremium: {
    inputs: withMa23({ marketReturn: "3.00" }),
    expected: expect({ equityCapm: "3.00", waccCapm: "3.60" }, { debt: "notCheaper" }),
  },
  // j. Every input at its widest, no debt: Rs_DDM 99,999,920.00, the widest figure.
  widest: {
    inputs: {
      riskFree: "20.00",
      beta: "5.00",
      marketReturn: "40.00",
      dividend: "9999.99",
      price: "0.01",
      growth: "20.00",
      debtRate: "30.00",
      taxRate: "50.00",
      debtValue: "0.00",
      equityValue: MAX_AMOUNT,
    },
    expected: expect(
      {
        ...noDebtFigures,
        equityCapm: "120.00",
        equityDdm: "99999920.00",
        afterTaxDebt: "15.00",
        waccCapm: "120.00",
        waccDdm: "99999920.00",
      },
      { debt: "absent" },
    ),
  },
  // j2. The widest with nearly all debt: both WACCs 15.00 (exactly 14.9999… and 15.00001…).
  widestDebt: {
    inputs: withMa23({
      dividend: "9999.99",
      price: "0.01",
      growth: "20.00",
      debtRate: "30.00",
      taxRate: "50.00",
      debtValue: MAX_AMOUNT,
      equityValue: "0.01",
    }),
    expected: expect(
      {
        equityDdm: "99999920.00",
        afterTaxDebt: "15.00",
        debtWeight: "100.00",
        equityWeight: "0.00",
        waccCapm: "15.00",
        waccDdm: "15.00",
        taxShield: "15.00",
      },
      { debt: "notCheaper" },
    ),
  },
  // k. E 0.01: the shown weights are 100.00 / 0.00 though E > 0.
  allDebt: {
    inputs: withMa23({ debtValue: MAX_AMOUNT, equityValue: "0.01" }),
    expected: expect({
      debtWeight: "100.00",
      equityWeight: "0.00",
      waccCapm: "4.50",
      waccDdm: "4.50",
      taxShield: "1.50",
    }),
  },
  // m. WACC_CAPM exactly 7.345 → 7.35, half away from zero (banker's rounding gives 7.34).
  halfAway: {
    inputs: withMa23({ marketReturn: "8.99", debtValue: "5000000.00", equityValue: "5000000.00" }),
    expected: expect({
      equityCapm: "10.19",
      debtWeight: "50.00",
      equityWeight: "50.00",
      waccCapm: "7.35",
      waccDdm: "7.75",
      taxShield: "0.75",
    }),
  },
  // o. rd 5.94: the tax shield 0.592 → 0.59, not 8.50 − 7.90 = 0.60.
  shieldNotDifference: {
    inputs: withMa23({ debtRate: "5.94" }),
    expected: expect({
      afterTaxDebt: "4.46",
      waccCapm: "7.90",
      waccDdm: "8.38",
      taxShield: "0.59",
    }),
  },
  // p. D1 0.01, P0 99,999.99: Rs_DDM 5.00001… shows as g, 5.00.
  ddmShowsGrowth: {
    inputs: withMa23({ dividend: "0.01", price: "99999.99" }),
    expected: expect({ equityDdm: "5.00", waccDdm: "4.80" }, { equityGap: "capmHigher" }),
  },
  // q. Debt weight 1%: WACC_CAPM 10.4697 → 10.47 from the rounded 10.53 (10.525 would give 10.46).
  roundedFirst: {
    inputs: withMa23({
      marketReturn: "9.02",
      beta: "1.25",
      debtValue: "100000.00",
      equityValue: "9900000.00",
    }),
    expected: expect({
      equityCapm: "10.53",
      debtWeight: "1.00",
      equityWeight: "99.00",
      waccCapm: "10.47",
      waccDdm: "10.94",
      taxShield: "0.02",
    }),
  },
  // r. Exact weight 1/14: the tax shield 0.005 → 0.01 (the shown 7.14% would give 0.00).
  exactWeight: {
    inputs: withMa23({
      debtRate: "0.28",
      taxRate: "25.00",
      debtValue: "1000000.00",
      equityValue: "13000000.00",
    }),
    expected: expect({
      afterTaxDebt: "0.21",
      debtWeight: "7.14",
      equityWeight: "92.86",
      waccCapm: "9.49",
      waccDdm: "10.23",
      taxShield: "0.01",
    }),
  },
  // a+b, a+c, d+b, d+c: the remaining claim combinations.
  noDebtEqual: {
    inputs: withMa23({ ...NO_DEBT, ...EQUAL_GROWTH }),
    expected: expect(
      { ...noDebtFigures, equityDdm: "10.20", waccCapm: "10.20", waccDdm: "10.20" },
      { debt: "absent", equityGap: "equal" },
    ),
  },
  noDebtCapmHigher: {
    inputs: withMa23({ ...NO_DEBT, ...LOW_GROWTH }),
    expected: expect(
      { ...noDebtFigures, equityDdm: "9.00", waccCapm: "10.20", waccDdm: "9.00" },
      { debt: "absent", equityGap: "capmHigher" },
    ),
  },
  notCheaperEqual: {
    inputs: withMa23({ ...HIGH_DEBT_RATE, ...EQUAL_GROWTH }),
    expected: expect(
      { ...highDebtFigures, equityDdm: "10.20", waccDdm: "10.32" },
      { debt: "notCheaper", equityGap: "equal" },
    ),
  },
  notCheaperCapmHigher: {
    inputs: withMa23({ ...HIGH_DEBT_RATE, ...LOW_GROWTH }),
    expected: expect(
      { ...highDebtFigures, equityDdm: "9.00", waccDdm: "9.60" },
      { debt: "notCheaper", equityGap: "capmHigher" },
    ),
  },
} as const satisfies Record<string, CostOfCapitalContrast>;
