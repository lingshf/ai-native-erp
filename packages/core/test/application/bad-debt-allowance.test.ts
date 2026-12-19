// FAMA-18 (D944, D945 ①) FA-7 hand-calculated constants. Every assertion names its layer: the
// exact layer is a pair of BigInts, the shown layer the result's two-place strings.
import { describe, expect, it } from "vitest";
import {
  type BadDebtAllowanceInputs,
  badDebtAllowanceExact,
  badDebtAllowanceFieldIssue,
  calculateBadDebtAllowance,
  isBadDebtAllowanceSignedField,
} from "@erp/core/contracts/bad-debt-allowance";
import { interpretInstruction } from "../../src/application/ai-interpret.ts";
import { fa7Contrasts, fa7BadDebtAllowance as fa7, fa7ShownLossSum } from "@erp/core/textbook";

type Ratio = { readonly n: bigint; readonly d: bigint };
/** Equal as numbers, whatever the fractions' terms. */
const same = (a: Ratio, b: Ratio) => a.n * b.d === b.n * a.d;
const cents = (value: bigint): Ratio => ({ n: value, d: 100n });
const centsOf = (text: string) => BigInt(text.replace(".", ""));
const bucket = (balance: string, rate: string, label = "组") => ({ label, balance, rate });
const only = (buckets: BadDebtAllowanceInputs["buckets"], existingAllowance = "0.00") =>
  calculateBadDebtAllowance({ buckets, existingAllowance });

describe("FA-7 bad debt allowance, hand-calculated", () => {
  it("shows every figure in the scope's key order (shown layer)", () => {
    const result = calculateBadDebtAllowance(fa7.inputs);
    expect(result).toEqual(fa7.expected);
    expect(JSON.stringify(result)).toBe(JSON.stringify(fa7.expected));
  });

  it("sums the unrounded losses to exactly 10,205.78; the shown losses add up to 10,205.79", () => {
    const exact = badDebtAllowanceExact(fa7.inputs);
    expect(same(exact.requiredAllowance, cents(1_020_578n))).toBe(true);
    expect(same(exact.losses[2] ?? cents(0n), { n: 1_750_005n, d: 1000n })).toBe(true);
    const shown = fa7.expected.buckets.reduce((sum, row) => sum + centsOf(row.estimatedLoss), 0n);
    expect(shown).toBe(centsOf(fa7ShownLossSum));
    expect(shown - centsOf(fa7.expected.requiredAllowance)).toBe(1n);
  });

  it("provides 3,405.78: the adjustment is not the required allowance", () => {
    const exact = badDebtAllowanceExact(fa7.inputs);
    expect(same(exact.adjustment, cents(340_578n))).toBe(true);
    expect(fa7.expected.adjustment.amount).not.toBe(fa7.expected.requiredAllowance);
    expect(centsOf(fa7.expected.netReceivables) + centsOf(fa7.expected.requiredAllowance)).toBe(
      centsOf(fa7.expected.totalReceivables),
    );
  });

  it.each(Object.entries(fa7Contrasts))(
    "matches the %s contrast",
    (_name, { inputs, expected }) => {
      expect(calculateBadDebtAllowance(inputs)).toEqual(expected);
    },
  );

  it("provides more against a debit balance: 10,705.78 against −500.00", () => {
    const { debitBalance, reversal } = fa7Contrasts;
    expect(calculateBadDebtAllowance(debitBalance.inputs)).toMatchObject({
      adjustment: { direction: "provision", amount: "10705.78" },
    });
    expect(calculateBadDebtAllowance(reversal.inputs)).toMatchObject({
      adjustment: { direction: "reversal", amount: "1794.22" },
    });
  });

  it("rounds a loss half away from zero, once", () => {
    expect(only([bucket("0.10", "5.00")])).toMatchObject({
      buckets: [{ estimatedLoss: "0.01" }],
      requiredAllowance: "0.01",
    });
    expect(only([bucket("0.09", "5.00")])).toMatchObject({ buckets: [{ estimatedLoss: "0.00" }] });
  });
});

describe("FA-7 bucket counts and edges", () => {
  it("takes one bucket and eight, and accepts rates that fall with age", () => {
    expect(only([bucket("100.00", "10.00")])).toMatchObject({ requiredAllowance: "10.00" });
    const eight = Array.from({ length: 8 }, (_v, at) => bucket("100.00", String(8 - at)));
    expect(only(eight)).toMatchObject({ status: "value", requiredAllowance: "36.00" });
  });

  it("refuses no bucket and nine as buckets_out_of_range", () => {
    expect(only([])).toEqual({ status: "invalid", issues: [{ code: "buckets_out_of_range" }] });
    const nine = Array.from({ length: 9 }, () => bucket("1.00", "1.00"));
    expect(only(nine)).toEqual({ status: "invalid", issues: [{ code: "buckets_out_of_range" }] });
  });

  it("holds the largest values exactly", () => {
    const largest = Array.from({ length: 8 }, () => bucket("1000000000000.00", "100.00"));
    expect(only(largest, "-1000000000000.00")).toMatchObject({
      totalReceivables: "8000000000000.00",
      requiredAllowance: "8000000000000.00",
      adjustment: { direction: "provision", amount: "9000000000000.00" },
      netReceivables: "0.00",
      allowanceRatio: { status: "value", value: "100.00" },
    });
  });

  it("reports each broken field with its row", () => {
    expect(only([bucket("1.00", "1.00", " "), bucket("1.001", "101")], "x")).toEqual({
      status: "invalid",
      issues: [
        { row: 1, field: "label", code: "invalid_label" },
        { row: 2, field: "balance", code: "invalid_decimal" },
        { row: 2, field: "rate", code: "too_large" },
        { field: "existingAllowance", code: "invalid_decimal" },
      ],
    });
  });
});

// AUDIT-05 (D1152, FA7-1): the outbound text compares no amounts and reads the direction as given.
describe("FA-7 outbound instruction (AUDIT-05)", () => {
  it("names the required balance as the balance to hold and reads the adjustment as given", () => {
    const text = interpretInstruction(false, "badDebtAllowance");
    expect(text).toContain("`requiredAllowance` is the balance to hold");
    expect(text).toContain("take the direction only from `direction`");
    expect(text).toContain("do not say whether it equals `requiredAllowance`");
    expect(text).not.toContain("different figures");
    expect(text).not.toContain("A `reversal` is shown as a positive amount");
  });

  // AUDIT-10 (D1159, FA7-4): the ageing remark applies only when there are rates to compare.
  it("points out rates that do not rise with age only for two or more buckets", () => {
    const text = interpretInstruction(false, "badDebtAllowance");
    expect(text).toContain(
      "When there are two or more ageing buckets, rates that do not rise with age are valid but worth pointing out.",
    );
    expect(text).not.toContain("Rates that do");
  });
});

describe("S75 ⑤ signed fields (D1289)", () => {
  it("t2: a numeric field is signed exactly when its own rule accepts -1; the label never is", () => {
    for (const field of ["balance", "rate", "existingAllowance"] as const)
      expect(isBadDebtAllowanceSignedField(field), field).toBe(
        badDebtAllowanceFieldIssue(field, "-1") === undefined,
      );
    expect(isBadDebtAllowanceSignedField("label")).toBe(false);
  });
});
