import { cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { App } from "../src/App.tsx";
import { label, preferenceStorageKey, type LabelKey } from "../src/ui/index.ts";
import { detailLabel, type TradeInvoiceDetailKey } from "../src/ui/trade-invoice-detail-labels.ts";
import { open, setUpInvoicePageTests } from "./support/trade-invoice-fixtures.ts";
import { ids, items, serveFx } from "./support/fx-interim-fixtures.ts";
import { currencyRead, usdInvoice } from "./support/fx-amounts-fixtures.ts";

setUpInvoicePageTests();

type Language = "zh" | "en";
const t = (key: Exclude<LabelKey, "shell.httpError">, language: Language = "zh") =>
  label(language, key);
const fx = (key: TradeInvoiceDetailKey, language: Language = "zh") => detailLabel(language, key);
const removed = ["暂不显示", "not shown yet", "FX-08 后可用", "after FX-08"];

function visit(hash: string, language: Language = "zh") {
  localStorage.setItem(
    preferenceStorageKey,
    JSON.stringify({ language, theme: "red", teaching: false }),
  );
  window.history.replaceState(null, "", `/#/${hash}`);
  render(<App />);
}
const rowOf = async (name: string) =>
  (await screen.findByText(name)).closest("tr")?.textContent ?? "";
const currencyGets = (api: ReturnType<typeof serveFx>, code: string) =>
  api.requests.filter((request) => request.url.endsWith(`/currencies/${code}`));
const kind = (value: string, language: Language = "zh") =>
  fireEvent.change(screen.getByLabelText(t("tadj.kind", language)), { target: { value } });

afterEach(() => {
  for (const text of removed) expect(document.body.textContent).not.toContain(text);
  vi.unstubAllGlobals();
  localStorage.clear();
  sessionStorage.clear();
});

describe("FX-08a foreign amounts", () => {
  it("(a1)(a2) shows each currency with its own decimals and reads each scale once", async () => {
    const api = serveFx({});
    visit("trade-settlements");
    await waitFor(async () => expect(await rowOf("INV-USD")).toContain("1,234.50 USD"));
    expect(await rowOf("INV-JPY")).toContain("1,235 JPY");
    expect(await rowOf("INV-EUR")).toContain("43.21");
    expect(await rowOf("INV-EUR")).not.toContain("43.21 EUR");
    expect(currencyGets(api, "USD")).toHaveLength(1);
    expect(currencyGets(api, "JPY")).toHaveLength(1);
    expect(currencyGets(api, "EUR")).toEqual([]);
    cleanup();
    serveFx({});
    visit("trade-invoices", "en");
    await waitFor(async () => expect(await rowOf("INV-1")).toContain("11,300 JPY"));
  });

  it("(a2) shows '…' while a scale is read, '— USD' when it fails, and amounts after retry", async () => {
    let release = () => {};
    const held = new Promise<void>((resolve) => {
      release = resolve;
    });
    let usdCalls = 0;
    const api = serveFx({
      currency: async (code) => {
        if (code !== "USD") return currencyRead(code);
        usdCalls += 1;
        if (usdCalls === 1) {
          await held;
          return Promise.reject(new TypeError("Fictional offline"));
        }
        return currencyRead(code);
      },
    });
    visit("trade-settlements");
    await waitFor(async () => expect(await rowOf("INV-USD")).toContain("…"));
    expect(await rowOf("INV-JPY")).toContain("1,235 JPY");
    release();
    await waitFor(async () => expect(await rowOf("INV-USD")).toContain("— USD"));
    expect(screen.getByText(t("master.error"))).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: t("master.retry") }));
    await waitFor(async () => expect(await rowOf("INV-USD")).toContain("1,234.50 USD"));
    expect(currencyGets(api, "USD")).toHaveLength(2);
    expect(screen.queryByRole("button", { name: t("master.retry") })).toBeNull();
  });

  it("(a3) shows the posted rate and the accounting-currency amounts of a USD invoice", async () => {
    serveFx({ invoice: usdInvoice });
    visit("trade-invoices");
    const dialog = await open();
    await within(dialog).findByText(/即期 0\.91234567（2026-07-01 v1）/u);
    const area = within(dialog).getByRole("region", { name: fx("tinv.fx.accounting") });
    for (const amount of ["91.23 EUR", "11.86 EUR", "103.09 EUR"])
      expect(area.textContent).toContain(amount);
    expect(
      within(dialog).getByRole("columnheader", { name: fx("tinv.fx.accounting") }),
    ).toBeTruthy();
    expect(dialog.textContent).toContain("113.00 USD");
    cleanup();
    const { fx: _fx, ...document } = usdInvoice.document;
    const eurInvoice = {
      ...usdInvoice,
      document: { ...document, currency: "EUR" },
      calculation: { ...usdInvoice.calculation, currency: "EUR" },
      openItem: { ...usdInvoice.openItem, currency: "EUR" },
    };
    serveFx({ invoice: eurInvoice as typeof usdInvoice });
    visit("trade-invoices");
    const plain = await open();
    await waitFor(() => expect(within(plain).getAllByText("113.00").length).toBeGreaterThan(0));
    expect(within(plain).queryByRole("region", { name: fx("tinv.fx.accounting") })).toBeNull();
    expect(plain.textContent).not.toContain(fx("tinv.fx.spot"));
  });

  it("(a4) groups ageing KPIs per currency, accounting currency first, never summed", async () => {
    serveFx({ report: [items.usd, items.jpy, items.eur] });
    visit("trade-reports?company=DEFAULT");
    await screen.findByRole("button", { name: "INV-JPY" });
    const groups = [...document.querySelectorAll<HTMLElement>("section.trpt-currency")];
    expect(groups.map((group) => group.getAttribute("aria-label"))).toEqual(["EUR", "JPY", "USD"]);
    const emphasis = (group: HTMLElement) => group.querySelector(".kpi.emphasis")?.textContent;
    await waitFor(() => expect(emphasis(groups[2] as HTMLElement)).toContain("1,234.50 USD"));
    expect(emphasis(groups[0] as HTMLElement)).toContain("43.21");
    expect(emphasis(groups[1] as HTMLElement)).toContain("1,235 JPY");
    expect(document.body.textContent).not.toContain("55.56");
    expect(document.body.textContent).not.toContain("1,277.71");
  });

  it.each([
    [-1234, "tinv.fx.realizedLoss"],
    [987, "tinv.fx.realizedGain"],
  ] as const)(
    "(a5) previews and confirms a USD cancel with its realized %s",
    async (realized, key) => {
      const api = serveFx({ realized });
      visit("trade-adjustments");
      await screen.findByLabelText(t("tadj.kind"));
      kind("cancel");
      const usd = await screen.findByRole<HTMLOptionElement>("option", { name: /INV-USD ·/u });
      expect(usd.disabled).toBe(false);
      expect(usd.textContent).toContain("1,234.50 USD");
      fireEvent.change(screen.getByLabelText(t("tadj.source")), { target: { value: ids.usd } });
      fireEvent.change(screen.getByLabelText(t("tadj.reason")), {
        target: { value: "Fictional" },
      });
      fireEvent.click(screen.getByRole("button", { name: t("tinv.preview") }));
      const confirm = await screen.findByRole("button", { name: t("tadj.confirm") });
      await waitFor(() => expect(confirm.matches(":disabled")).toBe(false));
      expect(api.previews()[0]?.body).toContain(ids.usd);
      const kpi = (await screen.findByText(fx(key))).closest(".kpi");
      expect(kpi?.textContent).toContain(realized < 0 ? "12.34" : "9.87");
      expect(screen.getAllByText(/1,234\.50 USD/u).length).toBeGreaterThan(0);
      fireEvent.click(confirm);
      await waitFor(() => expect(api.posts()).toHaveLength(1));
      expect(api.posts()[0]?.body).toContain(ids.usd);
    },
  );

  it("(x1) keeps a previewed USD cancel through language, theme and teaching changes", async () => {
    const api = serveFx({});
    visit("trade-adjustments");
    await screen.findByLabelText(t("tadj.kind"));
    kind("cancel");
    await screen.findByRole("option", { name: /INV-USD ·/u });
    fireEvent.change(screen.getByLabelText(t("tadj.source")), { target: { value: ids.usd } });
    fireEvent.change(screen.getByLabelText(t("tadj.reason")), { target: { value: "Fictional" } });
    fireEvent.click(screen.getByRole("button", { name: t("tinv.preview") }));
    await screen.findByText(fx("tinv.fx.realizedLoss"));
    const before = api.requests.length;
    const select = (id: string, value: string) =>
      fireEvent.change(document.querySelector(`#workspace-${id}`) as HTMLElement, {
        target: { value },
      });
    select("language", "en");
    select("theme", "green");
    fireEvent.click(document.querySelector("#workspace-teaching") as HTMLElement);
    expect(await screen.findByText(fx("tinv.fx.realizedLoss", "en"))).toBeTruthy();
    expect(screen.getByLabelText<HTMLInputElement>(t("tadj.reason", "en")).value).toBe("Fictional");
    expect(screen.getByLabelText<HTMLSelectElement>(t("tadj.source", "en")).value).toBe(ids.usd);
    expect(api.requests.slice(before)).toEqual([]);
  });

  it("(a5) shows no realized line for an accounting-currency action", async () => {
    serveFx({});
    visit("trade-adjustments", "en");
    await screen.findByLabelText(t("tadj.kind", "en"));
    kind("cancel", "en");
    await screen.findByRole("option", { name: /INV-EUR ·/u });
    fireEvent.change(screen.getByLabelText(t("tadj.source", "en")), {
      target: { value: ids.eur },
    });
    fireEvent.change(screen.getByLabelText(t("tadj.reason", "en")), {
      target: { value: "Fictional" },
    });
    fireEvent.click(screen.getByRole("button", { name: t("tinv.preview", "en") }));
    const confirm = await screen.findByRole("button", { name: t("tadj.confirm", "en") });
    await waitFor(() => expect(confirm.matches(":disabled")).toBe(false));
    expect(screen.queryByText(fx("tinv.fx.realizedLoss", "en"))).toBeNull();
    expect(screen.queryByText(fx("tinv.fx.realizedGain", "en"))).toBeNull();
  });
});
