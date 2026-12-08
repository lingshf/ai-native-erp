// GL-COST-01 test fixtures: six role accounts that pass every §3 rule, and their codes.
import type { Account } from "@erp/core/domain";
import {
  type CostingAccounts,
  type CostingRole,
  costingRoles,
} from "@erp/core/contracts/costing-posting";

export const account = (code: string, patch: Partial<Account> = {}): Account => ({
  code,
  name: code,
  category: "ASSET",
  reportGroup: "inventory",
  normalSide: "DEBIT",
  purpose: "general",
  controlModule: null,
  contraOf: null,
  manualAllowed: true,
  active: true,
  revision: 1,
  builtin: false,
  ...patch,
});
export const chart: Readonly<Record<CostingRole, Account>> = {
  workInProcess: account("1410"),
  finishedGoods: account("1420"),
  costOfGoodsSold: account("5401", { category: "EXPENSE", reportGroup: "costOfSales" }),
  rawMaterials: account("1403"),
  labour: account("2211", {
    category: "LIABILITY",
    reportGroup: "payables",
    normalSide: "CREDIT",
  }),
  overhead: account("5101", { reportGroup: "inventory", purpose: "clearing" }),
};
export const codes = Object.fromEntries(
  costingRoles.map((role) => [role, chart[role].code]),
) as unknown as CostingAccounts;
export const found = new Map(costingRoles.map((role) => [chart[role].code, chart[role]]));
