// GL-COST-01/02 scenario reads: a journal's lines, the unadjusted trial balance and the net change
// per account, over the HTTP API, for company A.
import type { Call } from "./fx-worker-api.ts";

export type ScenarioLine = { account: string; debit: number; credit: number; dimensions: object };

export const journalLines = async (call: Call, id: string): Promise<ScenarioLine[]> =>
  (
    (await call("GET", `/api/v1/journals/${id}?company=A`)).body as {
      entry: { lines: ScenarioLine[] };
    }
  ).entry.lines;

export const trial = async (call: Call, month: string, stage = "unadjusted") =>
  (await call("GET", `/api/v1/reports/trial?company=A&month=${month}&stage=${stage}`)).body as {
    trial: { debit: number; credit: number; rows: { code: string; normalBalance: number }[] };
  };

/** Debit minus credit per account. */
export function netByAccount(lines: readonly ScenarioLine[]) {
  const net = new Map<string, number>();
  for (const line of lines)
    net.set(line.account, (net.get(line.account) ?? 0) + line.debit - line.credit);
  return Object.fromEntries(net);
}
