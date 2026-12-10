// FAMA-42 (D1120 ③): the reciprocal method's exact solve. With sⱼᵢ the basis points support
// department j gives to i, Tᵢ = cᵢ + Σⱼ Tⱼ × sⱼᵢ / 10000, that is M × T = 10000 × c with
// Mᵢᵢ = 10000 and Mᵢⱼ = −sⱼᵢ. Each row of shares adds up to 10000 and gives production more than
// 0, so every column of M is strictly diagonally dominant: det M > 0 and the solution is unique.
// Cramer's rule keeps every Tᵢ an exact fraction over det M in BigInt (D11); n is 2 or 3.

type Matrix = readonly (readonly bigint[])[];

/** Laplace expansion along the first row; fine for at most three rows. */
function determinant(matrix: Matrix): bigint {
  if (matrix.length === 1) return matrix[0]?.[0] ?? 0n;
  return (matrix[0] ?? []).reduce((sum, entry, column) => {
    const minor = matrix.slice(1).map((row) => row.filter((_, j) => j !== column));
    const sign = column % 2 === 0 ? 1n : -1n;
    return sum + sign * entry * determinant(minor);
  }, 0n);
}

/** Each Tᵢ is `numerators[i] / denominator`, in cents; the denominator is above 0. */
export interface ReciprocalSolution {
  readonly numerators: readonly bigint[];
  readonly denominator: bigint;
}

/** `costs[i]` in cents, `toServices[j][i]` the basis points department j gives to i. */
export function solveReciprocal(
  costs: readonly bigint[],
  toServices: readonly (readonly bigint[])[],
): ReciprocalSolution {
  const matrix = costs.map((_, i) =>
    costs.map((_, j) => (i === j ? 10_000n : -(toServices[j]?.[i] ?? 0n))),
  );
  const right = costs.map((cost) => cost * 10_000n);
  const denominator = determinant(matrix);
  const numerators = costs.map((_, column) =>
    determinant(
      matrix.map((row, i) => row.map((entry, j) => (j === column ? (right[i] ?? 0n) : entry))),
    ),
  );
  return { numerators, denominator };
}
