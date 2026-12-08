// GL-COST-03 (D1060) AC1, AC2: the §2 activity line rule against the §9 hand-calculated cases, the
// §3 cost pool account rules and the §5 command key. Every expected amount is a constant worked
// out by hand (D841), never produced by the code under test.
import { createHash } from "node:crypto";
import { describe, expect, it } from "vitest";
import {
  type ActivityCostingInputs,
  activityCostingIssues,
} from "@erp/core/contracts/activity-costing";
import { formatMinor } from "@erp/core/domain";
import { ma7ActivityCosting } from "@erp/core/textbook";
import {
  activityAccountIssues,
  activityOfLines,
  activityPosting,
} from "../src/application/costing-posting-activity.ts";
import {
  costingCommandKey,
  normalizedActivityInputs,
} from "../src/application/costing-posting-keys.ts";
import { account, chart } from "./costing-posting-fixtures.ts";

type Side = readonly [string, "Dr" | "Cr", string];
const text = (minor: bigint) => formatMinor(Number(minor), 2);
const s = ma7ActivityCosting.inputs;
const pools3 = { workInProcess: "1410", pools: ["5101", "5101", "5101"] };

/** The lines as [account, side, amount] with each pool's activity row, or the issue. */
function postingOf(inputs: ActivityCostingInputs, accounts = pools3) {
  const result = activityPosting(inputs, accounts);
  if ("issue" in result.planned) return { issue: result.planned.issue, figures: result.figures };
  const lines = result.planned.lines.map(
    ({ account: code, debit, credit }): Side =>
      debit > 0n ? [code, "Dr", text(debit)] : [code, "Cr", text(credit)],
  );
  const activities = result.planned.lines.map((line) => line.activity);
  return { lines, activities, figures: result.figures };
}
const withActivity = (index: number, patch: Partial<ActivityCostingInputs["activities"][0]>) => ({
  ...s,
  activities: s.activities.map((activity, at) =>
    at === index ? { ...activity, ...patch } : activity,
  ),
});
/** n products of 1 unit, no direct cost, 1 hour; one activity X of `cost` driven equally. */
const evenly = (n: number, cost: string): ActivityCostingInputs => ({
  products: Array.from({ length: n }, (_v, i) => ({
    name: `P${i}`,
    units: "1",
    unitDirectCost: "0",
    laborHours: "1",
  })),
  activities: [{ name: "X", cost, driver: "D", usage: Array.from({ length: n }, () => "1") }],
});

describe("§2 lines against the §9 cases", () => {
  it("case 1: the MA-7 sample, three pools on one account", () => {
    const { lines, activities, figures } = postingOf(s);
    expect(lines).toEqual([
      ["1410", "Dr", "100000.00"],
      ["5101", "Cr", "30000.00"],
      ["5101", "Cr", "20000.00"],
      ["5101", "Cr", "50000.00"],
    ]);
    expect(activities).toEqual([null, 1, 2, 3]);
    expect(figures).toEqual({
      totalCost: "100000.00",
      products: [
        { name: "A（标准款）", abcOverhead: "58000.00" },
        { name: "B（定制款）", abcOverhead: "42000.00" },
      ],
      allocatedShown: "100000.00",
      roundingAdjustment: "0.00",
    });
  });
  it("case 2: a different pool account on the second activity", () => {
    const { lines } = postingOf(s, { workInProcess: "1410", pools: ["5101", "5102", "5101"] });
    expect(lines?.[2]).toEqual(["5102", "Cr", "20000.00"]);
  });
  it("case 3: a zero cost activity posts no line; the others keep their rows", () => {
    const { lines, activities, figures } = postingOf(withActivity(1, { cost: "0" }));
    expect(lines).toEqual([
      ["1410", "Dr", "80000.00"],
      ["5101", "Cr", "30000.00"],
      ["5101", "Cr", "50000.00"],
    ]);
    expect(activities).toEqual([null, 1, 3]);
    expect(activityOfLines(withActivity(1, { cost: "0" }))).toEqual([null, 1, 3]);
    expect(figures.products.map((p) => p.abcOverhead)).toEqual(["50000.00", "30000.00"]);
  });
  it("case 4: every cost zero is nothing to post", () => {
    const zero = { ...s, activities: s.activities.map((a) => ({ ...a, cost: "0" })) };
    expect(postingOf(zero).issue).toEqual({ path: "lines", code: "nothing_to_post" });
  });
  it("case 5: three products of 33.33 leave a rounding of 0.01, never posted", () => {
    const { lines, figures } = postingOf(evenly(3, "100.00"), {
      workInProcess: "1410",
      pools: ["5101"],
    });
    expect(lines).toEqual([
      ["1410", "Dr", "100.00"],
      ["5101", "Cr", "100.00"],
    ]);
    expect(figures.products.map((p) => p.abcOverhead)).toEqual(["33.33", "33.33", "33.33"]);
    expect([figures.allocatedShown, figures.roundingAdjustment]).toEqual(["99.99", "0.01"]);
  });
  it("case 6: ten products of 0.005 each round away from zero, rounding -0.05", () => {
    const { lines, figures } = postingOf(evenly(10, "0.05"), {
      workInProcess: "1410",
      pools: ["5101"],
    });
    expect(lines).toEqual([
      ["1410", "Dr", "0.05"],
      ["5101", "Cr", "0.05"],
    ]);
    expect([figures.allocatedShown, figures.roundingAdjustment]).toEqual(["0.10", "-0.05"]);
  });
  it("case 7: zero labour hours do not change the journal or the summary", () => {
    const hours = { ...s, products: s.products.map((p) => ({ ...p, laborHours: "0" })) };
    expect(postingOf(hours)).toEqual(postingOf(s));
  });
  it("case 8: a zero driver total is an input issue on the activity's usage", () => {
    expect(activityCostingIssues(withActivity(0, { usage: ["0", "0"] }))).toContainEqual(
      expect.objectContaining({
        table: "activities",
        row: 1,
        field: "usage",
        code: "zero_driver_total",
      }),
    );
  });
  it("case 10: a name of 40 characters and a trailing space is trimmed in the key", () => {
    const name = `${"准".repeat(40)} `;
    const long = withActivity(0, { name });
    expect(activityCostingIssues(long)).toEqual([]);
    expect(postingOf(long).lines).toEqual(postingOf(s).lines);
    expect(normalizedActivityInputs(long).activities[0]?.name).toBe("准".repeat(40));
    expect(activityCostingIssues(withActivity(0, { name: "准".repeat(41) }))).toContainEqual(
      expect.objectContaining({ table: "activities", row: 1, field: "name" }),
    );
    const emoji = {
      ...s,
      products: [{ ...s.products[0]!, name: "😀".repeat(20) }, s.products[1]!],
    };
    expect(activityCostingIssues(emoji)).toEqual([]);
  });
});

describe("§2 invariants over random inputs", () => {
  it("balances, posts no zero line and keeps |R| ≤ 0.05", () => {
    let seed = 20_261_231;
    const next = (bound: number) => {
      seed = (seed * 1_103_515_245 + 12_345) % 2_147_483_648;
      return seed % bound;
    };
    let checked = 0;
    for (let i = 0; i < 2600; i++) {
      const productCount = 1 + next(10);
      const inputs: ActivityCostingInputs = {
        products: Array.from({ length: productCount }, (_v, p) => ({
          name: `P${p}`,
          units: String(1 + next(1000)),
          unitDirectCost: text(BigInt(next(100_000))),
          laborHours: String(next(500)),
        })),
        activities: Array.from({ length: 1 + next(10) }, (_v, a) => ({
          name: `A${a}`,
          cost: text(BigInt(next(10_000_000))),
          driver: "D",
          usage: Array.from({ length: productCount }, () => String(next(50))),
        })),
      };
      if (activityCostingIssues(inputs).length) continue;
      const pools = inputs.activities.map(() => "5101");
      const result = activityPosting(inputs, { workInProcess: "1410", pools });
      if ("issue" in result.planned) continue;
      checked++;
      const lines = result.planned.lines;
      const sum = (side: "debit" | "credit") => lines.reduce((t, line) => t + line[side], 0n);
      expect(sum("debit")).toBe(sum("credit"));
      for (const line of lines) expect(line.debit + line.credit).toBeGreaterThan(0n);
      const rounding = Math.abs(Number(result.figures.roundingAdjustment));
      expect(rounding).toBeLessThanOrEqual(0.05);
    }
    expect(checked).toBeGreaterThanOrEqual(2000);
  });
});

describe("§3 cost pool accounts", () => {
  const quality = account("5102", { category: "EXPENSE", reportGroup: "costOfSales" });
  const admin = account("6602", { category: "EXPENSE", reportGroup: "operatingExpense" });
  const receivable = account("1122", { reportGroup: "receivables" });
  const found = new Map(
    [chart.workInProcess, chart.overhead, quality, admin, receivable].map((a) => [a.code, a]),
  );
  const issues = (workInProcess: string, pools: string[]) =>
    activityAccountIssues({ workInProcess, pools }, found);
  it("lets activities share one pool and takes every overhead kind", () => {
    expect(issues("1410", ["5101", "5101", "5101"])).toEqual([]);
    expect(issues("1410", ["5101", "5102", "6602"])).toEqual([]);
  });
  it("case 9: each pool equal to work in process is a duplicate; other kinds are refused", () => {
    expect(issues("5101", ["5101", "5102", "5101"])).toEqual([
      { path: "accounts.workInProcess", code: "account_kind" },
      { path: "accounts.pools.0", code: "account_duplicate" },
      { path: "accounts.pools.2", code: "account_duplicate" },
    ]);
    expect(issues("1410", ["1122", "9999"])).toEqual([
      { path: "accounts.pools.0", code: "account_kind" },
      { path: "accounts.pools.1", code: "account_missing" },
    ]);
  });
});

describe("§5 activity command key", () => {
  const hash = (value: unknown) => createHash("sha256").update(JSON.stringify(value)).digest("hex");
  const request = {
    sourceType: "activityCosting" as const,
    sourceRef: "ABC-2026-12",
    accountingDate: "2026-12-31",
    inputs: s,
    accounts: pools3,
  };
  it("normalizes names, drivers, amounts and quantities, so equal requests share one key", () => {
    const padded = {
      products: s.products.map((p) => ({
        ...p,
        name: ` ${p.name} `,
        unitDirectCost: `0${p.unitDirectCost}.0`,
      })),
      activities: s.activities.map((a) => ({
        ...a,
        driver: `${a.driver}  `,
        cost: `${a.cost}.00`,
        usage: a.usage.map((u) => `${u}.0`),
      })),
    };
    const normal = normalizedActivityInputs(padded);
    expect(normal.products[0]).toEqual({
      name: "A（标准款）",
      units: "1000",
      unitDirectCost: "70.00",
      laborHours: "4000",
    });
    expect(normal.activities[2]).toEqual({
      name: "机器运行",
      cost: "50000.00",
      driver: "机器小时",
      usage: ["4000", "1000"],
    });
    const key = costingCommandKey(hash, request);
    expect(costingCommandKey(hash, { ...request, inputs: padded })).toBe(key);
    const swapped = { workInProcess: "1410", pools: ["5101", "5102", "5101"] };
    expect(costingCommandKey(hash, { ...request, accounts: swapped })).not.toBe(key);
  });
});
