import { describe, expect, it } from "vitest";
import { reconcileTax } from "../../src/domain/tax-reconciliation.ts";
import {
  settlementPlan,
  TAX_AMOUNT_OVERFLOW,
  TAX_PAYMENT_EXCEEDS,
  TAX_SETTLEMENT_TOO_LARGE,
  type TaxDetail,
  type TaxPositionEvent,
  type TaxSettlementResult,
  taxPosition,
} from "../../src/domain/tax-settlement.ts";

const INPUT = "1160";
const OUTPUT = "2150";
const SETTLEMENT = "2170";
/** Each amount is a safe integer; two of them together are not. */
const HUGE = 5_000_000_000_000_000;
const OVERFLOW = { ok: false, code: TAX_AMOUNT_OVERFLOW };
const NORTH = { region: "NORTH" };
const SOUTH = { region: "SOUTH" };

let entryCount = 0;

function detail(
  account: string,
  accountType: TaxDetail["accountType"],
  netMinor: number,
  dimensions: TaxDetail["dimensions"],
): TaxDetail {
  entryCount += 1;
  return { entryId: `E-${entryCount}`, lineNo: 1, account, accountType, dimensions, netMinor };
}

/** Output tax credited `amount`. */
const output = (amount: number, dimensions: TaxDetail["dimensions"] = NORTH) =>
  detail(OUTPUT, "LIABILITY", -amount, dimensions);

/** Input tax debited `amount`. */
const input = (amount: number, dimensions: TaxDetail["dimensions"] = NORTH) =>
  detail(INPUT, "ASSET", amount, dimensions);

function planned(result: TaxSettlementResult) {
  if (!result.ok) throw new Error(`expected a plan, got ${result.code}`);
  return result;
}

function lineTotals(result: TaxSettlementResult) {
  const { lines } = planned(result);
  const debit = lines.reduce((total, line) => total + line.debitMinor, 0);
  const credit = lines.reduce((total, line) => total + line.creditMinor, 0);
  return { debit, credit };
}

const statement = (sequence: number, taxPeriod: string, amountMinor: number): TaxPositionEvent => ({
  kind: "statement",
  sequence,
  taxPeriod,
  amountMinor,
});
const payment = (sequence: number, amountMinor: number): TaxPositionEvent => ({
  kind: "payment",
  sequence,
  amountMinor,
});

function position(...events: TaxPositionEvent[]) {
  const result = taxPosition(events);
  if (!result.ok) throw new Error(`expected a position, got ${result.code}`);
  return { payable: result.payableMinor, credits: result.credits };
}

describe("settlementPlan", () => {
  it("plan groups", () => {
    const details = [output(700), output(500), output(0, SOUTH), input(800)];
    const plan = planned(settlementPlan(details, SETTLEMENT));

    expect(
      plan.groups.map((group) => [group.account, group.netMinor, group.details.length]),
    ).toEqual([
      [INPUT, 800, 1],
      [OUTPUT, -1200, 2],
      [OUTPUT, 0, 1],
    ]);
    expect(plan.groups.map((group) => group.journalLineNo)).toEqual([1, 2, null]);
    expect(plan.lines).toEqual([
      { lineNo: 1, account: INPUT, dimensions: NORTH, debitMinor: 0, creditMinor: 800 },
      { lineNo: 2, account: OUTPUT, dimensions: NORTH, debitMinor: 1200, creditMinor: 0 },
      { lineNo: 3, account: SETTLEMENT, dimensions: {}, debitMinor: 0, creditMinor: 400 },
    ]);
    expect([plan.inputMinor, plan.outputMinor, plan.amountMinor]).toEqual([800, 1200, 400]);
    expect(lineTotals(plan)).toEqual({ debit: 1200, credit: 1200 });
  });

  it("plan zero", () => {
    const sameGroup = planned(settlementPlan([output(100), output(-100)], SETTLEMENT));
    expect(sameGroup.groups).toHaveLength(1);
    expect(sameGroup.groups[0]).toMatchObject({ netMinor: 0, journalLineNo: null });
    expect(sameGroup.groups[0]?.details).toHaveLength(2);
    expect(sameGroup.lines).toEqual([]);
    expect(sameGroup.amountMinor).toBe(0);

    const crossGroup = planned(settlementPlan([output(300), input(300)], SETTLEMENT));
    expect(crossGroup.amountMinor).toBe(0);
    expect(crossGroup.lines.map((line) => line.account)).toEqual([INPUT, OUTPUT]);
    expect(crossGroup.lines.every((line) => line.debitMinor + line.creditMinor > 0)).toBe(true);
  });

  it("plan too large", () => {
    const regions = (count: number, prefix: string, amount: number) =>
      Array.from({ length: count }, (_, index) => output(amount, { region: `${prefix}${index}` }));
    const zeroGroups = regions(600, "Z", 0);

    expect(settlementPlan([...regions(500, "R", 1), ...zeroGroups], SETTLEMENT)).toEqual({
      ok: false,
      code: TAX_SETTLEMENT_TOO_LARGE,
      lineCount: 501,
    });
    const fits = planned(settlementPlan([...regions(499, "R", 1), ...zeroGroups], SETTLEMENT));
    expect(fits.lines).toHaveLength(500);
    expect(fits.groups).toHaveLength(1099);
  });

  it("dimension key order", () => {
    const first = output(100, { region: "NORTH", project: "P1" });
    const second = output(50, { project: "P1", region: "NORTH" });
    const plan = planned(settlementPlan([first, second], SETTLEMENT));

    expect(plan.groups).toHaveLength(1);
    expect(plan.groups[0]?.netMinor).toBe(-150);
  });

  it("reports a group total beyond the safe range", () => {
    expect(settlementPlan([output(HUGE), output(HUGE)], SETTLEMENT)).toEqual(OVERFLOW);
  });
});

describe("taxPosition", () => {
  it("position example", () => {
    const july = [statement(1, "2026-07", 400)];
    const paid = [...july, payment(2, 400)];
    const august = [...paid, statement(3, "2026-08", -600)];
    const september = [...august, statement(4, "2026-09", 900)];
    const corrected = [...september, statement(5, "2026-08", 50)];

    expect(position(...july)).toEqual({ payable: 400, credits: [] });
    expect(position(...paid)).toEqual({ payable: 0, credits: [] });
    const augustCredit = [{ sequence: 3, taxPeriod: "2026-08", remainingMinor: 600 }];
    expect(position(...august)).toEqual({ payable: 0, credits: augustCredit });
    expect(position(...september)).toEqual({ payable: 300, credits: [] });
    expect(position(...corrected)).toEqual({ payable: 350, credits: [] });
    expect(position(...corrected.slice(0, -2))).toEqual({ payable: 0, credits: augustCredit });
  });

  it("carry forward fifo", () => {
    const result = position(
      statement(1, "2026-07", -100),
      statement(2, "2026-08", -200),
      statement(3, "2026-09", 250),
    );
    expect(result).toEqual({
      payable: 0,
      credits: [{ sequence: 2, taxPeriod: "2026-08", remainingMinor: 50 }],
    });
  });

  it("negative against payable", () => {
    const after = (amount: number) =>
      position(statement(1, "2026-07", 400), statement(2, "2026-08", amount));

    expect(after(-200)).toEqual({ payable: 200, credits: [] });
    expect(after(-400)).toEqual({ payable: 0, credits: [] });
    expect(after(-600)).toEqual({
      payable: 0,
      credits: [{ sequence: 2, taxPeriod: "2026-08", remainingMinor: 200 }],
    });
  });

  it("fifo by creation", () => {
    const result = position(
      statement(5, "2026-09", -100),
      statement(6, "2026-08", -100),
      statement(7, "2026-10", 150),
    );
    expect(result.credits).toEqual([{ sequence: 6, taxPeriod: "2026-08", remainingMinor: 50 }]);
  });

  it("rejects a payment above payable", () => {
    const events = [statement(1, "2026-07", 400), payment(2, 401)];
    expect(taxPosition(events)).toEqual({
      ok: false,
      code: TAX_PAYMENT_EXCEEDS,
      sequence: 2,
      payableMinor: 400,
    });
  });

  it("reports a payable beyond the safe range", () => {
    const events = [statement(1, "2026-07", HUGE), statement(2, "2026-08", HUGE)];
    expect(taxPosition(events)).toEqual(OVERFLOW);
  });
});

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
    expect(reconcileTax({ ...balances(), taxAccounts })).toEqual(OVERFLOW);
  });
});
