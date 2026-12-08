import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { App } from "../src/App.tsx";
import { interpretLabels } from "../src/ai-interpret/interpret-labels.ts";
import { type Language, preferenceStorageKey } from "../src/ui/index.ts";
import { detailLabel } from "../src/ui/trade-invoice-detail-labels.ts";
import {
  detail,
  documentId,
  error,
  type Reply,
  response,
  serve,
  setUpInvoicePageTests,
} from "./support/trade-invoice-fixtures.ts";

// AI-21 AC9 (D1038): the invoice detail carries ✦ in its top row before Close once the detail has
// loaded, whether it opens from the list or from `?invoice=`; ✦ sends the invoice id and its month,
// Esc closes the panel and returns the focus without closing the dialog, and the disclosure lists
// every whitelist category and what is withheld.
setUpInvoicePageTests();
afterEach(() => window.localStorage.clear());

const answer = "演示解读：合成回答";
const opens = { zh: "✦ AI 解读这张发票", en: "✦ Interpret this invoice" } as const;

/** The invoice page with the demo AI answering; returns the interpret bodies sent. */
function openPage(language: Language, theme: "red" | "green", reply?: Reply) {
  const teaching = theme === "green";
  window.localStorage.setItem(preferenceStorageKey, JSON.stringify({ language, theme, teaching }));
  const sent: unknown[] = [];
  const served = serve(detail(), reply);
  const fallback = served.fetchMock.getMockImplementation() as typeof fetch;
  served.fetchMock.mockImplementation(async (path, init) => {
    const url = String(path);
    if (url === "/api/v1/ai/status")
      return response({ provider: "demo", modes: ["draft", "explain", "intent", "interpret"] });
    if (url === "/api/v1/ai/interpret") {
      sent.push(JSON.parse(String(init?.body)));
      return response({ status: "answer", text: answer });
    }
    return fallback(path, init);
  });
  render(<App />);
  return sent;
}

const dialogOf = (language: Language) =>
  screen.findByRole("dialog", { name: `${detailLabel(language, "tinv.detail.title")} · INV-1` });

async function openFromList(language: Language) {
  const button = await screen.findByRole("button", {
    name: `${detailLabel(language, "tinv.detail.open")} INV-1`,
  });
  button.focus();
  fireEvent.click(button);
  return dialogOf(language);
}

/** ✦ sits in the dialog's top row right before Close; opens, answers and closes on Esc. */
async function interpret(language: Language, dialog: HTMLElement) {
  const opener = await within(dialog).findByRole("button", { name: opens[language] });
  expect(opener.parentElement?.className).toBe("tinv-detail-head");
  expect(opener.nextElementSibling?.textContent).toBe(detailLabel(language, "tinv.detail.close"));
  opener.focus();
  fireEvent.click(opener);
  const text = interpretLabels[language];
  const aside = await within(dialog).findByRole("complementary", { name: text.title });
  expect(within(aside).getByText(text.scopes.tradeInvoice.summary)).toBeTruthy();
  fireEvent.click(await within(aside).findByRole("button", { name: `✦ ${text.demoSend}` }));
  await within(aside).findByText(answer);
  fireEvent.keyDown(aside, { key: "Escape" });
  expect(screen.queryByRole("complementary", { name: text.title })).toBeNull();
  expect(document.activeElement).toBe(opener);
  expect((dialog as HTMLDialogElement).open).toBe(true);
  expect(screen.getByRole("dialog")).toBe(dialog);
}

const bodyOf = (language: Language, teaching: boolean) => ({
  company: "DEFAULT",
  month: "2026-03",
  scope: { kind: "tradeInvoice", documentId },
  teaching,
  language,
});

describe.each([
  ["zh", "red"],
  ["en", "green"],
] as const)("invoice ✦ in %s on %s", (language, theme) => {
  it("opens from the list and sends the invoice id and its month", async () => {
    const sent = openPage(language, theme);
    await interpret(language, await openFromList(language));
    expect(sent).toEqual([bodyOf(language, theme === "green")]);
  });
});

it("opens from the ?invoice= deep link", async () => {
  window.history.replaceState(null, "", `/#/trade-invoices?company=DEFAULT&invoice=${documentId}`);
  const sent = openPage("zh", "red");
  await interpret("zh", await dialogOf("zh"));
  expect(sent).toEqual([bodyOf("zh", false)]);
});

// D1039 ①: the dialog's Esc guard lets Esc inside the panel close only the panel; Esc elsewhere in
// the dialog still closes the dialog.
it("closes only the panel on Esc inside it, then the dialog on Esc outside it", async () => {
  openPage("zh", "red");
  const dialog = await openFromList("zh");
  fireEvent.click(await within(dialog).findByRole("button", { name: opens.zh }));
  const text = interpretLabels.zh;
  const aside = await within(dialog).findByRole("complementary", { name: text.title });
  fireEvent.keyDown(within(aside).getByRole("textbox"), { key: "Escape" });
  expect(screen.queryByRole("complementary", { name: text.title })).toBeNull();
  expect(screen.getByRole("dialog")).toBe(dialog);
  fireEvent.keyDown(dialog, { key: "Escape" });
  await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
});

it.each([
  ["loading", () => new Promise<Response>(() => {}), "tinv.detail.loading"],
  ["not found", () => error(404, "NOT_FOUND"), "tinv.detail.notFound"],
  ["an error", () => error(500, "INTERNAL"), "tinv.detail.error"],
] as const satisfies readonly (readonly [string, Reply, string])[])(
  "shows no ✦ while %s",
  async (_, reply, key) => {
    openPage("zh", "red", reply);
    const dialog = await openFromList("zh");
    await within(dialog).findByText(detailLabel("zh", key), { exact: false });
    expect(within(dialog).queryByRole("button", { name: opens.zh })).toBeNull();
  },
);

/** AI-21's whitelist by category (task book §2.1), each with the words the disclosure uses. */
const whitelist = {
  question: ["你的追问", "Your question"],
  teaching: ["教学模式", "teaching flag"],
  language: ["界面语言", "language"],
  side: ["采购 / 销售方向", "purchase / sales side"],
  currency: ["币种", "currency"],
  accountingDate: ["记账日期", "accounting date"],
  documentDate: ["单据日期", "document date"],
  dueDate: ["到期日", "due date"],
  discount: ["现金折扣截止日与折扣率", "cash-discount date and rate"],
  businessDay: ["营业日", "business day"],
  status: ["未结状态", "open-item status"],
  overdueDays: ["逾期天数", "days overdue"],
  poMatch: ["订单匹配状态", "order-match status"],
  fromOrder: ["是否来自订单", "whether it came from an order"],
  aiFilled: ["是否由 AI 起草", "whether AI drafted it"],
  totals: ["不含税 / 税额 / 价税合计", "net / tax / gross totals"],
  remaining: ["剩余未结金额", "open remainder"],
  settlements: ["收付款笔数与金额（含现金折扣）", "payments (including cash discounts)"],
  actions: ["各类调整", "each adjustment"],
  lineCount: ["总行数", "line count"],
  lines: ["前 10 行的数量、单价、折扣、税率与金额", "tax rate and amounts of the first 10 lines"],
  omittedLines: ["未列出的行数", "lines are not listed"],
} as const;
const withheld = [
  "不含发票号、往来单位、产品、科目、税码与订单号。",
  "No invoice number, party, products, accounts, tax codes or order number.",
];

it("discloses every whitelist category in both languages, and names what is withheld", () => {
  for (const [index, language] of (["zh", "en"] as const).entries()) {
    const { summary, detail: more } = interpretLabels[language].scopes.tradeInvoice;
    const disclosure = `${summary} ${more}`;
    for (const words of Object.values(whitelist)) expect(disclosure).toContain(words[index]);
    expect(summary).toContain(withheld[index]);
  }
});

it("has the tradeInvoice disclosure in both languages with no missing key", () => {
  const keys = (language: Language) => Object.keys(interpretLabels[language].scopes.tradeInvoice);
  expect(keys("zh").sort()).toEqual(["detail", "summary"]);
  expect(keys("en").sort()).toEqual(keys("zh").sort());
  for (const language of ["zh", "en"] as const)
    for (const value of Object.values(interpretLabels[language].scopes.tradeInvoice))
      expect(value.trim()).not.toBe("");
});
