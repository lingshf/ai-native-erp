import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { TradeSettlementCommandDto } from "@erp/core/contracts";
import { App } from "../src/App.tsx";
import { settlementAiLabels } from "../src/trade-settlements/settlement-ai-labels.ts";
import { label, type LabelKey, preferenceStorageKey } from "../src/ui/index.ts";

// AI-08 (D866) AC7/AC8: putting a suggestion into the selection is the manual tick, in the same
// sessionStorage draft; a non-empty selection asks first; Esc returns focus to the button.
const ids = ["00000000-0000-4000-8000-000000000001", "00000000-0000-4000-8000-000000000002"];
const previewId = "11111111-1111-4111-8111-111111111111";
const company = {
  ...{ code: "DEFAULT", name: "Fictional", currency: "CNY", scale: 2 },
  ...{ year: 2026, closeMode: "annual", revision: 1 },
};
const item = (index: number, gross: number) => ({
  kind: "invoice",
  segments: [{ dimensions: {}, gross, remainingGross: gross }],
  itemId: ids[index],
  ...{ side: "AP", party: "V1", externalNo: `INV-${index + 1}`, controlAccount: "2100" },
  ...{ dimensions: {}, currency: "CNY", accountingDate: "2026-01-20", documentDate: "2026-01-18" },
  ...{ dueDate: `2026-02-1${index}`, discountDate: "2026-01-25", discountPercent: "0" },
  ...{ allowPartialDiscount: true, gross, net: gross, tax: 0, remainingGross: gross },
  ...{ remainingNet: gross, remainingTax: 0, status: "open", revision: 1 },
});
const items = [item(0, 11300), item(1, 5650)];
const zh = settlementAiLabels.zh;
const t = (key: Exclude<LabelKey, "shell.httpError">) => label("zh", key);
const json = (body: unknown) => new Response(JSON.stringify(body), { status: 200 });

function preview(command: TradeSettlementCommandDto) {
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

function candidate(date: string) {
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

type Answer = Record<string, unknown> | ((body: Record<string, unknown>) => unknown);
function mockApi(answer: Answer = (body) => candidate(String(body.date)), modes = ["match"]) {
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
        return json(typeof answer === "function" ? answer(body) : answer);
      }
      throw new Error(`Unexpected request ${url}`);
    }),
  );
  return asked;
}

const stored = (): TradeSettlementCommandDto =>
  JSON.parse(window.sessionStorage.getItem("erp.tradeSettlements.v1.DEFAULT") ?? "null").command;
const tick = (index: number) =>
  fireEvent.click(screen.getByLabelText(`${t("tset.select")} INV-${index + 1}`));
const aiButton = () => screen.getByRole("button", { name: `✦ ${zh.title}` });

async function chooseParty() {
  await screen.findByText("INV-1");
  fireEvent.change(screen.getByLabelText(t("tinv.party")), { target: { value: "V1" } });
}
async function suggest(amount = "169.50") {
  fireEvent.click(aiButton());
  const panel = await screen.findByRole("region", { name: `✦ ${zh.title}` });
  const send = within(panel).getByRole("button", { name: `✦ ${zh.send}` });
  fireEvent.change(within(panel).getByLabelText(zh.amount), { target: { value: amount } });
  await waitFor(() => expect(send.matches(":disabled")).toBe(false));
  fireEvent.click(send);
  await within(panel).findByText("先到期先核");
  return panel;
}

beforeEach(() => {
  window.localStorage.clear();
  window.sessionStorage.clear();
  window.history.replaceState(null, "", "/#/trade-settlements");
});
afterEach(() => {
  vi.unstubAllGlobals();
  window.sessionStorage.clear();
  window.history.replaceState(null, "", "/");
});

describe("AI settlement suggestion (AI-08)", () => {
  it("puts the candidate in as the manual tick would, keeps the draft's paymentId and survives a reload", async () => {
    const asked = mockApi();
    const view = render(<App />);
    expect(screen.queryByRole("button", { name: `✦ ${zh.title}` })).toBeNull();
    await chooseParty();
    tick(0);
    tick(1);
    const manual = stored();
    tick(0);
    tick(1);
    expect(stored().items).toEqual([]);
    const panel = await suggest();
    expect(asked).toEqual([
      {
        ...{ company: "DEFAULT", side: "AP", party: "V1", currency: "CNY" },
        ...{ date: manual.accountingDate, amount: "169.50", language: "zh" },
      },
    ]);
    expect(within(panel).getByText("169.50")).not.toBeNull();
    fireEvent.click(within(panel).getByRole("button", { name: zh.apply }));
    expect(stored()).toEqual(manual);
    expect(stored().paymentId).not.toBe(previewId);
    expect(within(panel).getByText(zh.applied)).not.toBeNull();
    expect(asked).toHaveLength(1);
    view.unmount();
    render(<App />);
    await screen.findByText("INV-1");
    expect(stored()).toEqual(manual);
    expect(screen.getByLabelText<HTMLInputElement>(`${t("tset.select")} INV-2`).checked).toBe(true);
  });

  it("asks before replacing a selection, keeps it on cancel, and Esc returns focus to the button", async () => {
    mockApi();
    render(<App />);
    await chooseParty();
    tick(0);
    const before = stored();
    const panel = await suggest();
    fireEvent.click(within(panel).getByRole("button", { name: zh.apply }));
    const confirm = within(panel).getByRole("alertdialog", { name: zh.replace });
    fireEvent.click(within(confirm).getByRole("button", { name: t("master.cancel") }));
    expect(stored()).toEqual(before);
    expect(within(panel).queryByRole("alertdialog")).toBeNull();
    fireEvent.click(within(panel).getByRole("button", { name: zh.apply }));
    fireEvent.click(within(panel).getByRole("button", { name: t("journal.replace") }));
    expect(stored().items.map((line) => line.itemId)).toEqual(ids);
    fireEvent.keyDown(panel, { key: "Escape" });
    expect(screen.queryByRole("region", { name: `✦ ${zh.title}` })).toBeNull();
    expect(document.activeElement).toBe(aiButton());
  });

  it("shows invalid reasons and the unconfigured state without changing the selection", async () => {
    const stale = "api.error.tradeDocument.stale";
    const issues = [
      { path: ["items", 1], code: "exceeds_remaining" },
      { path: [], code: stale },
    ];
    mockApi({ status: "invalid", issues });
    const view = render(<App />);
    await chooseParty();
    fireEvent.click(aiButton());
    const panel = await screen.findByRole("region", { name: `✦ ${zh.title}` });
    fireEvent.change(within(panel).getByLabelText(zh.amount), { target: { value: "1" } });
    const send = within(panel).getByRole("button", { name: `✦ ${zh.send}` });
    await waitFor(() => expect(send.matches(":disabled")).toBe(false));
    fireEvent.click(send);
    expect(await within(panel).findByText(zh.issues[stale] ?? "")).not.toBeNull();
    expect(within(panel).getByText(t("ai.response"))).not.toBeNull();
    expect(stored().items).toEqual([]);
    view.unmount();
    vi.unstubAllGlobals();
    mockApi(undefined, ["draft"]);
    render(<App />);
    await screen.findByText("INV-1");
    fireEvent.click(aiButton());
    const off = await screen.findByRole("region", { name: `✦ ${zh.title}` });
    await within(off).findByRole("link");
    expect(within(off).getByLabelText<HTMLInputElement>(zh.amount).disabled).toBe(true);
  });

  it("speaks English with the same keys in both languages", async () => {
    window.localStorage.setItem(
      preferenceStorageKey,
      JSON.stringify({ language: "en", theme: "green", teaching: false }),
    );
    mockApi();
    render(<App />);
    await screen.findByText("INV-1");
    fireEvent.change(screen.getByLabelText(label("en", "tinv.party")), { target: { value: "V1" } });
    const en = settlementAiLabels.en;
    fireEvent.click(screen.getByRole("button", { name: `✦ ${en.title}` }));
    const panel = await screen.findByRole("region", { name: `✦ ${en.title}` });
    expect(within(panel).getByLabelText(en.amount)).not.toBeNull();
    const keys = (value: object) => Object.keys(value).sort();
    expect(keys(en)).toEqual(keys(zh));
    expect(keys(en.issues)).toEqual(keys(zh.issues));
  });
});
