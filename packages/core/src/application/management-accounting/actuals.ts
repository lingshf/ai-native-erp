// FAMA-03 (D857): the month's actual CVP inputs for one product, read from the books. Volume and
// revenue are the product's net AR sales (invoices less credits and cancellations), the variable
// cost is its net cost of issues, and the fixed cost is the chosen expense accounts' net debits.
import {
  DomainError,
  checkedAccountCode,
  checkedCode,
  checkedTeachingMonth,
  formatMicros,
} from "@erp/core/domain";
import type { MasterDataStore } from "../master-data.ts";
import { decimalRatio, type CvpIssue } from "./cvp.ts";

/** One product's net AR sales and cost in a month, in accounting-currency minor units. */
export interface CvpSalesTotals {
  readonly volumeMicros: bigint;
  readonly revenueMinor: bigint;
  readonly costMinor: bigint;
  /** True when any of the month's AR sales of the product is not in `currency`. */
  readonly foreign: boolean;
}
export interface ManagementAccountingRepository {
  cvpSales(
    company: string,
    month: string,
    product: string,
    currency: string,
  ): Promise<CvpSalesTotals>;
}
export interface CvpActualsRequest {
  readonly company: string;
  readonly month: string;
  readonly product: string;
  readonly expenseAccounts: readonly string[];
}
export type CvpActuals =
  | {
      readonly status: "result";
      readonly currency: string;
      readonly volume: string;
      readonly revenue: string;
      readonly cost: string;
      readonly price: string;
      readonly unitVariableCost: string;
      readonly fixedCost: string;
    }
  | { readonly status: "invalid"; readonly issues: readonly CvpIssue[] };

const MICROS = 1_000_000n;
const maxAccounts = 50;
/** An exact decimal without trailing zeros. */
const exact = (numerator: bigint, denominator: bigint, places: number) =>
  decimalRatio(numerator, denominator, places)
    .replace(/(\.\d*?)0+$/u, "$1")
    .replace(/\.$/u, "");
const invalid = (issues: CvpIssue[]): CvpActuals => ({ status: "invalid", issues });

function checkedRequest(request: CvpActualsRequest) {
  checkedCode(request.company);
  checkedTeachingMonth(request.month);
  checkedCode(request.product);
  if (!Array.isArray(request.expenseAccounts) || request.expenseAccounts.length > maxAccounts)
    throw new DomainError("INVALID_INPUT");
  request.expenseAccounts.forEach(checkedAccountCode);
}

export class ManagementAccountingService {
  private readonly store: MasterDataStore;
  constructor(store: MasterDataStore) {
    this.store = store;
  }
  /** Reads only; a product, company or period that does not exist is NOT_FOUND. */
  actuals(request: CvpActualsRequest): Promise<CvpActuals> {
    checkedRequest(request);
    const { company, month, product, expenseAccounts } = request;
    return this.store.read(async (repo) => {
      const owner = await repo.company(company);
      if (
        !owner ||
        !(await repo.period(company, month)) ||
        !(await repo.tradeConfig(company, "tradeProduct", product))
      )
        throw new DomainError("NOT_FOUND");
      const accounts = await repo.accountsByCodes(company, expenseAccounts);
      const issues = expenseAccounts.flatMap((code, index) => {
        const account = accounts.find((row) => row.code === code);
        if (account?.category === "EXPENSE" && expenseAccounts.indexOf(code) === index) return [];
        return [{ path: ["expenseAccounts", index], code: "not_expense_account" }];
      });
      if (issues.length) return invalid(issues);
      const sales = await repo.cvpSales(company, month, product, owner.currency);
      if (sales.foreign) return invalid([{ path: ["product"], code: "foreign_currency_sales" }]);
      if (sales.volumeMicros <= 0n) return invalid([{ path: ["product"], code: "no_sales" }]);
      const rows = await repo.reportBalances(company, month, "adjusted");
      const fixedMinor = rows
        .filter((row) => expenseAccounts.includes(row.code))
        .reduce((sum, row) => sum + BigInt(row.debit) - BigInt(row.credit), 0n);
      const unit = 10n ** BigInt(owner.scale);
      const perUnit = (minor: bigint) => exact(minor * MICROS, sales.volumeMicros * unit, 6);
      return {
        status: "result",
        currency: owner.currency,
        volume: formatMicros(sales.volumeMicros),
        revenue: decimalRatio(sales.revenueMinor, unit, owner.scale),
        cost: decimalRatio(sales.costMinor, unit, owner.scale),
        price: perUnit(sales.revenueMinor),
        unitVariableCost: perUnit(sales.costMinor),
        fixedCost: decimalRatio(fixedMinor, unit, owner.scale),
      };
    });
  }
}
