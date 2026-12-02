// FAMA-08 (D861): the stubbed API behind the budget page tests; every request is recorded and a
// PUT replaces the month like the server does (409 when the revision is stale).
import { vi } from "vitest";
import type { BudgetViewDto } from "@erp/core/contracts/management-accounting";
import { company, response } from "./trade-orders-fixtures.ts";

type Account = BudgetViewDto["accounts"][number];
const account = (
  code: string,
  name: string,
  category: Account["category"],
  group: Account["reportGroup"],
): Account => ({
  code,
  name,
  category,
  reportGroup: group,
});
export const accounts = [
  account("4000", "服务收入", "REVENUE", "sales"),
  account("5000", "租金费用", "EXPENSE", "operatingExpense"),
  account("5300", "水电费", "EXPENSE", "operatingExpense"),
];
const measure = (
  budget: string,
  actual: string,
  variance: string,
  rate: string | null,
  verdict: string,
) => ({ budget, actual, variance, rate, verdict });
/** MA-4 (task book §4): budget 4000 = 15,000.00, 5300 = 8,000.00 against FA-1's January. */
export const ma4Actual = {
  company: "DEFAULT",
  month: "2026-01",
  currency: "CNY",
  scale: 2,
  revision: 1,
  rows: [
    {
      ...accounts[0],
      budgetable: true,
      ...measure("15000.00", "13000.00", "-2000.00", "-13.33", "unfavourable"),
    },
    {
      ...accounts[2],
      budgetable: true,
      ...measure("8000.00", "8700.00", "700.00", "8.75", "unfavourable"),
    },
    {
      ...account("5100", "工资费用", "EXPENSE", "operatingExpense"),
      budgetable: false,
      ...measure("0.00", "500.00", "500.00", null, "unfavourable"),
    },
  ],
  totals: {
    revenue: measure("15000.00", "13000.00", "-2000.00", "-13.33", "unfavourable"),
    expense: measure("8000.00", "9200.00", "1200.00", "15.00", "unfavourable"),
    profit: measure("7000.00", "3800.00", "-3200.00", "-45.71", "unfavourable"),
  },
};
export const ma4Rows = [
  { account: "4000", amount: "15000.00" },
  { account: "5300", amount: "8000.00" },
];
export const ma4View = (month: string, revision: number, rows = ma4Rows): BudgetViewDto => ({
  company: "DEFAULT",
  month,
  revision,
  currency: "CNY",
  scale: 2,
  accounts,
  rows,
});

type Options = { conflict?: boolean; reject?: unknown; status?: unknown };

export function serveBudget(options: Options = {}) {
  let revision = 1;
  let rows = ma4Rows;
  const fetcher = vi.fn<typeof fetch>(async (path, init) => {
    const url = new URL(String(path), "http://localhost");
    if (url.pathname === "/api/v1/companies")
      return response({ items: [company], nextCursor: null });
    const month = url.searchParams.get("month") ?? "2026-01";
    if (url.pathname === "/api/v1/ma/budgets" && init?.method === "PUT") {
      const body = JSON.parse(String(init.body));
      if (options.reject) return response(options.reject, 400);
      if (options.conflict || body.revision !== revision) return response(conflict, 409);
      revision += 1;
      rows = body.rows;
      return response(ma4View(body.month, revision, rows));
    }
    if (url.pathname === "/api/v1/ma/budgets") return response(ma4View(month, revision, rows));
    if (url.pathname === "/api/v1/ma/budget-actual")
      return response({ ...ma4Actual, month, revision });
    if (url.pathname === "/api/v1/ai/status")
      return response(options.status ?? { provider: "demo", modes: ["interpret", "budget-draft"] });
    if (url.pathname === "/api/v1/ai/budget-draft")
      return response({
        status: "candidate",
        rows: [
          { account: "4000", amount: "14300.00" },
          { account: "5000", amount: "0.00" },
          { account: "5300", amount: "8700.00" },
        ],
        explanation: "演示候选",
      });
    if (url.pathname === "/api/v1/ai/interpret")
      return response({ status: "answer", text: "演示解读：MA-4" });
    return response({}, 404);
  });
  vi.stubGlobal("fetch", fetcher);
  return fetcher;
}

const requestId = "00000000-0000-4000-8000-000000000000";
const conflict = {
  code: "CONFLICT",
  messageKey: "api.error.conflict",
  params: {},
  fieldErrors: [{ path: "revision", messageKey: "api.error.budget.stale" }],
  requestId,
  retryable: false,
};
export const notBudgetAccount = {
  code: "INVALID_REQUEST",
  messageKey: "api.error.invalidInput",
  params: {},
  fieldErrors: [{ path: "rows.1.account", messageKey: "api.error.budget.not_budget_account" }],
  requestId,
  retryable: false,
};
export const puts = (fetcher: ReturnType<typeof serveBudget>) =>
  fetcher.mock.calls
    .filter(([, init]) => init?.method === "PUT")
    .map(([, init]) => JSON.parse(String(init?.body)));
