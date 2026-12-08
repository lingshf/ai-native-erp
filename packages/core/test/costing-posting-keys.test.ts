// GL-COST-01 (D1049) AC5: the evaluation order and the §5 keys — normalized command keys, v4-shaped
// ids per company and journal role, and the preview fingerprint.
import { createHash } from "node:crypto";
import { describe, expect, it } from "vitest";
import type { Account } from "@erp/core/domain";
import { costingRoles } from "@erp/core/contracts/costing-posting";
import { ma15JobCosting } from "@erp/core/textbook";
import { evaluateCostingPosting } from "../src/application/costing-posting-evaluate.ts";
import {
  costingCommandKey,
  costingIds,
  costingPreviewFingerprint,
  costingRunId,
  normalizedCostingInputs,
  v4shape,
} from "../src/application/costing-posting-keys.ts";
import type { MasterDataRepository } from "../src/application/master-data.ts";
import { chart, codes } from "./costing-posting-fixtures.ts";

const hash = (value: unknown) => createHash("sha256").update(JSON.stringify(value)).digest("hex");
const ma15 = ma15JobCosting.inputs;

function repoOf(scale: number, accounts: readonly Account[]) {
  const repo = {
    company: async () => ({ code: "C1", scale }),
    accountsByCodes: async (_: string, wanted: readonly string[]) =>
      accounts.filter((item) => wanted.includes(item.code)),
  };
  return repo as unknown as MasterDataRepository;
}

describe("evaluation", () => {
  const request = { inputs: ma15, accounts: codes };
  it("reports field problems alone, then everything else together", async () => {
    const empty = { ...ma15, actualOverhead: "x" };
    const fields = await evaluateCostingPosting(repoOf(2, []), "C1", { ...request, inputs: empty });
    expect(fields.status === "invalid" && fields.issues.every((i) => i.path === "inputs")).toBe(
      true,
    );
    const rest = await evaluateCostingPosting(repoOf(0, []), "C1", request);
    expect(rest.status === "invalid" && rest.issues.map((issue) => issue.code)).toEqual([
      "currency_scale",
      ...costingRoles.map(() => "account_missing"),
    ]);
  });
  it("returns the lines and figures when all is well", async () => {
    const ok = await evaluateCostingPosting(repoOf(2, Object.values(chart)), "C1", request);
    expect(ok.status === "ok" && ok.lines.length).toBe(6);
  });
});

describe("§5 keys", () => {
  const request = {
    sourceType: "jobCosting" as const,
    sourceRef: "JC-2026-11",
    accountingDate: "2026-11-30",
    inputs: ma15,
    accounts: codes,
  };
  const V4 = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/u;
  it("normalizes amounts, so equal requests share one command key", () => {
    const padded = { ...ma15, actualOverhead: "063500.0" };
    expect(normalizedCostingInputs(padded).actualOverhead).toBe("63500.00");
    const key = costingCommandKey(hash, request);
    expect(costingCommandKey(hash, { ...request, inputs: padded })).toBe(key);
    expect(costingCommandKey(hash, { ...request, sourceRef: "JC-2026-11-R1" })).not.toBe(key);
  });
  it("keeps the GL-COST-01 job command key, computed on main before GL-COST-02", () => {
    expect(costingCommandKey(hash, request)).toBe(
      "efe69627d4b30269adb74eb5d0940f15e5fa72d13365421cb7ccdfff57998ffa",
    );
  });
  it("derives v4-shaped ids per company and journal role", () => {
    const key = costingCommandKey(hash, request);
    const a = costingIds(hash, "A", key, "posting");
    const b = costingIds(hash, "B", key, "posting");
    const reversal = costingIds(hash, "A", key, "reversal");
    for (const id of [a.journalId, a.receiptKey, b.journalId, costingRunId(hash, "A", key)])
      expect(id).toMatch(V4);
    expect(
      new Set([a.journalId, b.journalId, a.receiptKey, b.receiptKey, reversal.receiptKey]).size,
    ).toBe(5);
    expect(v4shape("f".repeat(64))).toBe("ffffffff-ffff-4fff-bfff-ffffffffffff");
  });
  it("moves the preview fingerprint with the ledger state only", () => {
    const key = costingCommandKey(hash, request);
    expect(costingPreviewFingerprint(hash, key, "p")).toBe(
      costingPreviewFingerprint(hash, key, "p"),
    );
    expect(costingPreviewFingerprint(hash, key, "q")).not.toBe(
      costingPreviewFingerprint(hash, key, "p"),
    );
  });
});
