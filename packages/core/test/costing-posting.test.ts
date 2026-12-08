// GL-COST-01 (D1049) AC1–AC2: the §2 line rule against the §9 hand-calculated cases, the §3
// account checks and the §2a plan check. Every expected amount is a constant worked out by hand
// (D841), never produced by the code under test.
import { describe, expect, it } from "vitest";
import type { Account } from "@erp/core/domain";
import { type CostingRole, costingRoles } from "@erp/core/contracts/costing-posting";
import { type JobCostingInputs, jobCostingExact } from "@erp/core/contracts/job-costing";
import { ma15JobCosting } from "@erp/core/textbook";
import {
  costingAccountIssue,
  costingAccountIssues,
} from "../src/application/costing-posting-accounts.ts";
import { costingLines } from "../src/application/costing-posting-lines.ts";
import { planMismatch } from "../src/application/costing-posting-plan.ts";
import type { JournalPreview } from "../src/application/journals.ts";
import { chart, codes, found } from "./costing-posting-fixtures.ts";

const cents = (text: string) => BigInt(text.replace(".", ""));
type Side = readonly [CostingRole, "Dr" | "Cr", string];

/** The non-zero lines as [role, side, amount], or the issue's code. */
function linesOf(inputs: JobCostingInputs) {
  const result = costingLines(jobCostingExact(inputs));
  if ("issue" in result) return result.issue;
  return result.lines.map(({ role, debit, credit }): Side => {
    const minor = debit > 0n ? debit : credit;
    const text = `${minor / 100n}.${(minor % 100n).toString().padStart(2, "0")}`;
    return [role, debit > 0n ? "Dr" : "Cr", text];
  });
}
const total = (lines: readonly Side[], side: "Dr" | "Cr") =>
  lines.filter((line) => line[1] === side).reduce((sum, line) => sum + cents(line[2]), 0n);

const ma15 = ma15JobCosting.inputs;
const job = (status: string, units: string, dm: string, dl: string, hours: string) => ({
  status,
  units,
  directMaterials: dm,
  directLabour: dl,
  labourHours: hours,
});
const rateTen = { budgetedOverhead: "1000.00", budgetedLabourHours: "100.00" };

describe("§2 lines against the §9 cases", () => {
  it("case 1: MA-15 as it is, 2,000 under-applied, totals 184500.00", () => {
    const lines = linesOf(ma15) as Side[];
    expect(lines).toEqual([
      ["workInProcess", "Dr", "42000.00"],
      ["finishedGoods", "Dr", "40500.00"],
      ["costOfGoodsSold", "Dr", "102000.00"],
      ["rawMaterials", "Cr", "80000.00"],
      ["labour", "Cr", "41000.00"],
      ["overhead", "Cr", "63500.00"],
    ]);
    expect(total(lines, "Dr")).toBe(cents("184500.00"));
    expect(total(lines, "Cr")).toBe(cents("184500.00"));
  });
  it("case 2: over-applied with nothing sold credits cost of goods sold 60.00, totals 750.00", () => {
    const lines = linesOf({
      ...rateTen,
      actualOverhead: "240.00",
      jobs: [
        job("inProcess", "1", "100.00", "50.00", "10.00"),
        job("finished", "2", "200.00", "100.00", "20.00"),
      ],
    }) as Side[];
    expect(lines).toEqual([
      ["workInProcess", "Dr", "250.00"],
      ["finishedGoods", "Dr", "500.00"],
      ["costOfGoodsSold", "Cr", "60.00"],
      ["rawMaterials", "Cr", "300.00"],
      ["labour", "Cr", "150.00"],
      ["overhead", "Cr", "240.00"],
    ]);
    expect(total(lines, "Dr")).toBe(cents("750.00"));
    expect(total(lines, "Cr")).toBe(cents("750.00"));
  });
  it("case 3: no difference, totals 182500.00", () => {
    const lines = linesOf({ ...ma15, actualOverhead: "61500.00" }) as Side[];
    expect(lines.map((line) => line[2])).toEqual([
      "42000.00",
      "40500.00",
      "100000.00",
      "80000.00",
      "41000.00",
      "61500.00",
    ]);
    expect(total(lines, "Dr")).toBe(cents("182500.00"));
    expect(total(lines, "Cr")).toBe(cents("182500.00"));
  });
  it("case 4: every net amount zero is nothing_to_post", () => {
    const sold = (hours: string) => ({
      ...rateTen,
      actualOverhead: "0.00",
      jobs: [job("sold", "1", "0.00", "0.00", hours)],
    });
    expect(linesOf(sold("0.00"))).toEqual({ path: "lines", code: "nothing_to_post" });
    expect(linesOf(sold("1.00"))).toEqual({ path: "lines", code: "nothing_to_post" });
  });
  it("case 5: cents past MAX_SAFE_INTEGER are amount_too_large on both lines", () => {
    const inputs = {
      budgetedOverhead: "999999999.99",
      budgetedLabourHours: "0.01",
      actualOverhead: "0.00",
      jobs: [job("inProcess", "1", "0.00", "0.00", "10000.00")],
    };
    expect(linesOf(inputs)).toEqual({
      path: "lines",
      code: "amount_too_large",
      roles: ["workInProcess", "costOfGoodsSold"],
    });
  });
  it("random inputs: debits equal credits, no zero line, fixed order", () => {
    let seed = 1049;
    const next = (limit: number) => {
      seed = (seed * 1103515245 + 12345) % 2147483648;
      return seed % limit;
    };
    const money = (limit: number) => `${next(limit)}.${String(next(100)).padStart(2, "0")}`;
    const statuses = ["sold", "finished", "inProcess"];
    for (let run = 0; run < 2000; run += 1) {
      const jobs = Array.from({ length: 1 + next(5) }, () =>
        job(
          statuses[next(3)] ?? "sold",
          String(1 + next(500)),
          money(90000),
          money(50000),
          money(2000),
        ),
      );
      const inputs = {
        budgetedOverhead: money(900000),
        budgetedLabourHours: `${1 + next(20000)}.00`,
        actualOverhead: money(200000),
        jobs,
      };
      const result = costingLines(jobCostingExact(inputs));
      if ("issue" in result) {
        expect(result.issue.code).toBe("nothing_to_post");
        continue;
      }
      const debit = result.lines.reduce((sum, line) => sum + line.debit, 0n);
      const credit = result.lines.reduce((sum, line) => sum + line.credit, 0n);
      expect(debit).toBe(credit);
      for (const line of result.lines) expect(line.debit > 0n !== line.credit > 0n).toBe(true);
      const order = result.lines.map((line) => costingRoles.indexOf(line.role));
      expect(order).toEqual([...order].sort((a, b) => a - b));
    }
  });
});

describe("§3 accounts", () => {
  it("accepts the six role accounts", () => {
    expect(costingAccountIssues(codes, found)).toEqual([]);
  });
  it("names each rule an account breaks, in order", () => {
    const wip = chart.workInProcess;
    expect(costingAccountIssue("workInProcess", undefined)).toBe("account_missing");
    expect(costingAccountIssue("workInProcess", { ...wip, active: false })).toBe(
      "account_inactive",
    );
    // FA-2's 1310 merchandise inventory is an INVENTORY control account.
    const control = { ...wip, purpose: "control", controlModule: "INVENTORY" } as const;
    expect(costingAccountIssue("workInProcess", control)).toBe("account_control");
    expect(costingAccountIssue("workInProcess", { ...wip, purpose: "control" })).toBe(
      "account_control",
    );
    expect(costingAccountIssue("workInProcess", { ...wip, manualAllowed: false })).toBe(
      "account_manual",
    );
    expect(costingAccountIssue("workInProcess", { ...wip, contraOf: "1400" })).toBe("account_kind");
    expect(costingAccountIssue("costOfGoodsSold", wip)).toBe("account_kind");
    expect(costingAccountIssue("labour", { ...chart.labour, purpose: "suspense" })).toBe(
      "account_kind",
    );
    const expense = { ...chart.overhead, category: "EXPENSE", reportGroup: "operatingExpense" };
    expect(costingAccountIssue("overhead", expense as Account)).toBeUndefined();
  });
  it("fails a code chosen twice on its later role as account_duplicate", () => {
    const twice = { ...codes, finishedGoods: codes.workInProcess };
    expect(costingAccountIssues(twice, found)).toEqual([
      { path: "accounts.finishedGoods", code: "account_duplicate" },
    ]);
  });
});

describe("§2a plan_mismatch", () => {
  const exact = costingLines(jobCostingExact(ma15));
  const lines = "lines" in exact ? exact.lines : [];
  const planned = (role: string, index: number) => ({
    account: codes[lines[index]?.role ?? "workInProcess"],
    debit: Number(lines[index]?.debit),
    credit: Number(lines[index]?.credit),
    role,
  });
  const preview = (journals: readonly (readonly ReturnType<typeof planned>[])[]) =>
    ({
      fingerprint: "f",
      plan: { journals: journals.map((l) => ({ lines: l })) },
    }) as unknown as JournalPreview;
  const business = lines.map((_, index) => planned("business", index));
  it("accepts the six lines as planned", () => {
    expect(planMismatch(preview([business]), lines, codes)).toBeUndefined();
  });
  it("names a balance line, a second journal and any other difference", () => {
    const balance = [...business, { ...planned("balance", 0) }];
    expect(planMismatch(preview([balance]), lines, codes)).toBe("balance");
    expect(planMismatch(preview([business, business]), lines, codes)).toBe("journals");
    const swapped = [business[1], business[0], ...business.slice(2)] as typeof business;
    expect(planMismatch(preview([swapped]), lines, codes)).toBe("lines");
    expect(planMismatch(preview([business.slice(1)]), lines, codes)).toBe("lines");
  });
});
