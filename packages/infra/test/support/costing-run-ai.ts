// AI-22 `costingRun` (D1067) interpretation tests: posts, reverses and reads runs of company AI over
// the AI HTTP fixture, and changes the ledger behind them — closing the period, retiring an account.
import { expect } from "vitest";
import type { AccountInput } from "@erp/core/domain";
import type { aiHttpFixture } from "./ai-http.ts";
import { changeCostingAccount, closeCostingPeriod } from "./costing-ledger-changes.ts";

type Fixture = Awaited<ReturnType<typeof aiHttpFixture>>;
export const RUN_MONTH = "2026-11";
const REVERSAL_DATE = "2026-12-01";

export const runBody = (runId: string, changes: object = {}) => ({
  company: "AI",
  month: RUN_MONTH,
  scope: { kind: "costingRun", runId },
  teaching: true,
  language: "zh",
  ...changes,
});

/** The fixture's costing endpoints and the ledger changes a recorded run must survive. */
export function costingRunSteps(target: Fixture) {
  const url = `${target.base}/api/v1/companies/AI/costing-postings`;
  async function send(path: string, body: object) {
    const reply = await fetch(`${url}${path}`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(body),
    });
    const sent = await reply.json();
    expect(reply.ok, JSON.stringify(sent)).toBe(true);
    return sent;
  }
  async function post(request: object): Promise<string> {
    const { fingerprint } = await send("/preview", request);
    return (await send("", { ...request, fingerprint })).runId;
  }
  async function reverse(runId: string) {
    const accountingDate = REVERSAL_DATE;
    const { fingerprint } = await send(`/${runId}/reversal/preview`, { accountingDate });
    await send(`/${runId}/reversal`, { accountingDate, fingerprint });
  }
  const changeAccount = (code: string, patch: Partial<AccountInput>) =>
    changeCostingAccount(target.store, "AI", code, patch);
  const closeRunMonth = () => closeCostingPeriod(target.store, "AI", RUN_MONTH);
  return { post, reverse, changeAccount, closeRunMonth };
}
