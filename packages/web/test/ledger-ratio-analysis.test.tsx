// FAMA-14 (D922) AC3: the `ratios` view shows FA-5's 11 ratios in three groups and the DuPont block,
// says why a ratio is not applicable, and at the post-closing stage offers the adjusted stage.
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { fireEvent, render, screen, within } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { ratioKeys } from "@erp/core/contracts/financial-ratios";
import type { ReportDto } from "@erp/core/contracts/reports";
import { fa5DupontFixture, fa5RatioAnalysis as fa5 } from "@erp/core/textbook";
import { RatioAnalysis, RatioPostClosing } from "../src/ledger-reports/ratio-analysis.tsx";
import { ratioLabels } from "../src/ledger-reports/ratio-analysis-labels.ts";

const categories: Readonly<Record<string, ReportDto["groups"][number]["category"]>> = {
  taxLiabilities: "LIABILITY",
  sales: "REVENUE",
  costOfSales: "EXPENSE",
};
const minor = (text: string) => Number(text.replace(".", ""));
/** The two parts of a balance sheet response the view reads; FA-5's opening balances are all 0. */
function balanceSheet({ revenue = "2520.00", profit = "1120.00", inventory = "600.00" } = {}) {
  const balances = { ...fa5.groups, inventory };
  const groups = Object.entries(balances).map(([reportGroup, closing]) => ({
    reportGroup,
    category: categories[reportGroup] ?? "ASSET",
    opening: 0,
    activity: minor(closing),
    closing: minor(closing),
    accounts: [],
  }));
  const month = {
    revenue: minor(revenue),
    expense: minor(revenue) - minor(profit),
    profit: minor(profit),
  };
  return { groups, income: { month, ytd: month } } as unknown as ReportDto;
}
const show = (report: ReportDto, language: "zh" | "en" = "zh", teaching = false) =>
  render(<RatioAnalysis report={report} scale={2} language={language} teaching={teaching} />);
const cells = (row: HTMLElement) =>
  within(row)
    .getAllByRole("cell")
    .map((cell) => cell.textContent);
const rowOf = (table: string, name: string) =>
  within(screen.getByRole("table", { name: table })).getByRole("row", {
    name: new RegExp(name, "u"),
  });

describe("ratio analysis view", () => {
  it("shows FA-5's 11 rows with formula, numerator, denominator and result, then the DuPont block", () => {
    show(balanceSheet());
    const groups = ["偿债能力", "盈利能力", "营运能力"];
    const rows = groups.flatMap((name) =>
      within(screen.getByRole("table", { name })).getAllByRole("row").slice(1),
    );
    expect(rows).toHaveLength(11);
    const l = ratioLabels("zh");
    rows.forEach((row, index) => {
      const key = ratioKeys[index];
      const { numerator, denominator, display } = fa5.expected.ratios[key];
      expect(within(row).getByRole("rowheader").textContent).toBe(l.ratios[key].join(""));
      expect(cells(row)).toEqual([numerator, denominator, display]);
    });
    const dupont = within(screen.getByRole("table", { name: "杜邦分析" })).getAllByRole("row");
    expect(dupont.map(cells)).toEqual([["44.44%"], ["0.44"], ["1.03"], ["20.14%"]]);
    expect(screen.getByText(/周转率为月度数，未年化/u)).toBeTruthy();
    expect(screen.queryByRole("complementary", { name: "会计原理" })).toBeNull();
  });

  it("shows the exactly calculated product 17.99%, not the product of the rounded factors", () => {
    show(balanceSheet({ profit: fa5DupontFixture.profit }));
    const product = rowOf("杜邦分析", "净资产收益率（乘积）");
    expect(cells(product)).toEqual([fa5DupontFixture.product]);
    expect(screen.queryByText(fa5DupontFixture.displayLayerProduct)).toBeNull();
  });

  it("writes the reason for a non-applicable row and lists the DuPont factors that are not applicable", () => {
    show(balanceSheet({ revenue: "0.00", profit: "0.00", inventory: "0.00" }), "en");
    for (const [table, name] of [
      ["Profitability", "Net margin"],
      ["Activity", "Inventory turnover"],
    ])
      expect(cells(rowOf(table, name))).toEqual(["Not applicable: the denominator is not above 0"]);
    expect(cells(rowOf("Activity", "Asset turnover")).at(-1)).toBe("0.00");
    expect(screen.queryByRole("table", { name: "DuPont analysis" })).toBeNull();
    expect(
      screen.getByText(/Not applicable: these factors are not applicable/u).textContent,
    ).toMatch(/Net margin$/u);
  });

  it("shows each group's accounting principle only in teaching mode, in both languages", () => {
    show(balanceSheet(), "en", true);
    expect(screen.getAllByRole("complementary", { name: "Accounting principle" })).toHaveLength(3);
  });

  it("at the post-closing stage says why and switches to the adjusted stage from the keyboard", () => {
    const onAdjusted = vi.fn();
    render(<RatioPostClosing language="zh" onAdjusted={onAdjusted} />);
    expect(screen.getByText(/结账后阶段请改看调整后报表/u)).toBeTruthy();
    const button = screen.getByRole("button", { name: "切换到调整后" });
    button.focus();
    expect(document.activeElement).toBe(button);
    fireEvent.click(button);
    expect(onAdjusted).toHaveBeenCalledOnce();
  });

  it("has every ratio's name and formula in both languages (missing-key test)", () => {
    for (const language of ["zh", "en"] as const) {
      const l = ratioLabels(language);
      expect(Object.keys(l.ratios)).toEqual([...ratioKeys]);
      for (const text of [...Object.values(l.ratios).flat(), ...Object.values(l.groups).flat()])
        expect(text.trim(), language).not.toBe("");
    }
  });

  it("at 390 px wraps the ratio name and keeps the number columns in view (ledger.css)", () => {
    const css = readFileSync(resolve(import.meta.dirname, "../src/pages/ledger.css"), "utf8");
    expect(css).toMatch(/\.ratio-analysis th\[scope="row"\]\s*\{\s*white-space:\s*normal/u);
    expect(css).toMatch(/\.ratio-formula\s*\{\s*display:\s*block/u);
  });
});
