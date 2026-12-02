import { act, render, screen } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import { App } from "../src/App.tsx";
import { blankDraft } from "../src/trade-invoices/invoice-model.ts";
import { label, preferenceStorageKey } from "../src/ui/index.ts";
import { setUpInvoicePageTests, uuid } from "./support/trade-invoice-fixtures.ts";
import { serveFx } from "./support/fx-interim-fixtures.ts";

// FX-05 acceptance 13(e): the direct `fromOrder` link never carries a foreign order's prices into
// the accounting-currency invoice draft; the current draft stays and nothing is previewed or posted.
setUpInvoicePageTests();

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
  localStorage.clear();
  sessionStorage.clear();
});

it("refuses a JPY order from the fromOrder link, keeps the draft and sends no invoice request", async () => {
  const draft = { ...blankDraft(), party: "V9" };
  const saved = { draft, documentId: uuid(90), dirty: true, pending: null };
  sessionStorage.setItem("erp.tradeInvoices.v1.DEFAULT", JSON.stringify(saved));
  localStorage.setItem(
    preferenceStorageKey,
    JSON.stringify({ language: "zh", theme: "red", teaching: false }),
  );
  const ask = vi.spyOn(window, "confirm");
  const { requests } = serveFx({});
  window.history.replaceState(null, "", "/#/trade-invoices?company=DEFAULT&fromOrder=PO-JPY");
  render(<App />);

  const notice = await screen.findByText(`${label("zh", "tinv.fromOrder.foreign")} · PO-JPY`);
  expect(notice.closest('[role="status"]')).not.toBeNull();
  // FX-08a: the restriction stays until FX-08b, but foreign amounts are no longer hidden.
  expect(notice.textContent).not.toMatch(/暂不显示|FX-08/u);
  // Let the intake settle (busy back to false) before reading the form.
  await act(() => new Promise((resolve) => setTimeout(resolve, 50)));
  expect(screen.getByLabelText<HTMLInputElement>(label("zh", "tinv.party")).value).toBe("V9");
  expect(screen.getByLabelText<HTMLInputElement>(label("zh", "tinv.orderId")).value).toBe("");
  expect(ask).not.toHaveBeenCalled();
  expect(requests.some(({ url }) => url.includes("/orders/PO-JPY/invoicing?"))).toBe(true);
  expect(requests.filter(({ url }) => url.startsWith("/api/v1/trade/invoices/preview"))).toEqual(
    [],
  );
  expect(requests.filter(({ url, body }) => url === "/api/v1/trade/invoices" && body)).toEqual([]);
});
