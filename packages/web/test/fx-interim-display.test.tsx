import { cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { App } from "../src/App.tsx";
import { formatMinor } from "../src/reports-data.ts";
import { fxInterimLabels } from "../src/ui/fx-interim-labels.ts";
import { label, preferenceStorageKey, type LabelKey } from "../src/ui/index.ts";
import { orderLabel } from "../src/ui/trade-order-labels.ts";
import { quoteLabel } from "../src/ui/trade-quote-labels.ts";
import { error, open, setUpInvoicePageTests } from "./support/trade-invoice-fixtures.ts";
import { ids, items, serveFx, storeAction } from "./support/fx-interim-fixtures.ts";

setUpInvoicePageTests();

type Language = "zh" | "en";
const t = (key: Exclude<LabelKey, "shell.httpError">, language: Language = "zh") =>
  label(language, key);
const hidden = (language: Language = "zh") => fxInterimLabels[language].amountsHidden;
const unavailable = (language: Language = "zh") => fxInterimLabels[language].actionsUnavailable;
const eur = formatMinor(4321, "zh", 2);
const misread = [
  formatMinor(6123, "zh", 2),
  "61.23",
  "6,123.00",
  formatMinor(4321 + 6123, "zh", 2),
];
const draftKey = "erp.tradeActions.v1.DEFAULT";

function visit(hash: string, language: Language = "zh") {
  localStorage.setItem(
    preferenceStorageKey,
    JSON.stringify({ language, theme: "red", teaching: false }),
  );
  window.history.replaceState(null, "", `/#/${hash}`);
  render(<App />);
}
const expectNoMisreadAmount = (element: HTMLElement = document.body) => {
  for (const text of misread) expect(element.textContent).not.toContain(text);
};
/** The hint is announced (role="status") and appears exactly once. */
const expectHintOnce = (text: string) => {
  expect(screen.getAllByText(text)).toHaveLength(1);
  expect(screen.getByText(text).closest('[role="status"]')).not.toBeNull();
};
const disabled = (element: HTMLElement) => element.hasAttribute("disabled");
const kind = (value: string) =>
  fireEvent.change(screen.getByLabelText(t("tadj.kind")), { target: { value } });
const options = (name: RegExp) => screen.getAllByRole<HTMLOptionElement>("option", { name });

afterEach(() => {
  // (i)④ no preview or confirmation anywhere in this file references a USD item.
  const sends = vi
    .mocked(fetch)
    .mock.calls.filter(([url]) => String(url).startsWith("/api/v1/trade/actions"));
  for (const [, init] of sends) {
    expect(String(init?.body)).not.toContain(ids.usd);
    expect(String(init?.body)).not.toContain(ids.usdFar);
  }
  vi.unstubAllGlobals();
  localStorage.clear();
});

describe("FX-05 interim display of foreign-currency amounts", () => {
  it("(a)(b)(g) ages EUR into the KPIs, lists JPY as '— JPY' and hints once per language", async () => {
    serveFx({});
    visit("trade-reports?company=DEFAULT");
    const jpy = await screen.findByRole("button", { name: "INV-JPY" });
    expect(jpy.closest("tr")?.textContent).toContain("— JPY");
    expect(screen.getByRole("button", { name: "INV-EUR" }).closest("tr")?.textContent).toContain(
      eur,
    );
    expect(document.querySelector(".kpis .kpi.emphasis")?.textContent).toContain(eur);
    expectNoMisreadAmount();
    expectHintOnce(hidden());
    cleanup();
    visit("trade-reports?company=DEFAULT", "en");
    await screen.findByRole("button", { name: "INV-JPY" });
    expectHintOnce(hidden("en"));
    expect(screen.queryByText(hidden())).toBeNull();
    expectNoMisreadAmount();
  });

  it("(c) shows the hint and no amounts in the open-item detail and the invoice detail", async () => {
    serveFx({});
    visit("trade-reports?company=DEFAULT");
    fireEvent.click(await screen.findByRole("button", { name: "INV-JPY" }));
    const detail = await screen.findByRole("region", { name: t("trpt.detail") });
    expect(within(detail).getByText(hidden()).closest('[role="status"]')).not.toBeNull();
    expect(detail.textContent).toContain("— JPY");
    expectNoMisreadAmount(detail);
    cleanup();
    visit("trade-invoices");
    const dialog = await open();
    expect((await within(dialog).findByText(hidden())).closest('[role="status"]')).not.toBeNull();
    expect(dialog.textContent).not.toContain(formatMinor(11300, "zh", 2));
    expect(dialog.textContent).not.toContain(formatMinor(1300, "zh", 2));
  });

  it("(d) shows '— JPY' in the invoice list, settlements and adjustment options", async () => {
    serveFx({});
    visit("trade-invoices");
    expect((await screen.findByText("INV-1")).closest("tr")?.textContent).toContain("— JPY");
    expect(document.body.textContent).not.toContain(formatMinor(11300, "zh", 2));
    expectHintOnce(hidden());
    cleanup();
    visit("trade-settlements");
    expect((await screen.findByText("INV-JPY")).closest("tr")?.textContent).toContain("— JPY");
    expectHintOnce(hidden());
    expectNoMisreadAmount();
    cleanup();
    visit("trade-adjustments");
    await screen.findByLabelText(t("tadj.kind"));
    kind("cancel");
    const [jpy] = await screen.findAllByRole<HTMLOptionElement>("option", { name: /INV-JPY/ });
    expect(jpy?.textContent).toBe(`INV-JPY · V1 · ${t("tadj.invoice")} · — JPY · v1`);
    expectNoMisreadAmount();
  });

  it("(e)(g) opens a JPY order and quote read-only with their commands disabled", async () => {
    serveFx({});
    visit("trade-orders");
    const list = await screen.findByRole("table", { name: orderLabel("zh", "tord.list") });
    expect(list.textContent).toContain("— JPY");
    expectHintOnce(hidden());
    const lookup = screen.getByLabelText(orderLabel("zh", "tord.lookupId"));
    fireEvent.change(lookup, { target: { value: "PO-JPY" } });
    fireEvent.click(screen.getByRole("button", { name: orderLabel("zh", "tord.lookupButton") }));
    const invoice = await screen.findByRole("button", { name: orderLabel("zh", "tord.invoice") });
    const result = invoice.closest<HTMLElement>(".tord-lookup-result") as HTMLElement;
    expect(disabled(invoice)).toBe(true);
    expect(result.querySelector("input")).toBeNull();
    expect(within(result).getByText(hidden()).closest('[role="status"]')).not.toBeNull();
    expect(result.textContent).not.toContain(formatMinor(11300, "zh", 2));
    cleanup();
    visit("trade-quotes?company=DEFAULT&quote=Q-JPY");
    const view = await screen.findByRole("region", {
      name: quoteLabel("zh", "tquo.detail", { quoteId: "Q-JPY" }),
    });
    const convert = await within(view).findByRole("button", {
      name: quoteLabel("zh", "tquo.convert"),
    });
    expect(disabled(convert)).toBe(true);
    expect(within(view).getByText(hidden()).closest('[role="status"]')).not.toBeNull();
    expect(view.textContent).not.toContain(formatMinor(11300, "zh", 2));
  });

  it("(f) shows no hint when every record is in the accounting currency", async () => {
    serveFx({ report: [items.eur], firstPage: [items.eur] });
    visit("trade-reports?company=DEFAULT");
    expect(
      (await screen.findByRole("button", { name: "INV-EUR" })).closest("tr")?.textContent,
    ).toContain(eur);
    expect(screen.queryByText(hidden())).toBeNull();
    cleanup();
    visit("trade-adjustments");
    await screen.findByLabelText(t("tadj.kind"));
    kind("credit");
    expect(
      disabled((await screen.findAllByRole("option", { name: /INV-EUR/ }))[0] as HTMLElement),
    ).toBe(false);
    expect(screen.queryByText(unavailable())).toBeNull();
  });

  it("(h) disables foreign items for every adjustment and still previews an EUR credit", async () => {
    const api = serveFx({});
    visit("trade-adjustments");
    await screen.findByLabelText(t("tadj.kind"));
    kind("credit");
    await screen.findAllByRole("option", { name: /INV-USD/ });
    expect(options(/INV-USD/).every(disabled)).toBe(true);
    expect(options(/INV-EUR/).some(disabled)).toBe(false);
    expectHintOnce("外币单据的核销、取消、冲销与网页开具贷项在 FX-08 后可用。");
    fireEvent.change(screen.getByLabelText(t("tadj.source")), { target: { value: ids.eur } });
    fireEvent.change(screen.getByLabelText(t("tadj.sourceLine")), { target: { value: "L1" } });
    fireEvent.change(screen.getByLabelText(t("tinv.quantity")), { target: { value: "1" } });
    fireEvent.click(screen.getByRole("button", { name: t("tinv.preview") }));
    await waitFor(() => expect(api.previews()).toHaveLength(1));
    expect(api.previews()[0]?.body).toContain(ids.eur);
    for (const action of ["apply", "cancel"]) {
      kind(action);
      expect(options(/INV-USD/).every(disabled)).toBe(true);
    }
    kind("reverse");
    expect(disabled(screen.getByRole("checkbox", { name: /INV-USD/ }))).toBe(true);
    cleanup();
    visit("trade-adjustments", "en");
    await screen.findByText(unavailable("en"));
    expectHintOnce(
      "Apply, cancel, reverse and browser credits on foreign-currency documents are available after FX-08.",
    );
    expect(screen.queryByText(unavailable())).toBeNull();
  });

  it("(i)① sends no preview for a restored draft whose page-external item is USD, missing or unreadable", async () => {
    const replies = {
      usd: undefined,
      missing: () => error(404, "NOT_FOUND"),
      offline: () => Promise.reject(new TypeError("Fictional offline")),
    };
    for (const [name, itemRead] of Object.entries(replies)) {
      const api = serveFx({ itemRead });
      storeAction(items.usdFar, false);
      visit("trade-adjustments");
      await screen.findByLabelText(t("tadj.kind"));
      fireEvent.click(screen.getByRole("button", { name: t("tinv.preview") }));
      await screen.findByText(name === "offline" ? t("master.error") : unavailable());
      expect(api.reads(items.usdFar)).toHaveLength(1);
      expect(api.previews()).toEqual([]);
      expect(sessionStorage.getItem(draftKey)).toContain(ids.usdFar);
      cleanup();
      sessionStorage.clear();
    }
  });

  it("(i)② keeps a USD confirmation unsent and clearable on retry", async () => {
    const api = serveFx({});
    storeAction(items.usdFar, true);
    visit("trade-adjustments");
    fireEvent.click(await screen.findByRole("button", { name: t("tinv.retryConfirm") }));
    await screen.findByText(unavailable());
    expect(disabled(screen.getByRole("button", { name: t("tinv.retryConfirm") }))).toBe(true);
    expect(disabled(screen.getByRole("button", { name: t("tinv.preview") }))).toBe(true);
    expect(api.posts()).toEqual([]);
    expect(JSON.parse(sessionStorage.getItem(draftKey) ?? "{}").pending.command.itemId).toBe(
      ids.usdFar,
    );
    const clear = screen.getByRole("button", { name: t("tadj.clear") });
    expect(disabled(clear)).toBe(false);
    fireEvent.click(clear);
    await waitFor(() => expect(sessionStorage.getItem(draftKey)).not.toContain(ids.usdFar));
  });

  it("(i)③ retries a page-external EUR confirmation with the original body and key", async () => {
    const api = serveFx({});
    const pending = storeAction(items.eurFar, true);
    visit("trade-adjustments");
    fireEvent.click(await screen.findByRole("button", { name: t("tinv.retryConfirm") }));
    await waitFor(() => expect(api.posts()).toHaveLength(1));
    expect(api.reads(items.eurFar)).toHaveLength(1);
    expect(JSON.parse(api.posts()[0]?.body ?? "")).toEqual(pending);
    await waitFor(() =>
      expect(JSON.parse(sessionStorage.getItem(draftKey) ?? "{}").pending).toBeNull(),
    );
    expect(screen.queryByRole("alert")).toBeNull();
  });
});
