// FG32-B §9 (D1209 ①): a close preview listing pending accruals keeps [确认结账] off and links
// each accrual to its detail, where its reversal is generated.
import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import { buildReports, defaultAccounts, withCashFlow } from "@erp/core/domain";
import { App } from "../src/App.tsx";

afterEach(() => {
  cleanup();
  window.history.replaceState(null, "", "/");
  vi.unstubAllGlobals();
});

const company = {
  code: "DEFAULT",
  name: "Synthetic",
  currency: "CNY",
  scale: 2,
  year: 2026,
  closeMode: "annual" as const,
  revision: 1,
};
const accrualId = "7b6a5c4d-3e2f-4a1b-9c8d-7e6f5a4b3c2d";

function closePreview(body: Record<string, unknown>) {
  return {
    ...body,
    month: "2026-12",
    fingerprint: "a".repeat(64),
    action: "close",
    snapshot: { watermark: 1, accountRevision: 8 },
    date: "2026-12-31",
    netProfit: 0,
    blockers: [],
    lines: [],
    pendingAccruals: [
      {
        id: accrualId,
        name: "Utilities December",
        period: "2026-11",
        accrualEntryId: "entry-a",
        reversalDate: "2026-12-01",
      },
    ],
    pendingAccrualCount: 3,
  };
}

function reports(month: string) {
  const rows = defaultAccounts().map((account) => ({
    ...account,
    opening: 0,
    debit: 0,
    credit: 0,
    closing: 0,
    yearNet: 0,
  }));
  return {
    ...withCashFlow(buildReports(company, month, "adjusted", rows), rows, [], {
      stage: "adjusted",
      rows,
    }),
    watermark: 1,
    accountRevision: 8,
  };
}

it("keeps the close off while accruals await reversal and links each one", async () => {
  window.history.replaceState(null, "", "/#/ledger-reports?company=DEFAULT&month=2026-12");
  const reply = (value: unknown) => new Response(JSON.stringify(value));
  const fetchMock = vi.fn<typeof fetch>().mockImplementation(async (path, options) => {
    const url = new URL(String(path), "http://localhost");
    if (url.pathname === "/api/v1/companies") return reply({ items: [company], nextCursor: null });
    if (url.pathname === "/api/v1/periods")
      return reply({
        items: [{ month: "2026-12", status: "open", revision: 1 }],
        nextCursor: null,
      });
    if (url.pathname.endsWith("/close-preview"))
      return reply(closePreview(JSON.parse(String(options?.body))));
    if (url.pathname.startsWith("/api/v1/reports/"))
      return reply(reports(url.searchParams.get("month") ?? "2026-12"));
    throw new Error(`Unexpected ${url}`);
  });
  vi.stubGlobal("fetch", fetchMock);
  render(<App />);
  await screen.findByRole("table", { name: "报表类别" });
  fireEvent.click(screen.getByRole("link", { name: "期末结账" }));
  fireEvent.click(await screen.findByRole("button", { name: "预览结账" }));
  const alert = await screen.findByText("以下应计待冲回，生成冲回或作废后才能关闭：");
  const pending = within(alert.closest("[role=alert]") as HTMLElement);
  expect(pending.getByText(/Utilities December（2026-11，冲回日 2026-12-01）/u)).toBeTruthy();
  expect(pending.getByText("共 3 笔")).toBeTruthy();
  const link = pending.getByRole("link", { name: "生成冲回" });
  expect(link.getAttribute("href")).toBe(
    `#/deferral-schedules/accruals/${accrualId}?company=DEFAULT`,
  );
  const confirm = screen.getByRole("button", { name: "确认结账" }) as HTMLButtonElement;
  expect(confirm.disabled).toBe(true);
  fireEvent.click(confirm);
  expect(fetchMock.mock.calls.some(([path]) => String(path).endsWith("/close"))).toBe(false);
});
