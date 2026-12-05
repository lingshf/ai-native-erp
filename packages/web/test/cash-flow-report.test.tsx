// FAMA-04 (D843): the cash flow view shows each class, the cash roll-forward and the vouchers it
// would not guess; a failing check in the reconciliation links to that list.
import { render, screen, within } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { expect, it } from "vitest";
import type { ReportDto } from "@erp/core/contracts/reports";
import {
  buildReports,
  defaultAccounts,
  withCashFlow,
  type CashFlowVoucher,
  type ReportRow,
} from "@erp/core/domain";
import { CashFlowReport } from "../src/ledger-reports/cash-flow-report.tsx";
import { ReconciliationReport } from "../src/ledger-reports/report-tables.tsx";
import { ledgerT } from "../src/ledger-reports/types.ts";
import { cashFlowClassLabel, isCashFlowClassKey } from "../src/accounts/cash-flow-class-labels.ts";
import { cashFlowLabel, isCashFlowKey } from "../src/ui/cash-flow-labels.ts";

const company = {
  code: "DEFAULT",
  name: "Synthetic",
  currency: "CNY",
  scale: 2,
  year: 2026,
  closeMode: "annual" as const,
  revision: 1,
};
const movements: Record<string, number> = { "1000": 10000, "4000": -10000 };
// A receivables account joins the default chart: the note reads each working-capital group's
// category from the report's trial rows, where every group with activity appears.
const receivables = { ...defaultAccounts()[1], code: "1100", reportGroup: "receivables" as const };
const rows: ReportRow[] = [...defaultAccounts(), receivables].map((account) => {
  const net = movements[account.code] ?? 0;
  return {
    ...account,
    opening: 0,
    debit: Math.max(net, 0),
    credit: Math.max(-net, 0),
    closing: net,
    yearNet: net,
  };
});
const voucher = (n: number, lines: CashFlowVoucher["lines"]): CashFlowVoucher => ({
  entryId: `00000000-0000-4000-8000-${String(n).padStart(12, "0")}`,
  sourceRef: `JV-${n}`,
  date: "2026-01-31",
  lines,
});
// Revenue 300 received and capital 200 repaid in one voucher: cash moves both ways across two classes.
const mixed = (n: number) =>
  voucher(n, [
    { account: "1000", debit: 300, credit: 200 },
    { account: "4000", debit: 0, credit: 300 },
    { account: "3000", debit: 200, credit: 0 },
  ]);
function report(vouchers: CashFlowVoucher[]): ReportDto {
  const built = withCashFlow(buildReports(company, "2026-01", "adjusted", rows), rows, vouchers, {
    stage: "adjusted",
    rows,
  });
  return { ...built, watermark: 1, accountRevision: 1 } as ReportDto;
}
const t = ledgerT("zh");
const fmt = (n: number) => (n / 100).toFixed(2);
const unclassifiedLink = "/ledger-reports?view=cash-flow#cash-flow-unclassified";
const renderCashFlow = (dto: ReportDto, language: "zh" | "en" = "zh") =>
  render(
    <MemoryRouter>
      <CashFlowReport
        report={dto}
        language={language}
        unclassifiedLink={unclassifiedLink}
        fmt={fmt}
        t={ledgerT(language)}
      />
    </MemoryRouter>,
  );

it("shows each class's inflow, outflow and net and an empty unclassified list when it ties", () => {
  const sale = voucher(1, [
    { account: "1000", debit: 10000, credit: 0 },
    { account: "4000", debit: 0, credit: 10000 },
  ]);
  renderCashFlow(report([sale]));
  const table = screen.getByRole("table", { name: "现金流量表" });
  const operating = within(table).getByRole("row", { name: /经营活动/u });
  expect(
    within(operating)
      .getAllByRole("cell")
      .map((cell) => cell.textContent),
  ).toEqual(["100.00", "0.00", "100.00"]);
  expect(screen.getByText("所有含现金的凭证都已分类。")).toBeTruthy();
  expect(screen.getByText(/三类净额 \+ 未分类现金 = 现金增加/u).textContent).toMatch(/: 一致$/u);
});

it("lists unclassified vouchers with their reason, caps the list at 100 and links from the failing check", () => {
  const failing = report(Array.from({ length: 101 }, (_, index) => mixed(index + 1)));
  const { unmount } = renderCashFlow(failing);
  const list = screen.getByRole("table", { name: "未能分类的凭证" });
  const items = within(list).getAllByRole("row").slice(1);
  expect(items).toHaveLength(100);
  expect(
    within(items[0])
      .getAllByRole("cell")
      .map((cell) => cell.textContent),
  ).toEqual(["2026-01-31", "1.00", "凭证同时含多类业务，请拆成单类凭证"]);
  expect(screen.getByText("仅列出前 100 张；合计含全部未分类凭证")).toBeTruthy();
  expect(screen.getByText(/三类净额 \+ 未分类现金 = 现金增加/u).textContent).toMatch(/: 不一致$/u);
  expect(failing.cashFlow.unclassified).toMatchObject({ count: 101, cashNet: 10100 });
  unmount();
  render(
    <MemoryRouter>
      <ReconciliationReport
        checks={failing.reconciliation.checks}
        summary=""
        cashFlowLink="/ledger-reports?view=cash-flow#cash-flow-unclassified"
        fmt={fmt}
        t={t}
      />
    </MemoryRouter>,
  );
  expect(screen.getByRole("link", { name: /未能分类的凭证/u }).getAttribute("href")).toBe(
    "/ledger-reports?view=cash-flow#cash-flow-unclassified",
  );
});

it("keeps the Accounts class names identical to the report's (D854 ⑦)", () => {
  const keys = ["cashFlow.class", "cashFlow.operating", "cashFlow.investing", "cashFlow.financing"];
  for (const language of ["zh", "en"] as const)
    for (const key of keys) {
      if (!isCashFlowKey(key) || !isCashFlowClassKey(key)) throw new Error(key);
      expect(cashFlowClassLabel(language, key)).toBe(cashFlowLabel(language, key));
    }
});

// FAMA-11 (D902): FA-4's adjusted figures, hand-written; the groups stand for any report groups.
const fa4Indirect: ReportDto["cashFlow"]["indirect"] = {
  basisStage: "adjusted",
  netIncome: 430000,
  nonOperatingPnl: 0,
  nonCashAdjustments: 20000,
  workingCapital: [
    { reportGroup: "receivables", change: -200000 },
    { reportGroup: "prepayments", change: -400000 },
    { reportGroup: "payables", change: 100000 },
    { reportGroup: "otherLiabilities", change: 0 },
  ],
  operating: -50000,
  directOperating: -50000,
  difference: 0,
};
function withIndirect(base: ReportDto, changes: Partial<ReportDto>): ReportDto {
  return { ...base, ...changes, cashFlow: { ...base.cashFlow, indirect: fa4Indirect } };
}
const indirectCells = (name: string) =>
  within(screen.getByRole("table", { name }))
    .getAllByRole("row")
    .slice(1)
    .map((row) => row.textContent);

it("reconciles net income to operating cash flow, with increase or decrease in words (zh)", () => {
  renderCashFlow(withIndirect(report([]), {}));
  expect(indirectCells("补充资料：将净利润调节为经营活动现金流量")).toEqual([
    "净利润4300.00",
    "减：归入投资、筹资活动的损益0.00",
    "加：不涉及现金的投资、筹资项目（如折旧）200.00",
    "应收款 增加-2000.00",
    "预付费用 增加-4000.00",
    "应付款 增加1000.00",
    "其他负债0.00",
    "经营活动现金流量净额（间接法）-500.00",
    "经营活动现金流量净额（直接法）-500.00",
    "差额0.00",
  ]);
  expect(screen.queryByText("按结账前口径")).toBeNull();
  expect(screen.queryByText(/拆分后差额应为 0/u)).toBeNull();
});

it("notes the pre-closing basis after closing and links the hint to the unclassified list (en)", () => {
  const failing = report([mixed(1), mixed(2)]);
  renderCashFlow(withIndirect(failing, { stage: "postClosing" }), "en");
  const title = "Supplementary note: reconciling net income to operating cash flow";
  expect(indirectCells(title)[0]).toBe("Net income4300.00");
  expect(indirectCells(title)[3]).toBe("Receivables increase-2000.00");
  expect(screen.getByText("On the pre-closing basis")).toBeTruthy();
  expect(screen.getByText(/2 unclassified vouchers; once they are split/u)).toBeTruthy();
  const link = screen.getByRole("link", { name: "Unclassified vouchers" });
  expect(link.getAttribute("href")).toBe(unclassifiedLink);
  link.focus();
  expect(document.activeElement).toBe(link);
  expect(document.body.textContent).not.toMatch(/cashFlow\.|master\.report\./u);
});

it("shows no raw label key in the note and its hint (missing-key test, zh)", () => {
  renderCashFlow(withIndirect(report([mixed(1)]), {}));
  expect(screen.getByText("有 1 张未分类凭证，拆分后差额应为 0。")).toBeTruthy();
  expect(screen.getByRole("link", { name: "未能分类的凭证" })).toBeTruthy();
  expect(document.body.textContent).not.toMatch(/cashFlow\.|master\.report\.|\{count\}/u);
});
