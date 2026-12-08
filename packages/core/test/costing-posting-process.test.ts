// GL-COST-02 (D1057) AC1–AC3, AC5: the §2 process line rule against the §9 hand-calculated cases,
// the §3 conversion account kinds and the §5 process command key. Every expected amount is a
// constant worked out by hand (D841), never produced by the code under test.
import { createHash } from "node:crypto";
import { describe, expect, it } from "vitest";
import type { ProcessCostingMethod, ProcessCostingRole } from "@erp/core/contracts/costing-posting";
import { processCostingRoles } from "@erp/core/contracts/costing-posting";
import {
  type ProcessCostingInputs,
  processCostingIssues,
} from "@erp/core/contracts/process-costing";
import { ma8NoUnitsCompleted, ma8OpeningNotCompleted, ma8ProcessCosting } from "@erp/core/textbook";
import { costingAccountIssues } from "../src/application/costing-posting-accounts.ts";
import {
  costingCommandKey,
  normalizedProcessInputs,
} from "../src/application/costing-posting-keys.ts";
import { processPosting } from "../src/application/costing-posting-process.ts";
import { account, chart, processFields as fields } from "./costing-posting-fixtures.ts";

type Side = readonly [ProcessCostingRole, "Dr" | "Cr", string];
const text = (minor: bigint) => `${minor / 100n}.${(minor % 100n).toString().padStart(2, "0")}`;

/** The non-zero lines as [role, side, amount] and the rounding shown, or the issue. */
function postingOf(inputs: ProcessCostingInputs, method: ProcessCostingMethod) {
  const result = processPosting(inputs, method);
  if ("issue" in result) return result.issue;
  if ("issue" in result.planned) return result.planned.issue;
  const lines = result.planned.lines.map(
    ({ role, debit, credit }): Side =>
      debit > 0n ? [role, "Dr", text(debit)] : [role, "Cr", text(credit)],
  );
  return { lines, figures: result.figures };
}
/** Each side's total, which §2 keeps equal. */
const totals = (lines: readonly Side[]) =>
  (["Dr", "Cr"] as const).map((side) =>
    text(
      lines
        .filter((line) => line[1] === side)
        .reduce((sum, line) => sum + BigInt(line[2].replace(".", "")), 0n),
    ),
  );
const posted = (inputs: ProcessCostingInputs, method: ProcessCostingMethod) => {
  const result = postingOf(inputs, method);
  if (!("lines" in result)) throw new Error(`expected lines, got ${result.code}`);
  return result;
};

const ma8 = ma8ProcessCosting.inputs;

describe("§2 lines against the §9 cases", () => {
  it("case 1: MA-8 weighted average", () => {
    const { lines, figures } = posted(ma8, "weightedAverage");
    expect(lines).toEqual([
      ["finishedGoods", "Dr", "44100.00"],
      ["workInProcess", "Dr", "4900.00"],
      ["rawMaterials", "Cr", "26000.00"],
      ["conversion", "Cr", "23000.00"],
    ]);
    expect(totals(lines)).toEqual(["49000.00", "49000.00"]);
    expect(figures.roundingAdjustment).toBe("0.00");
  });
  it("case 2: MA-8 FIFO", () => {
    expect(posted(ma8, "fifo").lines).toEqual([
      ["finishedGoods", "Dr", "43680.00"],
      ["workInProcess", "Dr", "5320.00"],
      ["rawMaterials", "Cr", "26000.00"],
      ["conversion", "Cr", "23000.00"],
    ]);
  });
  it("case 3: opening not completed refuses FIFO and still posts the weighted average", () => {
    const inputs = ma8OpeningNotCompleted.inputs;
    expect(postingOf(inputs, "fifo")).toEqual({
      path: "method",
      code: "method_not_applicable",
      reason: "openingNotCompleted",
    });
    expect(posted(inputs, "weightedAverage").lines.slice(0, 2)).toEqual([
      ["finishedGoods", "Dr", "10192.11"],
      ["workInProcess", "Dr", "38807.89"],
    ]);
  });
  it("case 4: everything completed credits work in process with the opening balance", () => {
    const inputs = fields({
      openingUnits: "200",
      openingCompletion: "50",
      openingMaterials: "4000.00",
      openingConversion: "1480.00",
      unitsStarted: "100",
      unitsCompleted: "300",
      currentMaterials: "2600.00",
      currentConversion: "2300.00",
    });
    for (const method of ["weightedAverage", "fifo"] as const)
      expect(posted(inputs, method).lines).toEqual([
        ["finishedGoods", "Dr", "10380.00"],
        ["workInProcess", "Cr", "5480.00"],
        ["rawMaterials", "Cr", "2600.00"],
        ["conversion", "Cr", "2300.00"],
      ]);
  });
  it("case 5: rounding leaves work in process at total less completed, R −0.01", () => {
    const inputs = fields({
      unitsStarted: "3",
      unitsCompleted: "1",
      endingCompletion: "50",
      currentMaterials: "300.00",
      currentConversion: "100.01",
    });
    const { lines, figures } = posted(inputs, "weightedAverage");
    expect(lines).toEqual([
      ["finishedGoods", "Dr", "150.01"],
      ["workInProcess", "Dr", "250.00"],
      ["rawMaterials", "Cr", "300.00"],
      ["conversion", "Cr", "100.01"],
    ]);
    expect(totals(lines)).toEqual(["400.01", "400.01"]);
    expect([figures.endingWip, figures.postedEndingWip]).toEqual(["250.01", "250.00"]);
    expect(figures.roundingAdjustment).toBe("-0.01");
  });
  it("case 6: nothing completed has no finished goods line", () => {
    expect(posted(ma8NoUnitsCompleted.inputs, "weightedAverage").lines).toEqual([
      ["workInProcess", "Dr", "1500.00"],
      ["rawMaterials", "Cr", "1000.00"],
      ["conversion", "Cr", "500.00"],
    ]);
  });
  it("case 7: no costs at all is nothing to post, or zero equivalent units under FIFO", () => {
    const inputs = fields({ openingUnits: "100", openingCompletion: "50", unitsCompleted: "100" });
    expect(postingOf(inputs, "weightedAverage")).toEqual({
      path: "lines",
      code: "nothing_to_post",
    });
    expect(postingOf(inputs, "fifo")).toEqual({
      path: "method",
      code: "method_not_applicable",
      reason: "zeroEquivalentUnits",
    });
  });
  it("case 8: one cent all completed, no work in process or conversion line, R −0.01", () => {
    const inputs = fields({
      unitsStarted: "2",
      unitsCompleted: "1",
      endingCompletion: "50",
      currentMaterials: "0.01",
    });
    const { lines, figures } = posted(inputs, "weightedAverage");
    expect(lines).toEqual([
      ["finishedGoods", "Dr", "0.01"],
      ["rawMaterials", "Cr", "0.01"],
    ]);
    expect([figures.postedEndingWip, figures.endingWip]).toEqual(["0.00", "0.01"]);
    expect(figures.roundingAdjustment).toBe("-0.01");
  });
});

describe("§2 invariants over random inputs", () => {
  it("balances, keeps R in {−0.01, 0} and posts no zero or negative line", () => {
    let seed = 20_261_130;
    const next = (bound: number) => {
      seed = (seed * 1_103_515_245 + 12_345) % 2_147_483_648;
      return seed % bound;
    };
    const cents = (bound: number) => text(BigInt(next(bound)));
    let checked = 0;
    for (let i = 0; i < 2000; i++) {
      const openingUnits = next(500);
      const unitsStarted = next(500);
      const inputs = fields({
        openingUnits: String(openingUnits),
        openingCompletion: String(next(101)),
        openingMaterials: openingUnits ? cents(1_000_000) : "0.00",
        openingConversion: openingUnits ? cents(1_000_000) : "0.00",
        unitsStarted: String(unitsStarted),
        unitsCompleted: String(next(openingUnits + unitsStarted + 1)),
        endingCompletion: String(next(101)),
        currentMaterials: cents(10_000_000),
        currentConversion: cents(10_000_000),
      });
      if (processCostingIssues(inputs).length) continue;
      for (const method of ["weightedAverage", "fifo"] as const) {
        const result = processPosting(inputs, method);
        if ("issue" in result || "issue" in result.planned) continue;
        checked++;
        const lines = result.planned.lines;
        const sum = (side: "debit" | "credit") => lines.reduce((t, line) => t + line[side], 0n);
        expect(sum("debit")).toBe(sum("credit"));
        expect(["-0.01", "0.00"]).toContain(result.figures.roundingAdjustment);
        for (const line of lines) {
          expect(line.debit + line.credit).toBeGreaterThan(0n);
          if (line.role !== "workInProcess")
            expect(line.role === "finishedGoods" ? line.credit : line.debit).toBe(0n);
        }
      }
    }
    expect(checked).toBeGreaterThanOrEqual(2000);
  });
});

describe("§3 conversion accounts", () => {
  const codes = { finishedGoods: "1420", workInProcess: "1410", rawMaterials: "1403" };
  const found = new Map(Object.values(chart).map((item) => [item.code, item]));
  const issues = (conversion: string, extra = found) =>
    costingAccountIssues({ ...codes, conversion }, extra, processCostingRoles);
  it("takes a labour or an overhead account", () => {
    expect(issues("2211")).toEqual([]);
    expect(issues("5101")).toEqual([]);
  });
  it("refuses any other kind and a code already chosen", () => {
    const receivable = account("1122", { reportGroup: "receivables" });
    expect(issues("1122", new Map([...found, ["1122", receivable]]))).toEqual([
      { path: "accounts.conversion", code: "account_kind" },
    ]);
    expect(issues("1403")).toEqual([{ path: "accounts.conversion", code: "account_duplicate" }]);
  });
});

describe("§5 process command key", () => {
  const hash = (value: unknown) => createHash("sha256").update(JSON.stringify(value)).digest("hex");
  const request = {
    sourceType: "processCosting" as const,
    sourceRef: "PC-2026-11",
    accountingDate: "2026-11-30",
    method: "fifo" as const,
    inputs: ma8,
    accounts: {
      finishedGoods: "1420",
      workInProcess: "1410",
      rawMaterials: "1403",
      conversion: "5101",
    },
  };
  it("normalizes amounts, units and percents, so equal requests share one key", () => {
    const padded = { ...ma8, openingCompletion: "50.00", currentMaterials: "026000.0" };
    expect(normalizedProcessInputs(padded)).toEqual({ ...ma8, openingCompletion: "50" });
    expect(normalizedProcessInputs({ ...ma8, endingCompletion: "40.50" }).endingCompletion).toBe(
      "40.5",
    );
    const key = costingCommandKey(hash, request);
    expect(costingCommandKey(hash, { ...request, inputs: padded })).toBe(key);
    expect(costingCommandKey(hash, { ...request, method: "weightedAverage" })).not.toBe(key);
  });
});
