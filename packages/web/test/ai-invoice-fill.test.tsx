import { act, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import {
  type TradeInvoiceCommandDto,
  tradeInvoiceCommandSchema,
} from "@erp/core/contracts/trade-documents";
import { App } from "../src/App.tsx";
import type { JournalDraftDto } from "@erp/core/contracts/journals";
import { offerAiHandoff, takeAiHandoff } from "../src/ai-handoff.ts";
import { preferenceStorageKey } from "../src/ui/index.ts";
import { eurCompany } from "./support/fx-interim-fixtures.ts";
import { currencyReply, invoicePreview } from "./support/fx-entry-fixtures.ts";
import { response, t, uuid } from "./support/trade-invoice-fixtures.ts";

// AI-03 (D853): an invoice candidate from the command bar fills a new unsaved invoice — currency
// and its FX-08b rate row included — and follows the journal page's hand-off rules.
const filledBar = "✦ 这些内容由 AI 填写，请核对后保存";
const candidateId = uuid(90);

function candidate(side: "AP" | "AR", currency: string, company = "DEFAULT") {
  return {
    company,
    documentId: candidateId,
    side,
    party: side === "AP" ? "V1" : "C1",
    externalInvoice: "",
    currency,
    accountingDate: "2026-07-03",
    documentDate: "2026-07-03",
    taxDate: "2026-07-03",
    orderId: null,
    priceIncludesTax: false,
    rounding: "line",
    headerDimensions: {},
    matchingException: null,
    lines: [
      {
        lineId: "AI-1",
        product: "RENT",
        taxCode: null,
        quantity: "10",
        unitPrice: "20",
        discountPercent: "0",
        taxableCharge: "0",
        orderLineId: null,
        dimensions: {},
      },
    ],
  } satisfies TradeInvoiceCommandDto;
}

function serveInvoices() {
  const previews: TradeInvoiceCommandDto[] = [];
  const answer = (path: string, body: string) => {
    if (path === "/api/v1/companies") return response({ items: [eurCompany], nextCursor: null });
    const currencies = currencyReply(path);
    if (currencies) return currencies;
    if (path === "/api/v1/trade/invoices/preview") {
      const command = tradeInvoiceCommandSchema.parse(JSON.parse(body));
      previews.push(command);
      const version = command.currency === "EUR" ? null : 1;
      return response(invoicePreview(command.documentId, version));
    }
    if (path === "/api/v1/trade/invoices") return response({ items: [], nextCursor: null });
    return response({}, 404);
  };
  vi.stubGlobal(
    "fetch",
    vi
      .fn<typeof fetch>()
      .mockImplementation(async (url, init) =>
        answer(String(url).split("?")[0] ?? "", String(init?.body ?? "")),
      ),
  );
  return previews;
}

const field = (name: string) => screen.getByLabelText<HTMLInputElement | HTMLSelectElement>(name);
const preview = () => fireEvent.click(screen.getByRole("button", { name: t("tinv.preview") }));

beforeEach(() => {
  window.history.replaceState(null, "", "/#/trade-invoices?company=DEFAULT");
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
  vi.restoreAllMocks();
  takeAiHandoff("journals", () => true);
  takeAiHandoff("tradeInvoices", () => true);
});

it("AC1: a USD AP candidate fills a new unsaved invoice whose preview shows the rate row", async () => {
  const previews = serveInvoices();
  offerAiHandoff({ company: "DEFAULT", page: "tradeInvoices", command: candidate("AP", "USD") });
  render(<App />);
  expect(await screen.findByText(filledBar)).toBeTruthy();
  expect(field(t("tinv.side")).value).toBe("AP");
  expect(field(t("tinv.party")).value).toBe("V1");
  expect(field("币种").value).toBe("USD");
  expect(field(`${t("tinv.product")} L1`).value).toBe("RENT");
  expect(field(`${t("tinv.unitPrice")} L1`).value).toBe("20");
  preview();
  expect(await screen.findByText("即期 0.91234567（2026-07-01 v1）")).toBeTruthy();
  expect(previews[0]?.currency).toBe("USD");
  expect(previews[0]?.lines[0]).toMatchObject({ lineId: "L1", quantity: "10", taxCode: null });
  expect(previews[0]?.documentId).not.toBe(candidateId);
  expect(screen.getByText(filledBar)).toBeTruthy();
});

it("AC1: a base-currency AR candidate fills AR without a rate row", async () => {
  const previews = serveInvoices();
  offerAiHandoff({ company: "DEFAULT", page: "tradeInvoices", command: candidate("AR", "EUR") });
  render(<App />);
  await screen.findByText(filledBar);
  expect(field(t("tinv.side")).value).toBe("AR");
  expect(field(t("tinv.party")).value).toBe("C1");
  expect(field("币种").value).toBe("EUR");
  preview();
  await screen.findByRole("region", { name: t("tinv.previewTitle") });
  expect(screen.queryByText(/即期/u)).toBeNull();
  expect(previews[0]?.side).toBe("AR");
});

it("AC2: another company's candidate is discarded with a notice and the form stays blank", async () => {
  serveInvoices();
  offerAiHandoff({ company: "B", page: "tradeInvoices", command: candidate("AP", "USD", "B") });
  render(<App />);
  expect(await screen.findByText("AI 内容属于另一家公司，已丢弃。")).toBeTruthy();
  expect(field(t("tinv.party")).value).toBe("");
  expect(screen.queryByText(filledBar)).toBeNull();
});

it("AC2: replacing unsaved input asks first; declining keeps it, accepting fills", async () => {
  serveInvoices();
  render(<App />);
  const party = await screen.findByLabelText<HTMLInputElement>(t("tinv.party"));
  fireEvent.change(party, { target: { value: "MINE" } });
  const ask = vi.spyOn(window, "confirm").mockReturnValueOnce(false).mockReturnValueOnce(true);
  const offer = () =>
    act(() =>
      offerAiHandoff({
        company: "DEFAULT",
        page: "tradeInvoices",
        command: candidate("AP", "USD"),
      }),
    );
  offer();
  expect(ask).toHaveBeenCalledWith(t("trade.leaveConfirm"));
  expect(field(t("tinv.party")).value).toBe("MINE");
  expect(screen.queryByText(filledBar)).toBeNull();
  offer();
  expect(await screen.findByText(filledBar)).toBeTruthy();
  expect(field(t("tinv.party")).value).toBe("V1");
  const lines = screen.getByLabelText(`${t("tinv.product")} L1`).closest("table");
  expect(lines && within(lines).queryByLabelText(`${t("tinv.product")} L2`)).toBeNull();
});

it("a journal hand-off is left for the journal page", async () => {
  serveInvoices();
  // Only the routing matters here, so the draft's content is not built out.
  offerAiHandoff({ company: "DEFAULT", page: "journals", draft: {} as JournalDraftDto });
  render(<App />);
  await screen.findByLabelText(t("tinv.party"));
  expect(screen.queryByText(filledBar)).toBeNull();
  expect(field(t("tinv.party")).value).toBe("");
});
