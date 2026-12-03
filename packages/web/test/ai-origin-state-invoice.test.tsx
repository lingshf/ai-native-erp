import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  type TradeInvoiceCommandDto,
  tradeInvoiceCommandSchema,
  tradeInvoiceConfirmSchema,
} from "@erp/core/contracts/trade-documents";
import { App } from "../src/App.tsx";
import { offerAiHandoff } from "../src/ai-handoff.ts";
import { eurCompany } from "./support/fx-interim-fixtures.ts";
import { currencyReply, invoicePreview } from "./support/fx-entry-fixtures.ts";
import { t, uuid } from "./support/trade-invoice-fixtures.ts";
import {
  clearAiHandoffs,
  companiesOf,
  filledBar,
  json,
  setLanguage,
  stubFetch,
  writesOf,
} from "./support/ai-origin.ts";

// AI-10 AC6 (D870): an invoice is confirmed with `aiFilled: true` only for the document the AI
// hand-off created; the same draft restored after a company switch or a reload is not AI-origin.
const branch = { ...eurCompany, code: "BRANCH", name: "Branch" };
const candidate = {
  ...{ company: "DEFAULT", documentId: uuid(90), side: "AP", party: "V1", externalInvoice: "" },
  ...{ currency: "EUR", accountingDate: "2026-07-03", documentDate: "2026-07-03" },
  ...{ taxDate: "2026-07-03", orderId: null, priceIncludesTax: false, rounding: "line" },
  ...{ headerDimensions: {}, matchingException: null },
  lines: [
    {
      ...{ lineId: "AI-1", product: "RENT", taxCode: null, quantity: "10", unitPrice: "20" },
      ...{ discountPercent: "0", taxableCharge: "0", orderLineId: null, dimensions: {} },
    },
  ],
} satisfies TradeInvoiceCommandDto;
const invoices = "/api/v1/trade/invoices";

function receiptOf(body: string) {
  const confirmation = tradeInvoiceConfirmSchema.parse(JSON.parse(body));
  const { documentId } = confirmation.command;
  return {
    ...{ company: "DEFAULT", documentId, fingerprint: confirmation.fingerprint },
    ...{ idempotencyKey: confirmation.idempotencyKey, sourceRef: `TRADE:${documentId}` },
    ...{ journalIds: [documentId], poMatch: "notApplicable", gross: 11300 },
    postedAt: "2026-07-03T00:00:00.000Z",
  };
}
function serveInvoices() {
  return stubFetch(
    (url) => currencyReply(url.split("?")[0] ?? "") ?? undefined,
    companiesOf(eurCompany, branch),
    (url, init) => {
      const path = url.split("?")[0] ?? "";
      const body = String(init?.body ?? "");
      if (path === `${invoices}/preview`) {
        const command = tradeInvoiceCommandSchema.parse(JSON.parse(body));
        return json(invoicePreview(command.documentId, null));
      }
      if (path === invoices && body) return json(receiptOf(body), 201);
      if (path === invoices) return json({ items: [], nextCursor: null });
      return undefined;
    },
  );
}
async function renderFilled() {
  const fetchMock = serveInvoices();
  act(() => offerAiHandoff({ company: "DEFAULT", page: "tradeInvoices", command: candidate }));
  const view = render(<App />);
  await screen.findByText(filledBar);
  return { fetchMock, view };
}
/** Previews and confirms the form; returns the confirm body and the previewed document id. */
async function confirmShown(fetchMock: ReturnType<typeof serveInvoices>) {
  fireEvent.click(await screen.findByRole("button", { name: t("tinv.preview") }));
  await screen.findByRole("region", { name: t("tinv.previewTitle") });
  fireEvent.click(screen.getByRole("button", { name: t("tinv.confirm") }));
  await waitFor(() => expect(writesOf(fetchMock, invoices)).toHaveLength(1));
  await screen.findByText(new RegExp(t("tinv.posted"), "u"));
  const previewed = writesOf(fetchMock, `${invoices}/preview`).at(-1)?.body;
  return { body: writesOf(fetchMock, invoices)[0]?.body, previewed };
}
const switchCompany = (code: string) =>
  fireEvent.change(document.getElementById("tinv-company") as HTMLSelectElement, {
    target: { value: code },
  });
const partyValue = () => screen.getByLabelText<HTMLInputElement>(t("tinv.party")).value;

beforeEach(() => {
  setLanguage("zh");
  window.history.replaceState(null, "", "/#/trade-invoices?company=DEFAULT");
  vi.spyOn(window, "confirm").mockReturnValue(true);
});
afterEach(() => {
  clearAiHandoffs();
  window.sessionStorage.clear();
  window.history.replaceState(null, "", "/");
});

describe("invoice AI origin (AC6)", () => {
  it("confirms the AI-created document with aiFilled", async () => {
    const { fetchMock } = await renderFilled();
    const { body, previewed } = await confirmShown(fetchMock);
    expect(body).toMatchObject({ confirmation: "POST", aiFilled: true });
    expect(body?.command).toMatchObject({ party: "V1", currency: "EUR" });
    expect(body?.command).toMatchObject({ documentId: previewed?.documentId });
    expect(screen.queryByText(filledBar)).toBeNull();
  });

  it("writes nothing when the hand-off is discarded", async () => {
    const { fetchMock } = await renderFilled();
    fireEvent.click(screen.getByRole("button", { name: t("tinv.discard") }));
    await waitFor(() => expect(screen.queryByText(filledBar)).toBeNull());
    expect(partyValue()).toBe("");
    expect(writesOf(fetchMock)).toEqual([]);
  });

  it("confirms the draft restored after a company switch without aiFilled", async () => {
    const { fetchMock } = await renderFilled();
    switchCompany("BRANCH");
    await waitFor(() => expect(partyValue()).toBe(""));
    switchCompany("DEFAULT");
    await waitFor(() => expect(partyValue()).toBe("V1"));
    expect(screen.queryByText(filledBar)).toBeNull();
    const { body } = await confirmShown(fetchMock);
    expect(body?.command).toMatchObject({ party: "V1", currency: "EUR" });
    expect(body).not.toHaveProperty("aiFilled");
  });

  it("confirms the draft restored after a reload (D835) without aiFilled", async () => {
    const { fetchMock, view } = await renderFilled();
    view.unmount();
    render(<App />);
    await waitFor(() => expect(partyValue()).toBe("V1"));
    expect(screen.queryByText(filledBar)).toBeNull();
    const { body } = await confirmShown(fetchMock);
    expect(body?.command).toMatchObject({ party: "V1", currency: "EUR" });
    expect(body).not.toHaveProperty("aiFilled");
  });
});
