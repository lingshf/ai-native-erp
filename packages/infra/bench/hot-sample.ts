// Hot-read sampling shared by the HTTP and worker read benches: warmups, then timed samples, each
// value checked, and a p95 gate against the bench's own budget.

export interface HotSample {
  readonly warmups: number;
  readonly samples: number;
  readonly p50Ms: number;
  readonly p95Ms: number;
  readonly p95BudgetMs: number;
  readonly rawMs: number[];
}

export const hotReadPlan = { warmups: 4, samples: 24 } as const;

export async function hotSample<T>(
  budgetMs: number,
  read: () => Promise<T>,
  check: (value: T) => void,
): Promise<HotSample> {
  const { warmups, samples } = hotReadPlan;
  const rawMs: number[] = [];
  for (let iteration = 0; iteration < warmups + samples; iteration++) {
    const started = performance.now();
    const value = await read();
    const elapsed = performance.now() - started;
    check(value);
    if (iteration >= warmups) rawMs.push(Number(elapsed.toFixed(2)));
  }
  const sorted = [...rawMs].sort((a, b) => a - b);
  const at = (fraction: number) => sorted[Math.ceil(samples * fraction) - 1] ?? Number.NaN;
  return { warmups, samples, p50Ms: at(0.5), p95Ms: at(0.95), p95BudgetMs: budgetMs, rawMs };
}

/** Throws naming every gate over its budget's p95, with p50 and the raw samples. */
export function assertHotBudgets(bench: string, results: Record<string, HotSample>) {
  for (const [name, result] of Object.entries(results))
    if (!(result.p95Ms <= result.p95BudgetMs))
      throw new Error(
        `${bench} ${name} p95 ${result.p95Ms}ms > ${result.p95BudgetMs}ms (p50 ${result.p50Ms}ms; raw ${result.rawMs.join(", ")})`,
      );
}

/** The summary line without the raw samples. */
export const briefSample = <T extends { rawMs: number[] }>({ rawMs: _, ...rest }: T) => rest;
