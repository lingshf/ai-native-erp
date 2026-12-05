// FAMA-16 (D935) unit layer of the three-layer bounds: each field's N passes and N+1 is named by
// the calculation, through the same field function the page and the request schema call.
import { describe, expect, it } from "vitest";
import {
  BANK_RECONCILIATION_SENT_MEMO_ISSUE,
  bankReconciliationFieldIssue,
  bankReconciliationInputSchema,
  calculateBankReconciliation,
  type BankReconciliationInputs,
} from "@erp/core/contracts/bank-reconciliation";
import { fa6BankReconciliation as fa6 } from "@erp/core/textbook";

const at40 = "一".repeat(40);
/** 40 code points of which one is outside the BMP (two UTF-16 units). */
const astral40 = `𠀀${"一".repeat(39)}`;
const padded40 = ` ${"一".repeat(38)} `;
const bankReconciliationMemoBounds = {
  valid: [at40, astral40, padded40, "x"],
  invalid: [`${at40}一`, `${astral40}一`, ` ${at40}`, "   ", ""],
};
const bankReconciliationBalanceBounds = {
  valid: ["1000000000000", "1000000000000.00", "-1000000000000", "0.12", "-0.01"],
  invalid: ["1000000000000.01", "-1000000000000.01", "0.123", "1e3", "", " 1"],
};
const bankReconciliationAmountBounds = {
  valid: ["0.01", "1000000000000", "12.5"],
  invalid: ["0", "0.00", "-1", "1000000000000.01", "0.001"],
};

const withMemo = (memo: string): BankReconciliationInputs => ({
  ...fa6.inputs,
  depositsInTransit: [{ memo, amount: "8000.00" }],
});
const withAmount = (amount: string): BankReconciliationInputs => ({
  ...fa6.inputs,
  outstandingPayments: [fa6.inputs.outstandingPayments[0]!, { memo: "No.102", amount }],
});

describe("bank reconciliation field bounds", () => {
  it.each(bankReconciliationMemoBounds.valid)("takes the memo %j", (memo) => {
    expect(calculateBankReconciliation(withMemo(memo)).status).toBe("value");
  });

  it.each(bankReconciliationMemoBounds.invalid)("names the memo %j", (memo) => {
    expect(calculateBankReconciliation(withMemo(memo))).toEqual({
      status: "invalid",
      issues: [{ table: "depositsInTransit", row: 1, field: "memo", code: "invalid_memo" }],
    });
  });

  it.each(bankReconciliationBalanceBounds.valid)("takes the balance %j", (balance) => {
    expect(bankReconciliationFieldIssue("bookBalance", balance)).toBeUndefined();
    expect(calculateBankReconciliation({ ...fa6.inputs, bankBalance: balance }).status).toBe(
      "value",
    );
  });

  it.each(bankReconciliationBalanceBounds.invalid)("names the balance %j", (balance) => {
    const result = calculateBankReconciliation({ ...fa6.inputs, bankBalance: balance });
    expect(result).toMatchObject({ status: "invalid", issues: [{ field: "bankBalance" }] });
  });

  it.each(bankReconciliationAmountBounds.valid)("takes the amount %j", (amount) => {
    expect(calculateBankReconciliation(withAmount(amount)).status).toBe("value");
  });

  it.each(bankReconciliationAmountBounds.invalid)("names the amount %j", (amount) => {
    expect(calculateBankReconciliation(withAmount(amount))).toMatchObject({
      status: "invalid",
      issues: [{ table: "outstandingPayments", row: 2, field: "amount" }],
    });
  });

  it("tells a value over the limit from a malformed one and from zero", () => {
    expect(bankReconciliationFieldIssue("bankBalance", "1000000000000.01")).toBe("too_large");
    expect(bankReconciliationFieldIssue("bankBalance", "0.123")).toBe("invalid_decimal");
    expect(bankReconciliationFieldIssue("amount", "0.00")).toBe("not_positive");
    expect(bankReconciliationFieldIssue("amount", "-1")).toBe("invalid_decimal");
  });
});

/** The messages the request schema gives for the one memo in `depositsInTransit`. */
const sentMemoMessages = (memo: string) =>
  (bankReconciliationInputSchema.safeParse(withMemo(memo)).error?.issues ?? []).map(
    ({ path, message }) => ({ path, message }),
  );
const memoPath = ["depositsInTransit", 0, "memo"];

const transport = { path: memoPath, message: BANK_RECONCILIATION_SENT_MEMO_ISSUE };
const business = { path: memoPath, message: "invalid_memo" };

describe("bank reconciliation memo transport cap (D940 ②)", () => {
  it("counts UTF-16 units: 160 outside the BMP pass the cap, 161 (81 code points) do not", () => {
    const astral80 = "𠀀".repeat(80);
    expect(astral80.length).toBe(160);
    expect(sentMemoMessages(astral80)).toEqual([business]);
    const astral81 = `${astral80}a`;
    expect([astral81.length, Array.from(astral81).length]).toEqual([161, 81]);
    expect(sentMemoMessages(astral81)).toContainEqual(transport);
  });

  it("holds the same cap inside the BMP, where units and code points agree", () => {
    expect(sentMemoMessages("存".repeat(160))).toEqual([business]);
    expect(sentMemoMessages("存".repeat(161))).toContainEqual(transport);
  });
});
