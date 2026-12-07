// APP-ROUTES-01 (D988): the route table and sidebar data reproduce the shell they replaced. Every
// expected value below is a literal copied from packages/web/src/App.tsx at 6368215 — the sidebar
// from lines 270–340 and the routes from lines 360–676 — never read back from src/app/*.
import { cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { type ReactNode, useState } from "react";
import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import { type LabelKey, label } from "../src/ui/index.ts";

/** [route path, path visited, module (relative to this file), export, prop names] at 6368215. */
const routes = [
  ["/companies", "/companies", "../src/companies/Companies.tsx", "Companies", "preferences"],
  ["/management/cvp", "/management/cvp", "../src/management/Cvp.tsx", "Cvp", "preferences"],
  [
    "/management/budget",
    "/management/budget",
    "../src/management/Budget.tsx",
    "Budget",
    "preferences",
  ],
  [
    "/management/segments",
    "/management/segments",
    "../src/management/Segments.tsx",
    "Segments",
    "preferences",
  ],
  [
    "/management/variance",
    "/management/variance",
    "../src/management/Variance.tsx",
    "Variance",
    "preferences",
  ],
  [
    "/management/flexible-budget",
    "/management/flexible-budget",
    "../src/management/FlexibleBudget.tsx",
    "FlexibleBudget",
    "preferences",
  ],
  [
    "/management/capital-budgeting",
    "/management/capital-budgeting",
    "../src/management/CapitalBudgeting.tsx",
    "CapitalBudgeting",
    "preferences",
  ],
  [
    "/management/activity-costing",
    "/management/activity-costing",
    "../src/management/ActivityCosting.tsx",
    "ActivityCosting",
    "preferences",
  ],
  [
    "/management/process-costing",
    "/management/process-costing",
    "../src/management/ProcessCosting.tsx",
    "ProcessCosting",
    "preferences",
  ],
  [
    "/management/special-order",
    "/management/special-order",
    "../src/management/SpecialOrder.tsx",
    "default",
    "preferences",
  ],
  [
    "/management/make-or-buy",
    "/management/make-or-buy",
    "../src/management/MakeOrBuy.tsx",
    "default",
    "preferences",
  ],
  [
    "/management/keep-or-drop",
    "/management/keep-or-drop",
    "../src/management/KeepOrDrop.tsx",
    "default",
    "preferences",
  ],
  [
    "/bank-reconciliation",
    "/bank-reconciliation",
    "../src/bank/BankReconciliation.tsx",
    "BankReconciliation",
    "preferences",
  ],
  [
    "/bad-debt-allowance",
    "/bad-debt-allowance",
    "../src/receivables/BadDebtAllowance.tsx",
    "default",
    "preferences",
  ],
  [
    "/inventory-costing",
    "/inventory-costing",
    "../src/inventory/InventoryCosting.tsx",
    "default",
    "preferences",
  ],
  [
    "/inventory-write-down",
    "/inventory-write-down",
    "../src/inventory/InventoryWriteDown.tsx",
    "default",
    "preferences",
  ],
  ["/migration", "/migration", "../src/Migration.tsx", "Migration", "preferences"],
  [
    "/trade-adjustments",
    "/trade-adjustments",
    "../src/TradeAdjustments.tsx",
    "TradeAdjustments",
    "preferences",
  ],
  ["/trade", "/trade", "../src/TradeMaster.tsx", "TradeMaster", "preferences"],
  ["/trade-reports", "/trade-reports", "../src/TradeReports.tsx", "TradeReports", "preferences"],
  ["/inventory", "/inventory", "../src/Inventory.tsx", "Inventory", "preferences"],
  ["/fx-rates", "/fx-rates", "../src/FxRates.tsx", "FxRates", "preferences"],
  [
    "/fx-revaluations",
    "/fx-revaluations",
    "../src/FxRevaluations.tsx",
    "FxRevaluations",
    "preferences",
  ],
  ["/trade-quotes", "/trade-quotes", "../src/TradeQuotes.tsx", "TradeQuotes", "preferences"],
  ["/trade-orders", "/trade-orders", "../src/TradeOrders.tsx", "TradeOrders", "preferences"],
  [
    "/trade-invoices",
    "/trade-invoices",
    "../src/TradeInvoices.tsx",
    "TradeInvoices",
    "preferences",
  ],
  [
    "/trade-settlements",
    "/trade-settlements",
    "../src/TradeSettlements.tsx",
    "TradeSettlements",
    "preferences",
  ],
  [
    "/tax-settlements",
    "/tax-settlements",
    "../src/TaxSettlement.tsx",
    "TaxSettlement",
    "preferences",
  ],
  ["/period-close", "/period-close", "../src/PeriodClose.tsx", "PeriodClose", "preferences"],
  [
    "/ledger-reports",
    "/ledger-reports",
    "../src/LedgerReports.tsx",
    "LedgerReports",
    "preferences",
  ],
  ["/ledger", "/ledger", "../src/LedgerReports.tsx", "LedgerReports", "preferences"],
  ["/events", "/events", "../src/BusinessEvents.tsx", "BusinessEvents", "preferences"],
  ["/dimensions", "/dimensions", "../src/Dimensions.tsx", "Dimensions", "preferences"],
  ["/journals", "/journals", "../src/Journals.tsx", "Journals", "preferences"],
  ["/accounts", "/accounts", "../src/Accounts.tsx", "Accounts", "preferences"],
  ["/reports", "/reports", "../src/Reports.tsx", "ReportIndex", ""],
  ["/reports/*", "/reports/trial", "../src/Reports.tsx", "Reports", "preferences"],
] as const;

/** [group heading or null, link label, href without a company, NavLink `end`] at 6368215. */
const sidebar: readonly (readonly [LabelKey | null, LabelKey, string, boolean])[] = [
  [null, "shell.overview", "/", true],
  [null, "migration.title", "/migration", false],
  ["master.group", "shell.companies", "/companies", false],
  ["master.group", "master.title", "/accounts", false],
  ["master.group", "dim.title", "/dimensions", false],
  ["master.group", "trade.title", "/trade", false],
  ["master.group", "shell.fxRates", "/fx-rates", false],
  ["shell.nav.posting", "journal.title", "/journals", false],
  ["shell.nav.posting", "business.title", "/events", false],
  ["shell.nav.trade", "shell.tradeQuotes", "/trade-quotes", false],
  ["shell.nav.trade", "shell.tradeOrders", "/trade-orders", false],
  ["shell.nav.trade", "tinv.title", "/trade-invoices", false],
  ["shell.nav.trade", "tset.title", "/trade-settlements", false],
  ["shell.nav.trade", "tadj.title", "/trade-adjustments", false],
  ["shell.nav.trade", "shell.inventory", "/inventory", false],
  ["shell.nav.trade", "shell.inventoryCosting", "/inventory-costing", false],
  ["shell.nav.trade", "shell.inventoryWriteDown", "/inventory-write-down", false],
  ["shell.nav.trade", "trpt.title", "/trade-reports", false],
  ["shell.nav.ledger", "ledger.title", "/ledger-reports", false],
  ["shell.nav.ledger", "ledger.detail", "/ledger", false],
  ["shell.nav.ledger", "shell.taxSettlements", "/tax-settlements", false],
  ["shell.nav.ledger", "shell.fxRevaluations", "/fx-revaluations", false],
  ["shell.nav.ledger", "close.title", "/period-close", false],
  ["shell.nav.ledger", "shell.bankReconciliation", "/bank-reconciliation", false],
  ["shell.nav.ledger", "shell.badDebt", "/bad-debt-allowance", false],
  ["reports.group", "reports.trial", "/reports/trial", false],
  ["shell.nav.management", "shell.cvp", "/management/cvp", false],
  ["shell.nav.management", "shell.budget", "/management/budget", false],
  ["shell.nav.management", "shell.segments", "/management/segments", false],
  ["shell.nav.management", "shell.variance", "/management/variance", false],
  ["shell.nav.management", "shell.flexibleBudget", "/management/flexible-budget", false],
  ["shell.nav.management", "shell.capitalBudgeting", "/management/capital-budgeting", false],
  ["shell.nav.management", "shell.activityCosting", "/management/activity-costing", false],
  ["shell.nav.management", "shell.processCosting", "/management/process-costing", false],
  ["shell.nav.management", "shell.specialOrder", "/management/special-order", false],
  ["shell.nav.management", "shell.makeOrBuy", "/management/make-or-buy", false],
  ["shell.nav.management", "shell.keepOrDrop", "/management/keep-or-drop", false],
];

// Each stand-in page shows which export it is, the prop names it received and a per-mount number.
let mounts = 0;
function StandIn({ name, received }: { name: string; received: string[] }): ReactNode {
  const [mount] = useState(() => ++mounts);
  return (
    <output data-page={name} data-mount={mount}>
      {received.sort().join(",")}
    </output>
  );
}
const standIn = (name: string) => (props: Record<string, unknown>) => (
  <StandIn name={name} received={Object.keys(props)} />
);

const companies = ["DEFAULT", "B"].map((code) => ({
  code,
  name: `Company ${code}`,
  currency: "CNY",
  scale: 2,
  year: 2026,
  closeMode: "monthly-teaching",
  sandbox: false,
  revision: 1,
}));

let App: typeof import("../src/App.tsx").App;
// Files share a module graph (isolate: false): the App imported here is fresh, so its lazy pages
// load the stand-ins, and later files get the real pages and a fresh App again.
const exportsByModule = new Map<string, Set<string>>();
for (const [, , module, name] of routes) {
  exportsByModule.set(module, (exportsByModule.get(module) ?? new Set()).add(name));
}
beforeAll(async () => {
  vi.resetModules();
  for (const [module, names] of exportsByModule) {
    vi.doMock(module, () =>
      Object.fromEntries([...names].map((name) => [name, standIn(`${module}#${name}`)])),
    );
  }
  ({ App } = await import("../src/App.tsx"));
});
afterAll(() => {
  for (const module of exportsByModule.keys()) vi.doUnmock(module);
  vi.resetModules();
});

function open(path: string) {
  vi.stubGlobal(
    "fetch",
    vi.fn<typeof fetch>(async (url) =>
      new URL(String(url), "http://localhost").pathname === "/api/v1/companies"
        ? new Response(JSON.stringify({ items: companies, nextCursor: null }))
        : new Response("{}", { status: 404 }),
    ),
  );
  window.history.replaceState(null, "", `/#${path}`);
  render(<App />);
}

const page = () =>
  waitFor(() => {
    const shown = document.querySelector<HTMLOutputElement>("output[data-page]");
    if (!shown) throw new Error("no page yet");
    return shown;
  });
const nav = () => screen.getByRole("navigation", { name: label("zh", "shell.navigation") });
const links = () => within(nav()).getAllByRole<HTMLAnchorElement>("link");

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  window.localStorage.clear();
  window.history.replaceState(null, "", "/");
});

describe("route table (APP-ROUTES-01)", () => {
  it.each(routes)(
    "%s shows its page with the same props",
    async (_, visit, module, name, props) => {
      open(visit);
      const shown = await page();
      expect(shown.dataset.page).toBe(`${module}#${name}`);
      expect(shown.textContent).toBe(props);
    },
  );

  it("shows the route-missing alert for an unknown path", async () => {
    open("/no-such-page");
    expect((await screen.findByRole("alert")).textContent).toBe(
      `⚠ ${label("zh", "reports.routeMissing")}`,
    );
  });

  it("remounts the open page when the company is switched", async () => {
    open("/management/cvp?company=DEFAULT");
    const before = (await page()).dataset.mount;
    const select = await screen.findByLabelText<HTMLSelectElement>("当前公司");
    await waitFor(() => expect(select.value).toBe("DEFAULT"));
    fireEvent.change(select, { target: { value: "B" } });
    await waitFor(() => expect(window.location.hash).toBe("#/management/cvp?company=B"));
    expect(Number((await page()).dataset.mount)).toBeGreaterThan(Number(before));
  });
});

describe("sidebar data (APP-ROUTES-01)", () => {
  const groupOf = (link: HTMLElement) => {
    const id = link.closest("[role=group]")?.getAttribute("aria-labelledby");
    return id ? document.getElementById(id)?.textContent : null;
  };
  const rows = (keep: string) =>
    sidebar.map(([group, text, to]) => [
      group && label("zh", group),
      label("zh", text),
      `#${to}${keep}`,
    ]);

  it("lists every link in its group, with its label and href", async () => {
    open("/migration");
    await page();
    expect(
      links().map((link) => [groupOf(link), link.textContent, link.getAttribute("href")]),
    ).toEqual(rows(""));
  });

  it("keeps the open company on every link", async () => {
    open("/migration?company=B&zzz=1");
    await page();
    expect(links().map((link) => link.getAttribute("href"))).toEqual(
      rows("?company=B").map(([, , href]) => href),
    );
  });

  it("carries the whole snapshot-report query only on the report link", async () => {
    open("/reports/trial?company=B&asOf=2026-03-31");
    await page();
    const hrefs = links().map((link) => link.getAttribute("href"));
    expect(hrefs).toEqual(
      sidebar.map(([, , to]) =>
        to === "/reports/trial" ? "#/reports/trial?company=B&asOf=2026-03-31" : `#${to}?company=B`,
      ),
    );
  });

  // A link without `end` stays current below its path; "/" would otherwise match every path.
  it.each(sidebar)(
    "marks %s › %s at %s current below it unless end (%s)",
    async (_, text, to, end) => {
      open(`${to === "/" ? "" : to}/below`);
      await waitFor(() => expect(links()).toHaveLength(sidebar.length));
      const current = links()
        .filter((link) => link.getAttribute("aria-current") === "page")
        .map((link) => link.textContent);
      expect(current).toEqual(end ? [] : [label("zh", text)]);
    },
  );
});
