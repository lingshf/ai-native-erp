// AI-08 (D866): the settlement page's fake API and steps, shared by the AI suggestion DOM tests.
import { fireEvent, screen, waitFor, within } from "@testing-library/react";
import { expect, vi } from "vitest";
import type { TradeSettlementCommandDto } from "@erp/core/contracts";
import { settlementAiLabels } from "../../src/trade-settlements/settlement-ai-labels.ts";
import { label, type LabelKey } from "../../src/ui/index.ts";
export const ids = ["00000000-0000-4000-8000-000000000001", "00000000-0000-4000-8000-000000000002"];
export const previewId = "11111111-1111-4111-8111-111111111111";
export const company = {
  ...{ code: "DEFAULT", name: "Fictional", currency: "CNY", scale: 2 },
  ...{ year: 2026, closeMode: "annual", revision: 1 },
};
export const item = (index: number, gross: number) => ({
  kind: "invoice",
  segments: [{ dimensions: {}, gross, remainingGross: gross }],
  itemId: ids[index],
  ...{ side: "AP", party: "V1", externalNo: `INV-${index + 1}`, controlAccount: "2100" },
  ...{ dimensions: {}, currency: "CNY", accountingDate: "2026-01-20", documentDate: "2026-01-18" },
  ...{ dueDate: `2026-02-1${index}`, discountDate: "2026-01-25", discountPercent: "0" },
  ...{ allowPartialDiscount: true, gross, net: gross, tax: 0, remainingGross: gross },
  ...{ remainingNet: gross, remainingTax: 0, status: "open", revision: 1 },
});
export const items = [item(0, 11300), item(1, 5650)];
export const zh = settlementAiLabels.zh;
export const t = (key: Exclude<LabelKey, "shell.httpError">) => label("zh", key);
export const json = (body: unknown) => new Response(JSON.stringify(body), { status: 200 });

export function preview(command: TradeSettlementCommandDto) {
  const gross = command.items.reduce((sum, line) => sum + line.gross, 0);
  const line = (account: string, debit: number, credit: number) => ({
    ...{ account, debit, credit, dimensions: {}, dimensionOrigins: {}, role: "business" },
    ...{ suspense: null, historical: null, balancing: null, group: null },
  });
  return {
    ...{ fingerprint: "a".repeat(64), gross, cash: gross, discount: 0 },
    allocations: command.items.map((selected) => ({
      ...{ itemId: selected.itemId, revision: 1, gross: selected.gross, net: selected.gross },
      ...{ tax: 0, discount: 0, cash: selected.gross, discountAvailable: false },
      ...{ discountDate: "2026-01-25", settledGross: selected.gross, remainingGross: 0 },
      ...{ remainingNet: 0, remainingTax: 0 },
    })),
    journal: {
      ...{ version: 1, company: "DEFAULT", currency: "CNY", scale: 2, draftId: previewId },
      ...{ draftRevision: 0, sourceRef: `TRADE-PAY:${previewId}`, date: command.accountingDate },
      ...{ documentDate: command.documentDate, taxDate: command.taxDate, module: "TRADE" },
      ...{ memo: "AP V1", operation: "journal", originalId: null },
      journals: [
        {
          ...{ kind: "normal", role: "normal", debit: gross, credit: gross },
          lines: [line("2100", gross, 0), line("1000", 0, gross)],
        },
      ],
    },
  };
}

export function candidate(date: string) {
  const command = {
    ...{
      company: "DEFAULT",
      paymentId: previewId,
      side: "AP" as const,
      party: "V1",
      currency: "CNY",
    },
    ...{ accountingDate: date, documentDate: date, taxDate: date },
    items: items.map(({ itemId, revision, remainingGross }) => ({
      ...{ itemId, revision, gross: remainingGross, takeDiscount: false },
    })),
  } as const;
  return {
    status: "candidate",
    items: items.map(({ itemId, externalNo, dueDate, revision, remainingGross }) => ({
      ...{ itemId, externalNo, dueDate, revision, gross: remainingGross },
    })),
    explanation: "先到期先核",
    preview: preview(command),
    previewCommand: command,
    previewOnly: ["paymentId"],
  };
}

export type Answer = Record<string, unknown> | ((body: Record<string, unknown>) => unknown);
/** The route's page-top notice after a suggestion is put in (its words stay inline there). */
export const appliedNotice = "由 AI 建议，请核对后再预览和保存";
/** Promises a request waits on before it answers, for late answers and a running preview. */
export type Holds = { suggest?: Promise<unknown>; preview?: Promise<unknown> };

export function mockApi(
  answer: Answer = (body) => candidate(String(body.date)),
  modes = ["match"],
  holds: Holds = {},
) {
  const asked: Record<string, unknown>[] = [];
  vi.stubGlobal(
    "fetch",
    vi.fn<typeof fetch>().mockImplementation(async (path, init) => {
      const url = String(path);
      if (url.startsWith("/api/v1/companies")) return json({ items: [company], nextCursor: null });
      if (url.startsWith("/api/v1/trade/open-items")) return json({ items, nextCursor: null });
      if (url === "/api/v1/ai/status") return json({ provider: "demo", modes });
      if (url === "/api/v1/ai/settlement-suggest") {
        const body = JSON.parse(String(init?.body)) as Record<string, unknown>;
        asked.push(body);
        await holds.suggest;
        return json(typeof answer === "function" ? answer(body) : answer);
      }
      if (url === "/api/v1/trade/settlements/preview") {
        await holds.preview;
        return json(preview(JSON.parse(String(init?.body)) as TradeSettlementCommandDto));
      }
      throw new Error(`Unexpected request ${url}`);
    }),
  );
  return asked;
}

export const stored = (): TradeSettlementCommandDto =>
  JSON.parse(window.sessionStorage.getItem("erp.tradeSettlements.v1.DEFAULT") ?? "null").command;
export const tick = (index: number) =>
  fireEvent.click(screen.getByLabelText(`${t("tset.select")} INV-${index + 1}`));
export const aiButton = () => screen.getByRole("button", { name: `✦ ${zh.title}` });

export async function chooseParty() {
  await screen.findByText("INV-1");
  fireEvent.change(screen.getByLabelText(t("tinv.party")), { target: { value: "V1" } });
}
export async function suggest(amount = "169.50") {
  fireEvent.click(aiButton());
  const panel = await screen.findByRole("region", { name: `✦ ${zh.title}` });
  const send = within(panel).getByRole("button", { name: `✦ ${zh.send}` });
  fireEvent.change(within(panel).getByLabelText(zh.amount), { target: { value: amount } });
  await waitFor(() => expect(send.matches(":disabled")).toBe(false));
  fireEvent.click(send);
  await within(panel).findByText("先到期先核");
  return panel;
}
