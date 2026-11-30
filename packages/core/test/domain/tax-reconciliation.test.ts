import { describe, expect, it } from "vitest";
import { reconcileTax } from "../../src/domain/tax-reconciliation.ts";
import { TAX_AMOUNT_OVERFLOW } from "../../src/domain/tax-settlement.ts";

const INPUT = "1160";
const OUTPUT = "2150";
const SETTLEMENT = "2170";
/** A safe integer whose doubled difference is not. */
const HUGE = 5_000_000_000_000_000;
describe("reconcileTax", () => {
  function balances(inputGlMinor = 120, payableMinor = 350) {
    return {
      taxAccounts: [
        { account: INPUT, glMinor: inputGlMinor, unclaimedMinor: 100, otherMinor: 20 },
        { account: OUTPUT, glMinor: -300, unclaimedMinor: -300, otherMinor: 0 },
      ],
      settlementAccounts: [
        {
          account: SETTLEMENT,
          glMinor: 350,
          statementsMinor: 750,
          paymentsMinor: 400,
          otherMinor: 0,
        },
      ],
      position: {
        current: { payableMinor, credits: [] },
        statementsMinor: 750,
        paymentsMinor: 400,
      },
    };
  }
  function differences(result: ReturnType<typeof reconcileTax>) {
    if (!result.ok) throw new Error(`expected a reconciliation, got ${result.code}`);
    return result.accounts.map((row) => [row.account, row.differenceMinor]);
  }

  it("reconcile", () => {
    const agreeing = reconcileTax(balances());
    expect(differences(agreeing)).toEqual([
      [INPUT, 0],
      [OUTPUT, 0],
      [SETTLEMENT, 0],
    ]);
    expect(agreeing).toMatchObject({
      positionDifferenceMinor: 0,
      positionHolds: true,
      balanced: true,
    });

    const unexplained = reconcileTax(balances(160));
    expect(differences(unexplained)).toEqual([
      [INPUT, 40],
      [OUTPUT, 0],
      [SETTLEMENT, 0],
    ]);
    expect(unexplained).toMatchObject({ positionHolds: true, balanced: false });

    const brokenPosition = reconcileTax(balances(120, 300));
    expect(brokenPosition).toMatchObject({
      positionDifferenceMinor: -50,
      positionHolds: false,
      balanced: false,
    });
  });

  it("reports a difference beyond the safe range", () => {
    const taxAccounts = [{ account: INPUT, glMinor: HUGE, unclaimedMinor: -HUGE, otherMinor: 0 }];
    expect(reconcileTax({ ...balances(), taxAccounts })).toEqual({
      ok: false,
      code: TAX_AMOUNT_OVERFLOW,
    });
  });
});
