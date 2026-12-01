// INV-12 (design/inventory-design.md §15.11, D707): physical returns on the adjustments page.
import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { tradeActionCommandSchema, type TradeActionCommandDto } from "@erp/core/contracts";
import { App } from "../src/App.tsx";
import { label, type LabelKey } from "../src/ui/index.ts";
import { returnLabels } from "../src/ui/inventory-return-labels.ts";
import { company, fingerprint, response, t, uuid } from "./support/trade-invoice-fixtures.ts";

const totals = { gross: 11300, net: 10000, tax: 1300 };
const remaining = { remainingGross: 11300, remainingNet: 10000, remainingTax: 1300 };
const dates = { accountingDate: "2026-01-20", documentDate: "2026-01-18", dueDate: "2026-02-17" };
const invoice = (itemId: string, externalNo: string) => ({
  ...{ kind: "invoice" as const, itemId, side: "AR" as const, party: "C1", externalNo },
  ...{ controlAccount: "1100", dimensions: {}, currency: "CNY", status: "open" as const },
  segments: [{ dimensions: {}, gross: 11300, remainingGross: 11300 }],
  ...{ discountDate: "2026-01-25", discountPercent: "0", allowPartialDiscount: false },
  ...{ ...dates, ...totals, ...remaining, revision: 3 },
});
const plainItem = invoice(uuid(1), "INV-1");
const stocked = { ...plainItem, stockLines: ["L1"] };
const plain = { ...invoice(uuid(2), "INV-2"), stockLines: [] };
type CreditLine = { sourceLineId: string; returnCost?: number; marginEffect?: number };
type Answer = (command: TradeActionCommandDto) => Response;
const tr = (language: "zh" | "en", key: Exclude<LabelKey, "shell.httpError">) =>
  label(language, key);

const journalLine = (account: string, debit: number, credit: number) => ({
  ...{ account, debit, credit, dimensions: {}, dimensionOrigins: {}, role: "business" },
  ...{ suspense: null, historical: null, balancing: null, group: null },
});
const journal = (command: TradeActionCommandDto) => ({
  ...{ version: 1, company: "DEFAULT", currency: "CNY", scale: 2, draftId: command.actionId },
  ...{ draftRevision: 0, sourceRef: `TRADE-CREDIT:${command.actionId}` },
  ...{ date: command.accountingDate, documentDate: command.documentDate },
  ...{ taxDate: command.taxDate, module: "TRADE", memo: "Fictional action" },
  ...{ operation: "journal", originalId: null },
  journals: [
    {
      ...{ kind: "normal", role: "normal", debit: 1130, credit: 1130 },
      lines: [journalLine("6001", 1130, 0), journalLine("1100", 0, 1130)],
    },
  ],
});
const preview = (command: TradeActionCommandDto, creditLines: CreditLine[]) =>
  response({
    ...{ fingerprint, kind: command.kind, gross: 1130, links: [stocked.itemId] },
    changes: [{ before: plainItem, after: plainItem }],
    creditLines: creditLines.map((line) => ({
      ...{ quantity: "4", net: 400, tax: 52, deductibleTax: 0 },
      ...line,
    })),
    journal: journal(command),
  });
const rejection = (params: Record<string, string>) =>
  response(
    {
      code: "INVALID_REQUEST",
      messageKey: "api.error.invalidInput",
      params,
      fieldErrors: [{ path: "lines.0.quantity", messageKey: "api.error.tradeDocument.x" }],
      requestId: uuid(9),
      retryable: false,
    },
    400,
  );

function mockApi(answer: Answer = (command) => preview(command, [])) {
  const previews: TradeActionCommandDto[] = [];
  vi.stubGlobal(
    "fetch",
    vi.fn<typeof fetch>().mockImplementation(async (path, init) => {
      const url = String(path);
      if (url.startsWith("/api/v1/companies"))
        return response({ items: [company], nextCursor: null });
      if (url.startsWith("/api/v1/trade/open-items"))
        return response({ items: [stocked, plain], nextCursor: null });
      if (url === "/api/v1/trade/actions/preview") {
        const command = tradeActionCommandSchema.parse(JSON.parse(String(init?.body)));
        previews.push(command);
        return answer(command);
      }
      throw new Error(`Unexpected request ${url}`);
    }),
  );
  return previews;
}
const requests = () => vi.mocked(fetch).mock.calls.length;
const tags = () => screen.queryAllByText(returnLabels.zh.returnTag);
const change = (element: HTMLElement, value: string) =>
  fireEvent.change(element, { target: { value } });

async function openCredit(source = stocked.itemId) {
  render(<App />);
  change(await screen.findByLabelText(t("tadj.kind")), "credit");
  await screen.findByRole("option", { name: /INV-1/ });
  change(screen.getByLabelText(t("tadj.source")), source);
}
function fillLine(index: number, sourceLineId: string, quantity = "4") {
  change(screen.getAllByLabelText(t("tadj.sourceLine"))[index], sourceLineId);
  change(screen.getAllByLabelText(t("tinv.quantity"))[index], quantity);
}
function runPreview(language: "zh" | "en" = "zh") {
  fireEvent.click(screen.getByRole("button", { name: tr(language, "tinv.preview") }));
}
async function previewLines(previews: TradeActionCommandDto[]) {
  const count = previews.length;
  runPreview();
  await waitFor(() => expect(previews).toHaveLength(count + 1));
  const command = previews[count];
  return command.kind === "credit" ? command.lines : [];
}

beforeEach(() => {
  localStorage.clear();
  sessionStorage.clear();
  window.history.replaceState(null, "", "/#/trade-adjustments");
});
afterEach(() => {
  vi.unstubAllGlobals();
  sessionStorage.clear();
  localStorage.clear();
  window.history.replaceState(null, "", "/");
});

describe("inventory returns on the adjustments page", () => {
  it("return tag and command: only stock lines carry the tag and movement, with no extra request", async () => {
    const previews = mockApi();
    await openCredit();
    const before = requests();
    fillLine(0, "L1");
    fireEvent.click(screen.getByRole("button", { name: t("tadj.addLine") }));
    fillLine(1, "L2", "1");
    expect(tags()).toHaveLength(1);
    expect(tags()[0].closest(".tadj-line")?.querySelector("input")?.value).toBe("L1");
    expect(await previewLines(previews)).toEqual([
      { sourceLineId: "L1", quantity: "4", movement: "return" },
      { sourceLineId: "L2", quantity: "1" },
    ]);
    // The preview is the only request: the stock lines came with the open items already loaded.
    expect(requests() - before).toBe(1);
  });

  it("return type follows draft: a changed line or invoice drops the tag and movement", async () => {
    const previews = mockApi();
    await openCredit();
    fillLine(0, "L1");
    expect(tags()).toHaveLength(1);
    fillLine(0, "L2");
    expect(tags()).toHaveLength(0);
    expect(await previewLines(previews)).toEqual([{ sourceLineId: "L2", quantity: "4" }]);
    fillLine(0, "L1");
    expect(tags()).toHaveLength(1);
    change(screen.getByLabelText(t("tadj.source")), plain.itemId);
    expect(tags()).toHaveLength(0);
    expect(await previewLines(previews)).toEqual([{ sourceLineId: "L1", quantity: "4" }]);
  });

  it("return columns: shown with the preview's values only when a stock line is credited", async () => {
    let lines: CreditLine[] = [
      { sourceLineId: "L1", returnCost: 300, marginEffect: -100 },
      { sourceLineId: "L2" },
    ];
    const previews = mockApi((command) => preview(command, lines));
    await openCredit();
    fillLine(0, "L1");
    await previewLines(previews);
    const table = (await screen.findByRole("region", { name: t("tadj.result") })).querySelector(
      ".tadj-credit",
    ) as HTMLElement;
    const headers = within(table)
      .getAllByRole("columnheader")
      .map((cell) => cell.textContent);
    expect(headers.slice(-2)).toEqual([returnLabels.zh.returnCost, returnLabels.zh.marginEffect]);
    const cells = (row: number) =>
      [...table.querySelectorAll("tbody tr")[row].querySelectorAll("td")].map(
        (cell) => cell.textContent,
      );
    expect(cells(0).slice(-2)).toEqual(["3.00", "-1.00"]);
    expect(cells(1).slice(-2)).toEqual(["—", "—"]);

    lines = [{ sourceLineId: "L2" }];
    fillLine(0, "L2");
    await previewLines(previews);
    const plainTable = (
      await screen.findByRole("region", { name: t("tadj.result") })
    ).querySelector(".tadj-credit") as HTMLElement;
    expect(within(plainTable).getAllByRole("columnheader")).toHaveLength(4);
    expect(plainTable.textContent).not.toContain(returnLabels.zh.returnCost);
  });

  it.each(["zh", "en"] as const)(
    "rejections: %s messages, their values and later credits as text",
    async (language) => {
      const later = [
        "00000000-0000-4000-8000-00000000000a",
        "00000000-0000-4000-8000-00000000000b",
      ];
      mockApi((command) =>
        command.kind === "cancel"
          ? rejection({
              reason: "INVENTORY_CANCEL_ORDER",
              laterDocuments: "",
              laterCredits: later.join(","),
            })
          : rejection({
              reason: "INVENTORY_RETURN_LAYER_SHORT",
              product: "STOCK-A",
              available: "3",
              required: "4",
            }),
      );
      await openCredit();
      fillLine(0, "L1");
      if (language === "en") change(screen.getByLabelText(t("shell.language")), "en");
      runPreview(language);
      const short = await screen.findByRole("alert");
      const r = returnLabels[language];
      expect(short.textContent).toContain(r.layerShort);
      for (const key of ["tinv.inventory.available", "tinv.inventory.required"] as const)
        expect(short.textContent).toContain(tr(language, key));
      expect(short.textContent).toMatch(/STOCK-A.*3.*4/u);

      change(screen.getByLabelText(tr(language, "tadj.kind")), "cancel");
      change(screen.getByLabelText(tr(language, "tadj.source")), stocked.itemId);
      change(screen.getByLabelText(tr(language, "tadj.reason")), "Fictional correction");
      runPreview(language);
      await waitFor(() => expect(screen.getByRole("alert").textContent).toContain(r.laterCredits));
      // Credits only: the headline names credits too, and no later-invoice fact is listed.
      const order = screen.getByRole("alert");
      expect(order.textContent).toContain(r.cancelOrder);
      expect(order.textContent).not.toContain(tr(language, "tinv.inventory.laterInvoices"));
      expect(order.textContent).toContain(later.join(", "));
      expect(within(order).queryByRole("link")).toBeNull();
    },
  );
});
