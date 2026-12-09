import { describe, expect, it } from "vitest";
import { AiContextService, ReportService } from "../../src/application/index.ts";
import type { LedgerPage } from "../../src/domain/index.ts";

// AI-25 (D1088 ①) AC3b: a ledgerAccount interpretation is one `store.read` that reads the account
// row once and the ledger page once (limit 3); `ReportService.ledger`'s public DTO keeps its keys.
const page: LedgerPage = {
  watermark: 7,
  accountRevision: 3,
  stage: "adjusted",
  opening: 50000,
  debit: 20000,
  credit: 12000,
  closing: 58000,
  total: 2,
  nextCursor: null,
  items: [
    {
      entryId: "00000000-0000-4000-8000-000000000001",
      lineNo: 1,
      date: "2026-02-03",
      sourceRef: "SRC-1",
      memo: "memo",
      debit: 20000,
      credit: 0,
      balance: 70000,
    },
  ] as unknown as LedgerPage["items"],
};

/** A repository that answers the ledger reads and counts every call by method name. */
function countingStore() {
  const calls: string[] = [];
  const answers: Record<string, unknown> = {
    company: { code: "AI", name: "Synthetic", currency: "CNY", scale: 2 },
    period: { month: "2026-02", status: "open" },
    account: { code: "1403", name: "原材料", category: "ASSET", builtin: false, revision: 2 },
    dimension: { code: "DEPT" },
    ledgerPage: page,
  };
  const repo = new Proxy(
    {},
    {
      get:
        (_, name: string) =>
        async (...args: unknown[]) => {
          calls.push(name);
          if (name === "ledgerPage") calls.push(`limit:${(args[3] as { limit: number }).limit}`);
          if (!(name in answers)) throw new Error(`unexpected read ${name}`);
          return answers[name];
        },
    },
  );
  let reads = 0;
  const store = {
    read: <T>(work: (repo: never) => Promise<T>) => {
      reads += 1;
      return work(repo as never);
    },
  };
  return { store: store as never, calls, reads: () => reads };
}

const request = {
  company: "AI",
  month: "2026-02",
  scope: {
    kind: "ledgerAccount" as const,
    account: "1403",
    stage: "adjusted" as const,
    watermark: 7,
    accountRevision: 3,
  },
  teaching: true,
  language: "zh" as const,
};

describe("ledgerAccount interpretation reads (AI-25 AC3b)", () => {
  it("opens one read and reads the account and the page once each", async () => {
    const counted = countingStore();
    const context = await new AiContextService(counted.store).interpret(request);
    expect(counted.reads()).toBe(1);
    expect(counted.calls).toEqual(["company", "period", "account", "ledgerPage", "limit:3"]);
    expect(context).toMatchObject({ account: { code: "1403", name: "原材料" }, total: 2 });
  });

  it("reads the dimension and its value for a filter, still once each", async () => {
    const counted = countingStore();
    const scope = { ...request.scope, dimension: "DEPT", value: "OPS1" };
    await new AiContextService(counted.store).interpret({ ...request, scope });
    expect(counted.reads()).toBe(1);
    expect(counted.calls.filter((name) => name === "account")).toHaveLength(1);
    expect(counted.calls.filter((name) => name === "dimension")).toHaveLength(2);
  });

  it("keeps ReportService.ledger's public DTO keys", async () => {
    const counted = countingStore();
    const dto = await new ReportService(counted.store).ledger("AI", "1403", "2026-02", {
      limit: 100,
    });
    expect(counted.reads()).toBe(1);
    expect(Object.keys(dto)).toEqual([
      "company",
      "account",
      "month",
      "currency",
      "scale",
      ...Object.keys(page),
    ]);
  });
});
