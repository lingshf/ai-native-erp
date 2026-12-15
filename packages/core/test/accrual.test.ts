// FG32-B (D1208, D1210) AC1, AC5b: each §2 field code and §3 account code, the two derived dates,
// and the capacity check both the confirm (2a) and the settle (a) use, with its reserve.
import { describe, expect, it } from "vitest";
import type { Account } from "@erp/core/domain";
import { ACCRUAL_PENDING_SHOWN, type AccrualRequest } from "@erp/core/contracts/accrual";
import { PENDING_ACCRUALS_LISTED } from "../src/application/accrual-period.ts";
import { reservedTurnover, turnoverFits } from "../src/application/accrual-capacity.ts";
import {
  accrualAccountIssues,
  accrualDateOf,
  accrualFieldIssues,
  reversalDateOf,
} from "../src/application/accrual-validate.ts";

const MAX = Number.MAX_SAFE_INTEGER;
const request = (changes: Partial<AccrualRequest> = {}): AccrualRequest => ({
  kind: "expense",
  name: "1月电费",
  basis: "电表读数",
  amountMinor: 120_000,
  period: "2026-01",
  balanceAccount: "2241",
  plAccount: "6610",
  ...changes,
});
const account = (code: string, changes: Partial<Account> = {}): Account => ({
  code,
  name: code,
  category: "LIABILITY",
  reportGroup: "otherLiabilities",
  normalSide: "CREDIT",
  purpose: "general",
  controlModule: null,
  contraOf: null,
  manualAllowed: true,
  active: true,
  revision: 1,
  builtin: false,
  ...changes,
});
const electricity = account("6610", {
  category: "EXPENSE",
  reportGroup: "operatingExpense",
  normalSide: "DEBIT",
});
const accounts = (...list: Account[]) => new Map(list.map((item) => [item.code, item]));
const balanceIssue = (balance: Account) =>
  accrualAccountIssues("expense", request(), accounts(balance, electricity));

describe("§2 fields (AC1)", () => {
  it("passes a whole request and reports every broken field at once", () => {
    expect(accrualFieldIssues(request())).toEqual([]);
    expect(
      accrualFieldIssues(
        request({ kind: null, name: " ", basis: "", amountMinor: 0, period: "2026-13" }),
      ).map((issue) => issue.code),
    ).toEqual(["kind", "name", "basis", "amount", "period"]);
  });

  it("bounds name and basis by length after trimming, and the amount to safe whole cents", () => {
    const codes = (changes: Partial<AccrualRequest>) =>
      accrualFieldIssues(request(changes)).map((issue) => issue.code);
    expect(codes({ name: "x".repeat(80) })).toEqual([]);
    expect(codes({ name: "x".repeat(81) })).toEqual(["name"]);
    expect(codes({ basis: "x".repeat(201) })).toEqual(["basis"]);
    expect(codes({ amountMinor: 1.5 })).toEqual(["amount"]);
    expect(codes({ amountMinor: MAX + 1 })).toEqual(["amount"]);
  });
});

describe("§3 accounts (AC1)", () => {
  it("names each of the six account codes on the side that breaks it", () => {
    expect(balanceIssue(account("2241"))).toEqual([]);
    expect(accrualAccountIssues("expense", request(), accounts(electricity))).toEqual([
      { path: "balanceAccount", code: "account_missing" },
    ]);
    expect(balanceIssue(account("2241", { active: false }))[0]?.code).toBe("account_inactive");
    expect(balanceIssue(account("2241", { manualAllowed: false }))[0]?.code).toBe("account_manual");
    expect(balanceIssue(account("2241", { controlModule: "AP" }))[0]?.code).toBe("account_control");
    expect(balanceIssue(account("2241", { reportGroup: "taxLiabilities" }))[0]?.code).toBe(
      "account_kind",
    );
    expect(
      accrualAccountIssues("expense", request({ plAccount: "2241" }), accounts(account("2241"))),
    ).toEqual([{ path: "plAccount", code: "account_duplicate" }]);
  });

  it("checks a revenue accrual against receivable and revenue groups", () => {
    const receivable = account("1132", { category: "ASSET", reportGroup: "otherAssets" });
    const income = account("6111", { category: "REVENUE", reportGroup: "otherRevenue" });
    const revenue = request({ kind: "revenue", balanceAccount: "1132", plAccount: "6111" });
    expect(accrualAccountIssues("revenue", revenue, accounts(receivable, income))).toEqual([]);
    expect(accrualAccountIssues("revenue", revenue, accounts(receivable, electricity))).toEqual([
      { path: "plAccount", code: "account_missing" },
    ]);
  });
});

it("lists as many pending accruals on a close as the contract allows (D1209 ①)", () => {
  expect(PENDING_ACCRUALS_LISTED).toBe(ACCRUAL_PENDING_SHOWN);
});

describe("§2 dates", () => {
  it("dates A on M's last day and R on M+1's first, across February and the year end", () => {
    expect([accrualDateOf("2026-02"), reversalDateOf("2026-02")]).toEqual([
      "2026-02-28",
      "2026-03-01",
    ]);
    expect(accrualDateOf("2028-02")).toBe("2028-02-29");
    expect([accrualDateOf("2026-12"), reversalDateOf("2026-12")]).toEqual([
      "2026-12-31",
      "2027-01-01",
    ]);
  });
});

describe("§4 capacity (AC5b, D1210)", () => {
  it("fits exactly at MAX and refuses one cent more, counting the reserve", () => {
    const t0 = 100_000;
    const a = Math.floor((MAX - t0) / 2);
    expect(turnoverFits(t0, 0, 2 * a)).toBe(true);
    expect(turnoverFits(t0, 0, 2 * (a + 1))).toBe(false);
    expect(turnoverFits(MAX - 250, 100, 150)).toBe(true);
    expect(turnoverFits(MAX - 250, 100, 151)).toBe(false);
  });

  it("an R or V needs only its own amount once its own reserve is excluded", () => {
    expect(turnoverFits(MAX - 150, 0, 100)).toBe(true);
    expect(turnoverFits(MAX - 150, 100, 100)).toBe(false);
  });

  it("adds every pending reserve but the excluded accrual's to the turnover", async () => {
    const asked: (string | null)[] = [];
    const repo = {
      journalTurnover: async () => 1_000,
      accrualReserve: async (_company: string, excluded: string | null) => {
        asked.push(excluded);
        return excluded === null ? 300 : 200;
      },
      pendingAccrualsDue: async () => ({ items: [], count: 0 }),
    };
    expect(await reservedTurnover(repo, "A", null)).toBe(1_300);
    expect(await reservedTurnover(repo, "A", "entry-a")).toBe(1_200);
    expect(asked).toEqual([null, "entry-a"]);
  });
});
