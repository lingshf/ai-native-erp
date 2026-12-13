import { describe, expect, it } from "vitest";
import type { BankStatementScope } from "../src/application/bank-statement-repository.ts";
import {
  adjustmentDate,
  adjustmentMemo,
  correctionMinor,
  counterRefusal,
  reversalDate,
} from "../src/application/bank-adjustment-rules.ts";
import type { Account, Period } from "../src/domain/master-data.ts";

// FG26-C AC7: the §6 rules an adjustment or correction is held to before anything is planned —
// the counter account by kind, the ±1-cent correction, and the posting date (D1177 ⑤).

const account = (changes: Partial<Account>): Account => ({
  code: "5000",
  name: "Bank charges",
  category: "EXPENSE",
  reportGroup: "expense",
  controlModule: null,
  purpose: "general",
  normalSide: "DEBIT",
  contraOf: null,
  active: true,
  manualAllowed: true,
  revision: 0,
  builtin: false,
  ...changes,
});

describe("counterRefusal", () => {
  it.each([
    ["counter_inactive", { active: false }],
    ["counter_manual", { manualAllowed: false }],
    ["counter_control", { purpose: "control" }],
    ["counter_control", { controlModule: "trade" }],
    ["counter_self", { code: "1000" }],
  ] as const)("refuses %s for %o", (reason, changes) => {
    expect(counterRefusal(account(changes as Partial<Account>), "other", -3500, "1000")).toBe(
      reason,
    );
  });

  it.each([
    ["fee", -3500, "EXPENSE", null],
    ["fee", -3500, "REVENUE", "counter_kind"],
    ["interest", 1200, "REVENUE", null],
    ["interest", 1200, "EXPENSE", "counter_kind"],
    ["interest", -1200, "EXPENSE", null],
    ["interest", -1200, "REVENUE", "counter_kind"],
    ["other", 1200, "ASSET", null],
  ] as const)("%s of %i on a %s counter → %s", (kind, amountMinor, category, reason) => {
    expect(counterRefusal(account({ category }), kind, amountMinor, "1000")).toBe(reason);
  });
});

describe("correctionMinor", () => {
  it.each([
    [50000, 50001, -1],
    [50000, 49999, 1],
    [-50000, -50001, 1],
    [50000, 50000, null],
    [50000, 49998, null],
    [50000, 50002, null],
  ])("line %i against voucher %i → %s", (line, voucher, correction) => {
    expect(correctionMinor(line, voucher)).toBe(correction);
  });
});

describe("adjustmentMemo", () => {
  it("keeps a memo of up to 200 UTF-16 units whole, trimmed when the reference is empty", () => {
    expect(adjustmentMemo("", "Bank fee")).toBe("Bank fee");
    const full = adjustmentMemo("R".repeat(99), "d".repeat(100));
    expect(full).toBe(`${"R".repeat(99)} ${"d".repeat(100)}`);
  });

  it("cuts a longer memo to 199 units and an ellipsis, never through a surrogate pair", () => {
    expect(adjustmentMemo("R".repeat(100), "d".repeat(100))).toBe(
      `${"R".repeat(100)} ${"d".repeat(98)}…`,
    );
    // 101 units, then 2-unit characters: the 50th would end at unit 201, past the 199 kept.
    expect(adjustmentMemo("R".repeat(100), "𝔅".repeat(200))).toBe(
      `${"R".repeat(100)} ${"𝔅".repeat(49)}…`,
    );
  });
});

/** A ledger whose months have the given statuses; any other month has no period. */
function periods(statuses: Record<string, Period["status"]>): BankStatementScope {
  const months = Object.keys(statuses).sort();
  const scope: Pick<BankStatementScope, "period" | "firstOpenPeriodAfter"> = {
    period: async (_company, month) =>
      statuses[month] ? { month, status: statuses[month], revision: 0, modules: [] } : null,
    firstOpenPeriodAfter: async (_company, month) =>
      months.find((next) => next > month && statuses[next] === "open") ?? null,
  };
  return scope as BankStatementScope;
}

describe("adjustmentDate", () => {
  const ledger = periods({ "2026-03": "closed", "2026-04": "frozen", "2026-05": "open" });

  it("is the line date while its period is open", async () => {
    const open = periods({ "2026-03": "open" });
    expect(await adjustmentDate(open, "DEFAULT", "2026-03-31", undefined)).toEqual({
      date: "2026-03-31",
    });
  });

  it("moves to the first day of the earliest open period after a closed or frozen one", async () => {
    expect(await adjustmentDate(ledger, "DEFAULT", "2026-03-31", undefined)).toEqual({
      date: "2026-05-01",
    });
  });

  it("takes an asked date in an open period, never one before the line or in a closed period", async () => {
    expect(await adjustmentDate(ledger, "DEFAULT", "2026-03-31", "2026-05-20")).toEqual({
      date: "2026-05-20",
    });
    expect(await adjustmentDate(ledger, "DEFAULT", "2026-03-31", "2026-03-30")).toEqual({
      reason: "date_before_line",
    });
    expect(await adjustmentDate(ledger, "DEFAULT", "2026-03-31", "2026-04-02")).toEqual({
      reason: "period_closed",
    });
  });

  it("is period_closed when no later period is open", async () => {
    const shut = periods({ "2026-03": "closed", "2026-04": "closed" });
    expect(await adjustmentDate(shut, "DEFAULT", "2026-03-31", undefined)).toEqual({
      reason: "period_closed",
    });
  });
});

describe("reversalDate", () => {
  it("keeps the reversed entry's date while open, else the next open period's first day", async () => {
    const open = periods({ "2026-03": "open" });
    expect(await reversalDate(open, "DEFAULT", "2026-03-31", undefined)).toEqual({
      date: "2026-03-31",
    });
    const closed = periods({ "2026-03": "closed", "2026-04": "open" });
    expect(await reversalDate(closed, "DEFAULT", "2026-03-31", undefined)).toEqual({
      date: "2026-04-01",
    });
  });

  it("is period_closed with no open period, and leaves an early asked date to the planner", async () => {
    const shut = periods({ "2026-03": "closed" });
    expect(await reversalDate(shut, "DEFAULT", "2026-03-31", undefined)).toEqual({
      reason: "period_closed",
    });
    const open = periods({ "2026-03": "open" });
    expect(await reversalDate(open, "DEFAULT", "2026-03-31", "2026-03-01")).toEqual({
      date: "2026-03-01",
    });
  });
});
