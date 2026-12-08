import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { App } from "../src/App.tsx";
import { interpretLabels } from "../src/ai-interpret/interpret-labels.ts";
import { type Language, preferenceStorageKey } from "../src/ui/index.ts";
import { orderLabel, type TradeOrderKey } from "../src/ui/trade-order-labels.ts";
import { emptyList, response, stubApi } from "./trade-orders-fixtures.ts";

// AI-19 AC9 (D1026): ✦ sits on the first row of the order list FastTab's content, above the filter
// bar and outside the FastTab's title button, and sends the filters applied in the address — not
// the unapplied inputs — and nothing once they are cleared. It opens and closes from the keyboard
// with the focus back on it, in both languages and themes, and the disclosure names every
// whitelist category and what is withheld.
beforeEach(() => window.history.replaceState(null, "", "/#/trade-orders"));
afterEach(() => {
  window.history.replaceState(null, "", "/");
  window.localStorage.clear();
  window.sessionStorage.clear();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

const opens = { zh: "✦ AI 解读当前列表", en: "✦ Interpret this list" } as const;
const answer = "演示解读：合成回答";

/** The orders page at `search` with the demo AI answering; returns the interpret bodies sent. */
function openPage(language: Language, theme: "red" | "green", search: string) {
  const teaching = theme === "green";
  window.localStorage.setItem(preferenceStorageKey, JSON.stringify({ language, theme, teaching }));
  window.history.replaceState(null, "", `/#/trade-orders${search}`);
  stubApi(() => response({}, 404), emptyList);
  const fallback = globalThis.fetch;
  const sent: unknown[] = [];
  vi.stubGlobal("fetch", async (path: RequestInfo | URL, init?: RequestInit) => {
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

/** A key press as FOCUS-03 writes it: keydown on the focused button, then the browser's click. */
function press(button: HTMLElement) {
  button.focus();
  fireEvent.keyDown(button, { key: "Enter" });
  fireEvent.click(button);
}

/** Opens ✦ from the keyboard, sends, reads the answer and closes on Escape. */
async function interpret(language: Language) {
  const opener = await screen.findByRole("button", { name: opens[language] });
  press(opener);
  const text = interpretLabels[language];
  const aside = await screen.findByRole("complementary", { name: text.title });
  expect(within(aside).getByText(text.scopes.tradeOrderList.summary)).toBeTruthy();
  press(await within(aside).findByRole("button", { name: `✦ ${text.demoSend}` }));
  await within(aside).findByText(answer);
  fireEvent.keyDown(aside, { key: "Escape" });
  expect(screen.queryByRole("complementary", { name: text.title })).toBeNull();
  expect(document.activeElement).toBe(opener);
  return opener;
}

const bodyOf = (month: string, filter: object, language: Language, teaching: boolean) => ({
  company: "DEFAULT",
  month,
  scope: { kind: "tradeOrderList", ...filter },
  teaching,
  language,
});
const applied = "?party=VENDOR&side=AP&from=2026-01-01&to=2026-02-28&invoicing=partial";
const appliedScope = {
  party: "VENDOR",
  side: "AP",
  from: "2026-01-01",
  to: "2026-02-28",
  invoicing: "partial",
};

describe.each([
  ["zh", "red"],
  ["en", "green"],
] as const)("order list ✦ in %s on %s", (language, theme) => {
  it("sits on the list's first content row, above the filters, and sends them", async () => {
    const sent = openPage(language, theme, applied);
    const opener = await interpret(language);
    expect(opener.parentElement?.closest("button")).toBeNull();
    const tab = opener.closest(".fasttab");
    const title = orderLabel(language, "tord.list");
    expect(tab?.querySelector("header h3")?.textContent).toBe(title);
    const form = screen.getByRole("form", { name: orderLabel(language, "tord.filter") });
    expect(tab?.contains(form)).toBe(true);
    expect(opener.compareDocumentPosition(form) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    expect(sent).toEqual([bodyOf("2026-02", appliedScope, language, theme === "green")]);
  });
});

it("ignores unapplied inputs, follows Apply (invoicing too) and sends no filter once cleared", async () => {
  const sent = openPage("zh", "red", applied);
  await interpret("zh");
  const zh = (key: TradeOrderKey) => orderLabel("zh", key);
  const change = (key: TradeOrderKey, value: string) =>
    fireEvent.change(screen.getByLabelText(zh(key)), { target: { value } });
  change("tord.filterSide", "AR");
  change("tord.invoicing", "full");
  await interpret("zh");
  fireEvent.click(screen.getByRole("button", { name: zh("tord.filterApply") }));
  await waitFor(() => expect(window.location.hash).toContain("invoicing=full"));
  await interpret("zh");
  fireEvent.click(screen.getByRole("button", { name: zh("tord.filterClear") }));
  await waitFor(() => expect(window.location.hash).not.toContain("invoicing"));
  await interpret("zh");
  const thisMonth = new Date().toISOString().slice(0, 7);
  expect(sent).toEqual([
    bodyOf("2026-02", appliedScope, "zh", false),
    bodyOf("2026-02", appliedScope, "zh", false),
    bodyOf("2026-02", { ...appliedScope, side: "AR", invoicing: "full" }, "zh", false),
    bodyOf(thisMonth, {}, "zh", false),
  ]);
});

/** The design's whitelist by category, each with the words the disclosure uses (zh, en). */
const whitelist = {
  question: ["你的追问", "Your question"],
  teaching: ["教学模式", "teaching flag"],
  language: ["界面语言", "language"],
  side: ["方向", "direction"],
  dates: ["订单日期区间", "order date range"],
  invoicingFilter: ["开票状态", "invoicing status"],
  partyFiltered: ["是否按往来单位筛选", "whether filtered by party"],
  groups: ["按方向和币种分组", "per direction and currency"],
  orderCount: ["张数", "order count"],
  aiFilledCount: ["由 AI 起草的张数", "how many AI drafted"],
  lineCount: ["行数", "line count"],
  totals: ["净额 / 税额 / 价税合计", "net / tax / gross totals"],
  statusBreakdown: [
    "未开票、部分开票、全部开票的张数与价税合计",
    "the count and gross of orders not invoiced, partly invoiced and fully invoiced",
  ],
} as const;
const withheld = [
  "不含订单号与往来单位；组内只有一张时，合计就是该张订单的金额",
  "No order numbers or parties; when a group has only one order, its total is that order's amount",
];

it("discloses every whitelist category in both languages, and the single-order sentence", () => {
  for (const [index, language] of (["zh", "en"] as const).entries()) {
    const { summary, detail } = interpretLabels[language].scopes.tradeOrderList;
    const disclosure = `${summary} ${detail}`;
    for (const words of Object.values(whitelist)) expect(disclosure).toContain(words[index]);
    expect(summary).toContain(withheld[index]);
  }
});

it("has the tradeOrderList disclosure in both languages with no missing key", () => {
  const keys = (language: Language) => Object.keys(interpretLabels[language].scopes.tradeOrderList);
  expect(keys("zh").sort()).toEqual(["detail", "summary"]);
  expect(keys("en").sort()).toEqual(keys("zh").sort());
  for (const language of ["zh", "en"] as const)
    for (const value of Object.values(interpretLabels[language].scopes.tradeOrderList))
      expect(value.trim()).not.toBe("");
});
