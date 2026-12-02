// FAMA-03 (D857): the stubbed API behind the cost-volume-profit page tests; every request is recorded.
import { vi } from "vitest";
import type { AccountDto } from "@erp/core/contracts";
import { ma1Cvp } from "@erp/core/textbook";
import { preferenceStorageKey } from "../src/ui/preferences.ts";
import { company, response, stockProduct } from "./trade-orders-fixtures.ts";

export const expense: AccountDto = {
  code: "6601",
  name: "Wages",
  category: "EXPENSE",
  reportGroup: "otherExpense",
  normalSide: "DEBIT",
  purpose: "general",
  controlModule: null,
  contraOf: null,
  manualAllowed: true,
  active: true,
  revision: 1,
  builtin: false,
};
export const cash: AccountDto = { ...expense, code: "1002", name: "Cash", category: "ASSET" };
export const period = (month: string) => ({ month, status: "open", revision: 1, modules: [] });
export const noBreakEven = {
  status: "invalid",
  issues: [{ path: ["unitVariableCost"], code: "contribution_not_positive" }],
};
const actuals = {
  status: "result",
  currency: "CNY",
  volume: "800",
  revenue: "48000.00",
  cost: "28800.00",
  price: "60",
  unitVariableCost: "36",
  fixedCost: "12000.00",
};

/** Each option list as pages; like the API, a cursor is the key of its page's last item. */
export type Pages = Record<
  "/api/v1/periods" | "/api/v1/trade/tradeProduct" | "/api/v1/accounts",
  unknown[][]
>;
const onePage: Pages = {
  "/api/v1/periods": [[period("2026-01"), period("2026-02")]],
  "/api/v1/trade/tradeProduct": [[stockProduct]],
  "/api/v1/accounts": [[cash, expense]],
};

export function serve(
  calculated: unknown = { status: "result", ...ma1Cvp.expected },
  pages = onePage,
  failOnce = new Set<string>(),
) {
  const fetcher = vi.fn<typeof fetch>(async (path) => {
    const url = new URL(String(path), "http://localhost");
    if (url.pathname === "/api/v1/companies")
      return response({ items: [company], nextCursor: null });
    const list = pages[url.pathname as keyof Pages];
    if (list) {
      const keyOf = (page: unknown[] | undefined) => {
        const last = page?.at(-1) as { month?: string; code?: string } | undefined;
        return last?.month ?? last?.code ?? null;
      };
      const cursor = url.searchParams.get("cursor");
      if (failOnce.delete(`${url.pathname}@${cursor}`)) return response({}, 500);
      const index = cursor ? list.findIndex((page) => keyOf(page) === cursor) + 1 : 0;
      const nextCursor = index + 1 < list.length ? keyOf(list[index]) : null;
      return response({ items: list[index], nextCursor });
    }
    if (url.pathname === "/api/v1/ma/cvp") return response(calculated);
    if (url.pathname === "/api/v1/ma/cvp/actuals") return response(actuals);
    if (url.pathname === "/api/v1/ai/status")
      return response({ provider: "demo", modes: ["draft", "explain", "intent", "interpret"] });
    if (url.pathname === "/api/v1/ai/interpret")
      return response({ status: "answer", text: "演示解读：MA-1" });
    return response({}, 404);
  });
  vi.stubGlobal("fetch", fetcher);
  return fetcher;
}
export const bodies = (fetcher: ReturnType<typeof serve>, path: string) =>
  fetcher.mock.calls
    .filter(([url, init]) => String(url) === path && init?.method === "POST")
    .map(([, init]) => JSON.parse(String(init?.body)));
export const prefer = (language: "zh" | "en", teaching: boolean) =>
  window.localStorage.setItem(
    preferenceStorageKey,
    JSON.stringify({ language, theme: "red", teaching }),
  );
