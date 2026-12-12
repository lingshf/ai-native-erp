import type { SalesMixClaims, SalesMixInput, SalesMixProduct } from "@erp/core/application";
import { calculateSalesMix } from "@erp/core/application";

// FAMA-53 (D1174, rule 33): the claim combinations the D990 length guard must start from. The
// sample and the contrasts leave some unreached; each missing one gets a start built from legal
// inputs (`combinationStarts`), and the guard's test checks the starts reach every one.

type Four = Pick<SalesMixClaims, "breakEven" | "margins" | "ratio" | "target">;
/** The sign of W each break-even claim needs. */
const signOfW: Record<Four["breakEven"], number> = {
  positive: 1,
  zeroFixed: 1,
  flatLoss: 0,
  everyVolume: 0,
  growingLoss: -1,
  onlyAtZero: -1,
};
const targetsOf = (breakEven: Four["breakEven"]): readonly Four["target"][] => {
  if (signOfW[breakEven] > 0) return ["notEntered", "entered"];
  if (breakEven === "flatLoss" || breakEven === "growingLoss") return ["notEntered", "unreachable"];
  return ["notEntered", "equalsBreakEven", "unreachable"];
};
/** Margin claims possible for a sign of W: W ≤ 0 has a cm ≤ 0, and W < 0 a cm < 0. */
function marginsOf(sign: number): readonly Four["margins"][] {
  if (sign > 0) return ["allPositive", "someZero", "someNegative"];
  return sign === 0 ? ["someZero", "someNegative"] : ["someNegative"];
}

/** The task book's reachable combinations (可达组合), as `breakEven margins ratio target`. */
export function reachableCombinations(): string[] {
  return (Object.keys(signOfW) as Four["breakEven"][]).flatMap((breakEven) => {
    const sign = signOfW[breakEven];
    const ratios: Four["ratio"][] = sign > 0 ? ["shown", "roundsToZero"] : ["notApplicable"];
    return marginsOf(sign).flatMap((margins) =>
      ratios.flatMap((ratio) =>
        targetsOf(breakEven).map((target) => `${breakEven} ${margins} ${ratio} ${target}`),
      ),
    );
  });
}

export const combinationOf = ({ breakEven, margins, ratio, target }: Four) =>
  `${breakEven} ${margins} ${ratio} ${target}`;

const row = (price: string, variableCost: string, mix = "1"): SalesMixProduct => ({
  price,
  variableCost,
  mix,
});
/** Two products for each margin claim and ratio claim with W > 0, and those with W ≤ 0. */
const productPairs: readonly (readonly SalesMixProduct[])[] = [
  [row("10.00", "6.00"), row("10.00", "6.00")],
  [row("999999.99", "999999.98"), row("999999.99", "999999.98")],
  [row("10.00", "6.00"), row("10.00", "10.00")],
  [row("999999.99", "999999.98"), row("999999.99", "999999.99")],
  [row("10.00", "6.00", "2"), row("10.00", "11.00")],
  [row("999999.99", "999999.97"), row("999999.98", "999999.99")],
  [row("10.00", "10.00"), row("10.00", "10.00")],
  [row("10.00", "9.00"), row("10.00", "11.00")],
  [row("10.00", "11.00"), row("10.00", "11.00")],
];

/** Every product pair with F > 0 or 0 and T blank, 0 or > 0. */
function* candidateInputs(): Generator<SalesMixInput> {
  for (const products of productPairs)
    for (const fixedCosts of ["1000.00", "0.00"])
      for (const targetProfit of [null, "0.00", "500.00"])
        yield { products, fixedCosts, targetProfit };
}

export function combinationOfInput(input: SalesMixInput) {
  const result = calculateSalesMix(input);
  return result.status === "calculated" ? combinationOf(result.claims) : undefined;
}

/** One legal input for each combination in none of `covered`, named by its combination. */
export function combinationStarts(covered: readonly SalesMixInput[]) {
  const seen = new Set(covered.map(combinationOfInput));
  const starts: { name: string; input: SalesMixInput }[] = [];
  for (const input of candidateInputs()) {
    const combination = combinationOfInput(input);
    if (combination === undefined || seen.has(combination)) continue;
    seen.add(combination);
    starts.push({ name: `MA-22 ${combination}`, input });
  }
  return starts;
}
