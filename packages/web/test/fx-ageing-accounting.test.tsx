// FX-13a acceptance a5 and x1 (D828): the ageing page's accounting-currency amounts — per foreign
// currency group, one cross-currency total, a row column and the detail fact — shown only once a
// foreign currency is, in both languages, with right-aligned numbers.
import { fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { App } from "../src/App.tsx";
import { label, preferenceStorageKey } from "../src/ui/index.ts";
import { tradeReportText } from "../src/trade-reports/trade-report-text.ts";
import { tradeReportFxText } from "../src/ui/trade-report-fx-labels.ts";
import { setUpInvoicePageTests } from "./support/trade-invoice-fixtures.ts";
import { items, serveFx } from "./support/fx-interim-fixtures.ts";

setUpInvoicePageTests();

type Language = "zh" | "en";
function visit(language: Language = "zh") {
  localStorage.setItem(
    preferenceStorageKey,
    JSON.stringify({ language, theme: "red", teaching: false }),
  );
  window.history.replaceState(null, "", "/#/trade-reports?company=DEFAULT");
  render(<App />);
}
const groupOf = (currency: string) =>
  document.querySelector<HTMLElement>(`section.trpt-currency[aria-label="${currency}"]`);
const rowOf = async (name: string) =>
  (await screen.findByRole("button", { name })).closest("tr") as HTMLElement;

afterEach(() => {
  vi.unstubAllGlobals();
  localStorage.clear();
  sessionStorage.clear();
});

describe("FX-13a ageing in the accounting currency", () => {
  it.each(["zh", "en"] as const)(
    "(a5)(x1) shows each foreign group, the total, the column and the detail in EUR (%s)",
    async (language) => {
      const fx = tradeReportFxText(language);
      serveFx({ report: [items.usd, items.jpy, items.eur] });
      visit(language);
      const usdRow = await rowOf("INV-USD");
      const accounting = fx("trpt.fx.accounting", "EUR");
      expect(screen.getByRole("columnheader", { name: accounting })).toBeTruthy();
      // EUR 43.21, JPY 8.65 and USD 1,135.74 in EUR; the one cross-currency sum is 1,187.60.
      const total = screen.getByRole("region", { name: fx("trpt.fx.total", "EUR") });
      expect(total.textContent).toContain("1,187.60");
      expect(groupOf("USD")?.textContent).toContain(`${accounting}1,135.74`);
      expect(groupOf("JPY")?.textContent).toContain(`${accounting}8.65`);
      expect(groupOf("EUR")?.textContent).not.toContain(accounting);
      const cell = within(usdRow).getByText("1,135.74");
      expect(cell.tagName).toBe("TD");
      expect(cell.className).toContain("num");
      // An EUR row's accounting balance is its gross: net, gross and the column read 43.21.
      expect(within(await rowOf("INV-EUR")).getAllByText("43.21").length).toBe(3);
      fireEvent.click(screen.getByRole("button", { name: "INV-USD" }));
      const detail = await screen.findByRole("region", {
        name: tradeReportText(language)("trpt.detail"),
      });
      expect(within(detail).getByText(accounting).nextElementSibling?.textContent).toBe("1,135.74");
    },
  );

  it("(a5) keeps an accounting-currency-only report as it was, with no repeated figure", async () => {
    serveFx({ report: [items.eur] });
    visit();
    await rowOf("INV-EUR");
    expect(document.body.textContent).not.toContain("会计币");
    expect(document.querySelector(".trpt-accounting")).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: "INV-EUR" }));
    const detail = await screen.findByRole("region", {
      name: tradeReportText("zh")("trpt.detail"),
    });
    expect(detail.textContent).not.toContain("会计币");
    expect(document.body.textContent).not.toContain("全部币种");
  });
});
