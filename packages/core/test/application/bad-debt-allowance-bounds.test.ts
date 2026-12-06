// FAMA-18 (D944 ③) unit layer of the three-layer bounds: each field's last accepted value (N)
// and first refused value (N+1). The component and HTTP layers assert the same table.
import { describe, expect, it } from "vitest";
import {
  badDebtAllowanceFieldIssue,
  badDebtAllowanceInputSchema,
  calculateBadDebtAllowance,
} from "@erp/core/contracts/bad-debt-allowance";
import { fa7BadDebtAllowance as fa7 } from "@erp/core/textbook";

const badDebtBounds = [
  ["balance", "1000000000000.00", "1000000000000.01", "too_large"],
  ["balance", "0", "-0.01", "invalid_decimal"],
  ["balance", "12.25", "12.255", "invalid_decimal"],
  ["rate", "100.00", "100.01", "too_large"],
  ["rate", "0", "-0.01", "invalid_decimal"],
  ["rate", "0.01", "0.001", "invalid_decimal"],
  ["existingAllowance", "-1000000000000.00", "-1000000000000.01", "too_large"],
  ["existingAllowance", "1000000000000", "1000000000000.01", "too_large"],
  // 39 code points but 41 UTF-16 units: only a count of units refuses it.
  ["label", `${"天".repeat(38)}😀`, `${"天".repeat(39)}😀`, "invalid_label"],
] as const;

const withField = (field: (typeof badDebtBounds)[number][0], value: string) =>
  field === "existingAllowance"
    ? { ...fa7.inputs, existingAllowance: value }
    : { ...fa7.inputs, buckets: [{ ...fa7.inputs.buckets[0], label: "未逾期", [field]: value }] };

describe("FA-7 field bounds (unit layer)", () => {
  it.each(badDebtBounds)("%s accepts %s and refuses %s", (field, last, first, code) => {
    expect(badDebtAllowanceFieldIssue(field, last)).toBeUndefined();
    expect(badDebtAllowanceFieldIssue(field, first)).toBe(code);
    expect(calculateBadDebtAllowance(withField(field, last))).toMatchObject({ status: "value" });
    const row = field === "existingAllowance" ? {} : { row: 1 };
    expect(calculateBadDebtAllowance(withField(field, first))).toEqual({
      status: "invalid",
      issues: [{ ...row, field, code }],
    });
    expect(badDebtAllowanceInputSchema.safeParse(withField(field, first)).success).toBe(false);
  });

  it.each(["", " 1", "1e3", "+1", "01", "1,000"])("refuses %j as a decimal", (text) => {
    expect(badDebtAllowanceFieldIssue("balance", text)).toBe("invalid_decimal");
  });

  it("keeps spaces in a name of 40 units and refuses 41 or a blank one", () => {
    expect(badDebtAllowanceFieldIssue("label", " 逾期".padEnd(40, "天"))).toBeUndefined();
    expect(badDebtAllowanceFieldIssue("label", "a".repeat(41))).toBe("invalid_label");
    expect(badDebtAllowanceFieldIssue("label", "   ")).toBe("invalid_label");
  });

  it("refuses a sent result and any other extra field", () => {
    for (const extra of [{ result: fa7.expected }, { note: "x" }])
      expect(badDebtAllowanceInputSchema.safeParse({ ...fa7.inputs, ...extra }).success).toBe(
        false,
      );
    const extraInBucket = { ...fa7.inputs, buckets: [{ ...fa7.inputs.buckets[0], note: "x" }] };
    expect(badDebtAllowanceInputSchema.safeParse(extraInBucket).success).toBe(false);
  });

  it("leaves the 1..8 bucket count to the calculation, up to 16 sent", () => {
    const sent = (count: number) => ({
      ...fa7.inputs,
      buckets: Array.from({ length: count }, () => fa7.inputs.buckets[0]),
    });
    for (const count of [0, 9, 16])
      expect(badDebtAllowanceInputSchema.safeParse(sent(count)).success).toBe(true);
    expect(badDebtAllowanceInputSchema.safeParse(sent(17)).success).toBe(false);
    expect(calculateBadDebtAllowance(sent(9))).toMatchObject({ status: "invalid" });
  });
});
