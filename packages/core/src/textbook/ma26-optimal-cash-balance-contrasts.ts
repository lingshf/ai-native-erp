// MA-26 (FAMA-61, D1233): the task book's contrasts o, b1, a1, b, h0, h0′, r−, r+ and w1–w6 (n1–n3
// are the field errors in ma26-optimal-cash-balance.ts), every value by hand (D841). With the
// sample they witness all three positions: below (b, b1, h0′, w1, w2, w5), optimal (o, h0, r−, r+,
// w4) and above (sample, a1, w3, w6).
import {
  ma26Column as column,
  ma26OptimalCashBalance,
  withMa26,
} from "./ma26-optimal-cash-balance.ts";
import type {
  OptimalCashBalanceContrast,
  OptimalCashBalanceExpectation,
  OptimalCashBalanceSampleColumn,
  OptimalCashBalanceSampleInputs,
} from "./optimal-cash-balance-types.ts";

type Position = OptimalCashBalanceExpectation["claims"]["position"];
const MAX = "99999999999.99";
const HUGE = "999999999899900000000.01";

/** A contrast from its inputs, both columns, Δ and the position. */
const contrast = (
  inputs: OptimalCashBalanceSampleInputs,
  [optimal, current]: readonly [OptimalCashBalanceSampleColumn, OptimalCashBalanceSampleColumn],
  delta: string,
  position: Position,
): OptimalCashBalanceContrast => ({
  inputs,
  expected: { status: "calculated", optimal, current, delta, claims: { position } },
});

/** The sample's C* column, shared by every contrast that only moves C0. */
const sampleOptimal = ma26OptimalCashBalance.expected.optimal;
const atSampleCosts = (balance: string) => column(balance, "1800.00", "1800.00", "3600.00", "6.00");
/** h0's column at 129,771.63 and at the one cent less of h0′. */
const h0Costs = (balance: string) => column(balance, "830.54", "830.54", "1661.08", "2.78");
const h0 = { cashRequirement: "360120.01", conversionCost: "299.29", opportunityRate: "1.28" };
const w1Inputs = { cashRequirement: MAX, conversionCost: "99999999.99", opportunityRate: "0.01" };
const w1Optimal = column("447213595477.57", "22360679.77", "22360679.77", "44721359.55", "0.22");
const tiny = { cashRequirement: "0.01", conversionCost: "0.01", opportunityRate: "100" };
const smallest = column("0.01", "0.01", "0.01", "0.02", "1.00");

export const ma26Contrasts = {
  // o. C0 at C*: both columns alike, Δ 0.
  optimal: contrast(
    withMa26({ currentBalance: "60000.00" }),
    [sampleOptimal, sampleOptimal],
    "0.00",
    "optimal",
  ),
  // b1 and a1. A cent either side: the rounded costs match, Δ 0, the position still says which.
  centBelow: contrast(
    withMa26({ currentBalance: "59999.99" }),
    [sampleOptimal, atSampleCosts("59999.99")],
    "0.00",
    "below",
  ),
  centAbove: contrast(
    withMa26({ currentBalance: "60000.01" }),
    [sampleOptimal, atSampleCosts("60000.01")],
    "0.00",
    "above",
  ),
  // b. Half of C*: the transaction cost doubles.
  below: contrast(
    withMa26({ currentBalance: "30000.00" }),
    [sampleOptimal, column("30000.00", "900.00", "3600.00", "4500.00", "12.00")],
    "900.00",
    "below",
  ),
  // h0. Exactly half a cent: (2c + 1)²k = 8tf·10⁴, so C* rounds up to 129,771.63.
  halfCent: contrast(
    { ...h0, currentBalance: "129771.63" },
    [h0Costs("129771.63"), h0Costs("129771.63")],
    "0.00",
    "optimal",
  ),
  // h0′. The value C* would have if the half cent rounded down.
  halfCentBelow: contrast(
    { ...h0, currentBalance: "129771.62" },
    [h0Costs("129771.63"), h0Costs("129771.62")],
    "0.00",
    "below",
  ),
  // r−. Under half a cent by less than 2.1 × 10⁻⁸ cent: rounds down; total 0.01 over its parts.
  justUnderHalf: contrast(
    withMa26({ cashRequirement: "373244.69", currentBalance: "61093.75" }),
    [
      column("61093.75", "1832.81", "1832.81", "3665.63", "6.11"),
      column("61093.75", "1832.81", "1832.81", "3665.63", "6.11"),
    ],
    "0.00",
    "optimal",
  ),
  // r+. Just over half a cent: rounds up.
  justOverHalf: contrast(
    withMa26({ cashRequirement: "375397.43", currentBalance: "61269.69" }),
    [
      column("61269.69", "1838.09", "1838.09", "3676.18", "6.13"),
      column("61269.69", "1838.09", "1838.09", "3676.18", "6.13"),
    ],
    "0.00",
    "optimal",
  ),
  // w1. The widest C*; the optimal total is 0.01 over its parts.
  widestOptimum: contrast(
    { ...w1Inputs, currentBalance: MAX },
    [w1Optimal, column(MAX, "5000000.00", "99999999.99", "104999999.99", "1.00")],
    "60278640.44",
    "below",
  ),
  // w2. The widest Δ, beyond 2⁵³ cents.
  widestDelta: contrast(
    { ...w1Inputs, currentBalance: "0.01" },
    [w1Optimal, column("0.01", "0.00", HUGE, HUGE, "9999999999999.00")],
    "999999999899855278640.46",
    "below",
  ),
  // w3. The smallest C* against the largest balance.
  smallestOptimum: contrast(
    { ...tiny, currentBalance: MAX },
    [smallest, column(MAX, "50000000000.00", "0.00", "50000000000.00", "0.00")],
    "49999999999.98",
    "above",
  ),
  // w4. The smallest inputs.
  smallestInputs: contrast(
    { ...tiny, currentBalance: "0.01" },
    [smallest, smallest],
    "0.00",
    "optimal",
  ),
  // w5. The widest optimal column and current total.
  widestCosts: contrast(
    { ...w1Inputs, opportunityRate: "100", currentBalance: "0.01" },
    [
      column("4472135954.78", "2236067977.39", "2236067977.39", "4472135954.78", "22.36"),
      column("0.01", "0.01", HUGE, "999999999899900000000.02", "9999999999999.00"),
    ],
    "999999999895427864045.24",
    "below",
  ),
  // w6. The most conversions at C* among the vertices.
  mostConversions: contrast(
    { cashRequirement: MAX, conversionCost: "0.01", opportunityRate: "100", currentBalance: MAX },
    [
      column("44721.36", "22360.68", "22360.68", "44721.36", "2236067.95"),
      column(MAX, "50000000000.00", "0.01", "50000000000.01", "1.00"),
    ],
    "49999955278.65",
    "above",
  ),
} satisfies Record<string, OptimalCashBalanceContrast>;
