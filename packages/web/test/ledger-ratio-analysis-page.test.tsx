// FAMA-14 (D922 ⑩) AC3, page level: FA-5's catalogue link opens the ledger reports on the ratios
// view of its month (FAMA-16, D936, as FA-3 and FA-4 open the cash flow view) while the other 9 links stay as they were; the view is the last option of the view list;
// at the post-closing stage its button moves the page to the adjusted stage and shows the ratios.
import { cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import { buildReports, withCashFlow, type ReportRow } from "@erp/core/domain";
import { fa5RatioAnalysis as fa5, textbookCatalogue } from "@erp/core/textbook";
import { App } from "../src/App.tsx";
import { json, serve } from "./companies-stub.ts";
import { companyZh } from "../src/ui/company-labels.ts";

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  window.history.replaceState(null, "", "/");
});

const hosts = [
  { company: "TB04", samples: ["FA-37"], legacy: false },
  { company: "TB03", samples: ["MA-3"], legacy: false },
  { company: "TB02", samples: ["FA-2", "FA-5"], legacy: false },
  { company: "TB01", samples: ["FA-1", "FA-3", "MA-4", "FA-4"], legacy: false },
];
/** The 9 links of e975f01 that FAMA-16 leaves as they were, written out verbatim. */
const unchanged = {
  "FA-1": "#/journals?company=TB01",
  "FA-2": "#/trade-reports?company=TB02",
  "MA-1": "#/management/cvp?company=TB01&sample=MA-1",
  "MA-2": "#/management/variance?company=TB01&sample=MA-2",
  "MA-3": "#/management/segments?company=TB03",
  "MA-4": "#/management/budget?company=TB01",
  "MA-5": "#/management/flexible-budget?company=TB01&sample=MA-5",
  "MA-6": "#/management/capital-budgeting?company=TB01&sample=MA-6",
  "MA-7": "#/management/activity-costing?company=TB01&sample=MA-7",
};
/**
 * FAMA-16 (D936): FA-3..FA-5 open their view of January directly; FA-6, MA-8, FA-7, MA-9, FA-8,
 * MA-10, FA-9, MA-11, MA-12, FA-10, MA-13 (FAMA-26, D1007), MA-14 (FAMA-27, D1017), FA-11
 * (FAMA-28, D1025), MA-15 (FAMA-29, D1031), FA-12 (FAMA-30, D1042), FA-13 (FAMA-31, D1046),
 * FA-14 (FAMA-32, D1047), FA-15 (FAMA-33, D1055), FA-16 (FAMA-34, D1059), FA-17 (FAMA-35, D1068)
 * FA-18 (FAMA-36, D1070), FA-19 (FAMA-37, D1077), FA-20 (FAMA-38, D1086), MA-16 (FAMA-39, D1090),
 * FA-21 (FAMA-41, D1103), MA-17 (FAMA-42, D1120), FA-22 (FAMA-43, D1129), MA-18 (FAMA-44, D1130),
 * FA-23 (FAMA-46, D1135), MA-19 (FAMA-47, D1136), FA-24 (FAMA-48, D1141), MA-20 (FAMA-49, D1142)
 * FA-25 (FAMA-50, D1149), MA-21 (FAMA-51, D1166), MA-22 (FAMA-53, D1174), FA-26 (FAMA-52, D1173), FA-27 (FAMA-54, D1183), FA-28 (FAMA-55, D1192) and MA-23 (FAMA-56, D1195) are new: 9 links stay unchanged and every other catalogue sample gets a new one.
 */
const changed = {
  "FA-3": "#/ledger-reports?company=TB01&view=cash-flow&month=2026-01",
  "FA-4": "#/ledger-reports?company=TB01&view=cash-flow&month=2026-01",
  "FA-5": "#/ledger-reports?company=TB02&view=ratios&month=2026-01",
  "FA-6": "#/bank-reconciliation?company=TB01&sample=FA-6",
  "MA-8": "#/management/process-costing?company=TB01&sample=MA-8",
  "FA-7": "#/bad-debt-allowance?company=TB01&sample=FA-7",
  "MA-9": "#/management/special-order?company=TB01&sample=MA-9",
  "FA-8": "#/inventory-costing?company=TB01&sample=FA-8",
  "MA-10": "#/management/make-or-buy?company=TB01&sample=MA-10",
  "FA-9": "#/inventory-write-down?company=TB01&sample=FA-9",
  "MA-11": "#/management/keep-or-drop?company=TB01&sample=MA-11",
  "MA-12": "#/management/product-mix?company=TB01&sample=MA-12",
  "FA-10": "#/profit-appropriation?company=TB01&sample=FA-10",
  "MA-13": "#/management/investment-center?company=TB01&sample=MA-13",
  "MA-14": "#/management/transfer-pricing?company=TB01&sample=MA-14",
  "FA-11": "#/deferred-tax?company=TB01&sample=FA-11",
  "MA-15": "#/management/job-costing?company=TB01&sample=MA-15",
  "FA-12": "#/equity-method?company=TB01&sample=FA-12",
  "FA-13": "#/consolidation-elimination?company=TB01&sample=FA-13",
  "FA-14": "#/lease-liability?company=TB01&sample=FA-14",
  "FA-15": "#/debt-investment?company=TB01&sample=FA-15",
  "FA-16": "#/fvoci-debt?company=TB01&sample=FA-16",
  "FA-17": "#/fair-value-investment?company=TB01&sample=FA-17",
  "FA-18": "#/expected-credit-loss?company=TB01&sample=FA-18",
  "FA-19": "#/bond-payable?company=TB01&sample=FA-19",
  "FA-20": "#/fixed-asset-depreciation?company=TB01&sample=FA-20",
  "MA-16": "#/management/variable-costing?company=TB01&sample=MA-16",
  "FA-21": "#/revenue-recognition?company=TB01&sample=FA-21",
  "MA-17": "#/management/support-allocation?company=TB01&sample=MA-17",
  "FA-22": "#/intangible-assets?company=TB01&sample=FA-22",
  "MA-18": "#/management/joint-products?company=TB01&sample=MA-18",
  "FA-23": "#/earnings-per-share?company=TB01&sample=FA-23",
  "MA-19": "#/management/cash-budget?company=TB01&sample=MA-19",
  "FA-24": "#/provisions?company=TB01&sample=FA-24",
  "MA-20": "#/management/economic-order-quantity?company=TB01&sample=MA-20",
  "FA-25": "#/borrowing-costs?company=TB01&sample=FA-25",
  "MA-21": "#/management/high-low?company=TB01&sample=MA-21",
  "MA-22": "#/management/sales-mix?company=TB01&sample=MA-22",
  "FA-26": "#/government-grants?company=TB01&sample=FA-26",
  "FA-27": "#/investment-property?company=TB01&sample=FA-27",
  "FA-28": "#/asset-group-impairment?company=TB01&sample=FA-28",
  "MA-23": "#/management/cost-of-capital?company=TB01&sample=MA-23",
  "MA-24": "#/management/economic-value-added?company=TB01&sample=MA-24",
  "FA-29": "#/share-based-payment?company=TB01&sample=FA-29",
  "FA-30": "#/debt-restructuring?company=TB01&sample=FA-30",
};

it("links FA-3..FA-5 to their view and month, FA-6 to its calculator, and leaves 9 links unchanged", async () => {
  window.history.replaceState(null, "", "/#/companies?company=TB01");
  const server = serve();
  const [real] = (await (await server("/api/v1/companies")).json()).items;
  const samples = textbookCatalogue.map(({ id, title, month, kind, route, view }) => ({
    ...{ id, title, month, kind, route, steps: 0, references: [] },
    ...(view && { view }),
  }));
  vi.stubGlobal("fetch", (path: string, init?: RequestInit) => {
    const route = new URL(path, "http://localhost").pathname;
    if (route === "/api/v1/demo/textbook") return json({ samples, hosts });
    if (route === "/api/v1/companies")
      return json({
        items: [real, ...hosts.map(({ company }) => ({ ...real, code: company, sandbox: true }))],
        nextCursor: null,
      });
    return server(path, init);
  });
  render(<App />);
  const list = await screen.findByRole("table", { name: companyZh["tb.list"] });
  expect(Object.keys(unchanged)).toHaveLength(9);
  for (const [id, href] of Object.entries({ ...unchanged, ...changed })) {
    const link = await within(list).findByRole("link", { name: `${companyZh["co.open"]} ${id}` });
    expect(link.getAttribute("href"), id).toBe(href);
  }
  expect(
    within(list).getAllByRole("link", { name: new RegExp(`^${companyZh["co.open"]} `, "u") }),
  ).toHaveLength(textbookCatalogue.length);
});

const company = {
  code: "TB02",
  name: "Teaching samples TB02",
  currency: "CNY",
  scale: 2,
  year: 2026,
  closeMode: "monthly-teaching" as const,
  sandbox: true,
  revision: 1,
};
const categories: Readonly<Record<string, ReportRow["category"]>> = {
  taxLiabilities: "LIABILITY",
  sales: "REVENUE",
  costOfSales: "EXPENSE",
};
/** FA-2's adjusted January as one account per report group; credits are negative balances. */
const rows: ReportRow[] = Object.entries(fa5.groups).map(([reportGroup, amount], index) => {
  const category = categories[reportGroup] ?? "ASSET";
  const debitSide = category === "ASSET" || category === "EXPENSE";
  const closing = Number(amount.replace(".", "")) * (debitSide ? 1 : -1);
  return {
    code: String(1000 + index * 100),
    name: reportGroup,
    category,
    reportGroup: reportGroup as ReportRow["reportGroup"],
    normalSide: debitSide ? "DEBIT" : "CREDIT",
    purpose: "general",
    controlModule: null,
    contraOf: null,
    manualAllowed: true,
    active: true,
    builtin: false,
    revision: 1,
    opening: 0,
    debit: Math.max(closing, 0),
    credit: Math.max(-closing, 0),
    closing,
    yearNet: closing,
  };
});
const report = {
  ...withCashFlow(buildReports(company, "2026-01", "adjusted", rows), rows, [], {
    stage: "adjusted",
    rows,
  }),
  watermark: 1,
  accountRevision: 1,
};

it("lists the ratios view last and switches a post-closing page to the adjusted ratios", async () => {
  window.history.replaceState(
    null,
    "",
    "/#/ledger-reports?company=TB02&month=2026-01&stage=postClosing&view=ratios",
  );
  const requests: string[] = [];
  vi.stubGlobal("fetch", async (path: string) => {
    const url = new URL(path, "http://localhost");
    requests.push(url.pathname);
    if (url.pathname === "/api/v1/companies") return json({ items: [company], nextCursor: null });
    if (url.pathname === "/api/v1/periods")
      return json({ items: [{ month: "2026-01", status: "open", revision: 1 }], nextCursor: null });
    if (url.pathname === "/api/v1/reports/balance-sheet") return json(report);
    return json({}, 404);
  });
  render(<App />);
  const button = await screen.findByRole("button", { name: "切换到调整后" });
  expect(screen.getByText(/结账后阶段请改看调整后报表/u)).toBeTruthy();
  expect(requests.filter((path) => path.startsWith("/api/v1/reports/"))).toEqual([]);
  const select = screen.getByLabelText<HTMLSelectElement>("报表");
  expect(select.id).toBe("ledger-view");
  expect(select.tabIndex).toBe(0);
  expect([...select.options].at(-1)?.textContent).toBe("比率分析");
  button.focus();
  fireEvent.click(button);
  const dupont = await screen.findByRole("table", { name: "杜邦分析" });
  expect(within(dupont).getAllByRole("row").at(-1)?.textContent).toMatch(/20\.14%$/u);
  await waitFor(() => expect(window.location.hash).toContain("stage=adjusted"));
  expect(window.location.hash).toContain("view=ratios");
  expect(requests).toContain("/api/v1/reports/balance-sheet");
});
