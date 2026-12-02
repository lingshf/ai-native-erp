import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import {
  tradeInvoiceCommandSchema,
  tradeInvoiceConfirmSchema,
} from "@erp/core/contracts/trade-documents";
import type { z } from "zod";
import { App } from "../src/App.tsx";
import { label, preferenceStorageKey, type LabelKey } from "../src/ui/index.ts";
import { eurCompany } from "./support/fx-interim-fixtures.ts";
import { currencyReply, fxError, invoicePreview } from "./support/fx-entry-fixtures.ts";
import { response } from "./support/trade-invoice-fixtures.ts";

// FX-08b acceptance b1–b3: entering an invoice in USD — the rate line, the accounting-currency
// totals and the pinned `rate`; a missing rate and its link; a corrected rate previewed again.
type TradeInvoiceConfirmDto = z.infer<typeof tradeInvoiceConfirmSchema>;
const t = (key: Exclude<LabelKey, "shell.httpError">) => label("zh", key);

type Options = {
  /** The preview's rate version for a USD invoice; null answers FX_RATE_MISSING. */
  version?: () => number | null;
  /** The answer to a confirmation, before the receipt. */
  confirm?: (body: TradeInvoiceConfirmDto) => Response | null;
};
function serveInvoices({ version = () => 1, confirm = () => null }: Options = {}) {
  const posts: TradeInvoiceConfirmDto[] = [];
  const previews: string[] = [];
  const answer = (url: string, body: string) => {
    const path = url.split("?")[0] ?? "";
    if (path === "/api/v1/companies") return response({ items: [eurCompany], nextCursor: null });
    const currencies = currencyReply(path);
    if (currencies) return currencies;
    if (path === "/api/v1/trade/invoices/preview") {
      const command = tradeInvoiceCommandSchema.parse(JSON.parse(body));
      previews.push(command.currency);
      if (command.currency === "EUR") return response(invoicePreview(command.documentId, null));
      const current = version();
      if (current === null)
        return fxError("FX_RATE_MISSING", { currency: "USD", date: "2026-07-03" });
      return response(invoicePreview(command.documentId, current));
    }
    if (path === "/api/v1/trade/invoices" && body) {
      const confirmation = tradeInvoiceConfirmSchema.parse(JSON.parse(body));
      posts.push(confirmation);
      const rejected = confirm(confirmation);
      if (rejected) return rejected;
      const { documentId } = confirmation.command;
      const receipt = { company: "DEFAULT", documentId, fingerprint: confirmation.fingerprint };
      return response(
        {
          ...receipt,
          ...{ idempotencyKey: confirmation.idempotencyKey, sourceRef: `TRADE:${documentId}` },
          ...{ journalIds: [documentId], poMatch: "notApplicable", gross: 11300 },
          postedAt: "2026-07-03T00:00:00.000Z",
          ...(confirmation.rate && { fx: invoicePreview(documentId, 1).fx }),
        },
        201,
      );
    }
    if (path === "/api/v1/trade/invoices") return response({ items: [], nextCursor: null });
    return response({}, 404);
  };
  vi.stubGlobal(
    "fetch",
    vi
      .fn<typeof fetch>()
      .mockImplementation(async (path, init) => answer(String(path), String(init?.body ?? ""))),
  );
  return { posts, previews };
}

async function enterInvoice(currency: string) {
  render(<App />);
  const select = await screen.findByLabelText<HTMLSelectElement>("币种");
  fireEvent.focus(select);
  await within(select).findByRole("option", { name: "USD" });
  fireEvent.change(select, { target: { value: currency } });
  fireEvent.change(screen.getByLabelText(t("tinv.party")), { target: { value: "V1" } });
  fireEvent.change(screen.getByLabelText(t("tinv.externalInvoice")), {
    target: { value: "INV-1" },
  });
  fireEvent.change(screen.getByLabelText(`${t("tinv.product")} L1`), { target: { value: "RENT" } });
  fireEvent.change(screen.getByLabelText(`${t("tinv.unitPrice")} L1`), {
    target: { value: "100" },
  });
  return select;
}
const preview = () => fireEvent.click(screen.getByRole("button", { name: t("tinv.preview") }));
const confirm = () => fireEvent.click(screen.getByRole("button", { name: t("tinv.confirm") }));
const rateLine = (version: number) => `即期 0.91234567（2026-07-01 v${version}）`;

beforeEach(() => {
  window.history.replaceState(null, "", "/#/trade-invoices");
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

it("b1: a USD invoice shows the rate and accounting totals and pins the rate; EUR has neither", async () => {
  const { posts } = serveInvoices();
  const select = await enterInvoice("USD");
  const options = within(select)
    .getAllByRole("option")
    .map((option) => option.textContent);
  expect(options).toEqual(["EUR", "JPY", "USD"]);
  preview();
  const breakdown = await screen.findByRole("region", { name: t("tinv.previewTitle") });
  expect(within(breakdown).getAllByText("113.00 USD").length).toBeGreaterThan(0);
  expect(within(breakdown).getByText("103.09")).toBeTruthy();
  expect(screen.getByText(rateLine(1))).toBeTruthy();
  const accounting = screen.getByRole("region", { name: "会计币金额" });
  for (const amount of ["91.23 EUR", "11.86 EUR", "103.09 EUR"])
    expect(within(accounting).getByText(amount)).toBeTruthy();
  confirm();
  expect(
    await screen.findByText(new RegExp(`${t("tinv.posted")}.*113\\.00 USD`, "u")),
  ).toBeTruthy();
  expect(posts[0]?.command.currency).toBe("USD");
  expect(posts[0]?.rate).toEqual({ validFrom: "2026-07-01", version: 1 });

  await waitFor(() => expect(select.value).toBe("EUR"));
  await enterInvoiceAgain();
  preview();
  await screen.findByRole("region", { name: t("tinv.previewTitle") });
  expect(screen.queryByText(/即期/u)).toBeNull();
  expect(screen.queryByRole("region", { name: "会计币金额" })).toBeNull();
  confirm();
  await waitFor(() => expect(posts).toHaveLength(2));
  expect(posts[1]?.command.currency).toBe("EUR");
  expect(posts[1]).not.toHaveProperty("rate");
});

async function enterInvoiceAgain() {
  fireEvent.change(screen.getByLabelText(t("tinv.party")), { target: { value: "V1" } });
  fireEvent.change(screen.getByLabelText(t("tinv.externalInvoice")), {
    target: { value: "INV-2" },
  });
  fireEvent.change(screen.getByLabelText(`${t("tinv.product")} L1`), { target: { value: "RENT" } });
  fireEvent.change(screen.getByLabelText(`${t("tinv.unitPrice")} L1`), {
    target: { value: "100" },
  });
}

it("b2: a missing USD rate names the day and links to entering the spot rate", async () => {
  serveInvoices({ version: () => null });
  await enterInvoice("USD");
  preview();
  const alert = await screen.findByText(/2026-07-03 没有 USD 即期汇率/u);
  const link = within(alert).getByRole<HTMLAnchorElement>("link", { name: "去录入汇率" });
  expect(link.getAttribute("href")).toBe(
    "#/fx-rates?company=DEFAULT&type=spot&currency=USD&from=2026-07-03",
  );
  expect(screen.getByRole<HTMLButtonElement>("button", { name: t("tinv.confirm") }).disabled).toBe(
    true,
  );
});

it("b3: a corrected rate previews again, says so, waits, and the next confirmation pins it", async () => {
  let version = 1;
  const { posts, previews } = serveInvoices({
    version: () => version,
    confirm: (body) => {
      if (body.rate?.version !== 1) return null;
      version = 2;
      return fxError("FX_RATE_STALE");
    },
  });
  await enterInvoice("USD");
  preview();
  await screen.findByText(rateLine(1));
  confirm();
  expect(await screen.findByText("汇率已更正，已按新版本重新预览，请再确认")).toBeTruthy();
  expect(await screen.findByText(rateLine(2))).toBeTruthy();
  expect(previews).toEqual(["USD", "USD"]);
  expect(posts).toHaveLength(1);
  confirm();
  await waitFor(() => expect(posts).toHaveLength(2));
  expect(posts[1]?.rate).toEqual({ validFrom: "2026-07-01", version: 2 });
});
