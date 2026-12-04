import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import {
  tradeSettlementCommandSchema,
  tradeSettlementConfirmSchema,
  type TradeSettlementCommandDto,
} from "@erp/core/contracts/trade-documents";
import type { z } from "zod";
import { App } from "../src/App.tsx";
import { label, preferenceStorageKey, type LabelKey } from "../src/ui/index.ts";
import { eurCompany, items, type OpenItem } from "./support/fx-interim-fixtures.ts";
import { currencyReply } from "./support/fx-entry-fixtures.ts";
import { usdRate } from "./support/fx-amounts-fixtures.ts";
import { response, setUpInvoicePageTests } from "./support/trade-invoice-fixtures.ts";

// FX-08b acceptance b5: a USD settlement — the server filters the open items by currency, a
// currency change asks before it clears the selection, and the preview shows the accounting-
// currency paid, discount and realized amounts (no gross) and the confirmation pins the rate.
setUpInvoicePageTests();
type Confirmation = z.infer<typeof tradeSettlementConfirmSchema>;
const t = (key: Exclude<LabelKey, "shell.httpError">) => label("zh", key);
const listed = [items.eur, items.jpy, items.usd];

const fx = (command: TradeSettlementCommandDto) =>
  command.currency === "EUR"
    ? {}
    : {
        fx: {
          ...{ rate: usdRate, settingsRevision: 1 },
          items: command.items.map(({ itemId }) => ({
            ...{
              itemId,
              histAccMinor: 112000,
              unrealizedAccMinor: 0,
              realizedAccMinor: -630,
              realizedEffect: "loss",
            },
            ...{ paidAccMinor: 112630, discountAccMinor: 0 },
          })),
        },
      };
function amounts(command: TradeSettlementCommandDto) {
  const allocations = command.items.map(({ itemId, revision, gross }) => ({
    ...{ itemId, revision, gross, net: gross, tax: 0, discount: 0, cash: gross },
    ...{ discountAvailable: false, discountDate: "2026-01-25", settledGross: gross },
    ...{ remainingGross: 0, remainingNet: 0, remainingTax: 0 },
  }));
  const gross = allocations.reduce((sum, allocation) => sum + allocation.gross, 0);
  return { gross, cash: gross, discount: 0, allocations, ...fx(command) };
}
const line = (account: string, debit: number, credit: number) => ({
  ...{ account, debit, credit, dimensions: {}, dimensionOrigins: {}, role: "business" },
  ...{ suspense: null, historical: null, balancing: null, group: null },
});
const journal = ({
  paymentId,
  accountingDate,
  documentDate,
  taxDate,
}: TradeSettlementCommandDto) => ({
  ...{ version: 1, company: "DEFAULT", currency: "EUR", scale: 2, draftId: paymentId },
  ...{ draftRevision: 0, sourceRef: `TRADE-PAY:${paymentId}`, date: accountingDate },
  ...{ documentDate, taxDate, module: "TRADE", memo: "AP V1", operation: "journal" },
  originalId: null,
  journals: [
    {
      ...{ kind: "normal", role: "normal", debit: 112630, credit: 112630 },
      lines: [line("2100", 112630, 0), line("1000", 0, 112630)],
    },
  ],
});

function serveSettlements() {
  const reads: string[] = [];
  const posts: Confirmation[] = [];
  const answer = (url: string, body: string) => {
    const [path = "", query = ""] = url.split("?");
    if (path === "/api/v1/companies") return response({ items: [eurCompany], nextCursor: null });
    const currencies = currencyReply(path);
    if (currencies) return currencies;
    if (path === "/api/v1/trade/open-items") {
      const currency = new URLSearchParams(query).get("currency");
      reads.push(currency ?? "");
      const page: OpenItem[] = listed.filter((item) => item.currency === currency);
      return response({ items: page, nextCursor: null });
    }
    if (path === "/api/v1/trade/settlements/preview") {
      const command = tradeSettlementCommandSchema.parse(JSON.parse(body));
      return response({
        fingerprint: "a".repeat(64),
        ...amounts(command),
        journal: journal(command),
      });
    }
    if (path === "/api/v1/trade/settlements") {
      const confirmation = tradeSettlementConfirmSchema.parse(JSON.parse(body));
      posts.push(confirmation);
      const { paymentId } = confirmation.command;
      return response(
        {
          ...amounts(confirmation.command),
          ...{ company: "DEFAULT", paymentId, idempotencyKey: confirmation.idempotencyKey },
          ...{ fingerprint: confirmation.fingerprint, sourceRef: `TRADE-PAY:${paymentId}` },
          ...{ journalIds: [paymentId], postedAt: "2026-01-25T10:00:00.000Z" },
        },
        201,
      );
    }
    if (path === "/api/v1/trade/business-day") return response({ businessDay: "2026-01-25" });
    return response({}, 404);
  };
  vi.stubGlobal(
    "fetch",
    vi
      .fn<typeof fetch>()
      .mockImplementation(async (path, init) => answer(String(path), String(init?.body ?? ""))),
  );
  return { reads, posts };
}

const currencySelect = async () => {
  const select = await screen.findByLabelText<HTMLSelectElement>("币种");
  fireEvent.focus(select);
  await within(select).findByRole("option", { name: "USD" });
  return select;
};
const selectItem = (externalNo: string) =>
  fireEvent.click(screen.getByLabelText(`${t("tset.select")} ${externalNo}`));

beforeEach(() => {
  window.history.replaceState(null, "", "/#/trade-settlements");
  localStorage.setItem(
    preferenceStorageKey,
    JSON.stringify({ language: "zh", theme: "red", teaching: false }),
  );
});
afterEach(() => {
  window.history.replaceState(null, "", "/");
  sessionStorage.clear();
  localStorage.clear();
  vi.unstubAllGlobals();
});

it("b5: USD lists only USD open items, asks before clearing them and pins the previewed rate", async () => {
  const { reads, posts } = serveSettlements();
  render(<App />);
  const select = await currencySelect();
  await screen.findByText("INV-EUR");
  fireEvent.change(screen.getByLabelText(t("tinv.party")), { target: { value: "V1" } });
  fireEvent.change(select, { target: { value: "USD" } });
  await screen.findByText("INV-USD");
  expect(reads).toEqual(["EUR", "USD"]);
  expect(screen.queryByText("INV-EUR")).toBeNull();
  expect(screen.queryByText("INV-JPY")).toBeNull();

  selectItem("INV-USD");
  fireEvent.change(select, { target: { value: "JPY" } });
  const dialog = await screen.findByRole("dialog", { name: "更换币种？" });
  fireEvent.keyDown(dialog, { key: "Escape" });
  await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
  expect(document.activeElement).toBe(select);
  expect(select.value).toBe("USD");
  expect(screen.getByLabelText<HTMLInputElement>(`${t("tset.select")} INV-USD`).checked).toBe(true);

  fireEvent.click(screen.getByRole("button", { name: t("tinv.preview") }));
  const accounting = await screen.findByRole("region", { name: "会计币金额" });
  expect(screen.getByText("即期 0.91234567（2026-07-01 v1）")).toBeTruthy();
  expect(within(accounting).getByText(/付款额/u).nextSibling?.textContent).toBe("1,126.30 EUR");
  expect(within(accounting).getByText(/现金折扣/u).nextSibling?.textContent).toBe("0.00 EUR");
  expect(within(accounting).getByText("已实现损失").nextSibling?.textContent).toBe("6.30 EUR");
  expect(accounting.textContent).not.toContain(t("tinv.gross"));

  fireEvent.click(screen.getByRole("button", { name: t("tset.confirm") }));
  await screen.findByRole("status");
  expect(posts[0]?.command.currency).toBe("USD");
  expect(posts[0]?.rate).toEqual({ validFrom: "2026-07-01", version: 1 });
});

it("b5: Change and clear switches the currency, clears the selection and reads that currency", async () => {
  const { reads } = serveSettlements();
  render(<App />);
  const select = await currencySelect();
  fireEvent.change(select, { target: { value: "USD" } });
  fireEvent.change(screen.getByLabelText(t("tinv.party")), { target: { value: "V1" } });
  await screen.findByText("INV-USD");
  selectItem("INV-USD");
  fireEvent.change(select, { target: { value: "JPY" } });
  const dialog = await screen.findByRole("dialog", { name: "更换币种？" });
  fireEvent.click(within(dialog).getByRole("button", { name: "更换并清空" }));
  await screen.findByText("INV-JPY");
  expect(select.value).toBe("JPY");
  expect(reads.at(-1)).toBe("JPY");
  expect(screen.getByLabelText<HTMLInputElement>(`${t("tset.select")} INV-JPY`).checked).toBe(
    false,
  );
});

it("(x1) keeps the USD currency and selection through language, theme and teaching changes", async () => {
  serveSettlements();
  render(<App />);
  const select = await currencySelect();
  fireEvent.change(select, { target: { value: "USD" } });
  fireEvent.change(screen.getByLabelText(t("tinv.party")), { target: { value: "V1" } });
  await screen.findByText("INV-USD");
  selectItem("INV-USD");
  const calls = () => vi.mocked(fetch).mock.calls.length;
  const before = calls();
  const workspace = (id: string, value: string) =>
    fireEvent.change(document.querySelector(`#workspace-${id}`) as HTMLElement, {
      target: { value },
    });
  workspace("language", "en");
  workspace("theme", "green");
  fireEvent.click(document.querySelector("#workspace-teaching") as HTMLElement);
  const selected = await screen.findByLabelText<HTMLInputElement>(
    `${label("en", "tset.select")} INV-USD`,
  );
  expect(selected.checked).toBe(true);
  expect(select.value).toBe("USD");
  expect(screen.queryByRole("dialog")).toBeNull();
  expect(calls()).toBe(before);
});
