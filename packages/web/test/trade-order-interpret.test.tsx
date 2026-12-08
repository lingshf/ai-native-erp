import { fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { App } from "../src/App.tsx";
import { interpretLabels } from "../src/ai-interpret/interpret-labels.ts";
import { type Language, preferenceStorageKey } from "../src/ui/index.ts";
import { json } from "./support/ai-origin.ts";
import { fillOrder, response, save, savedOrder, stubApi } from "./trade-orders-fixtures.ts";

// AI-16 AC9 (D1008): the looked-up order carries ✦; it sends only the company, the order's month
// and its id, returns focus on Esc, and its disclosure names every whitelisted category.
const answer = "演示解读：合成回答";
const opens = { zh: "✦ AI 解读这张订单", en: "✦ Interpret this order" } as const;

afterEach(() => {
  vi.unstubAllGlobals();
  window.history.replaceState(null, "", "/");
  window.localStorage.clear();
});

/** Opens the orders page at `hash` with the demo AI answering every interpretation. */
function openOrder(
  language: Language,
  theme: "red" | "green",
  hash = "?company=DEFAULT&order=PO-1",
) {
  const teaching = theme === "green";
  window.localStorage.setItem(preferenceStorageKey, JSON.stringify({ language, theme, teaching }));
  window.history.replaceState(null, "", `/#/trade-orders${hash}`);
  stubApi((_url, init) => response(savedOrder, init?.method === "POST" ? 201 : 200));
  const trade = globalThis.fetch;
  const sent: unknown[] = [];
  vi.stubGlobal("fetch", (url: string, init?: RequestInit) => {
    const path = String(url).split("?")[0];
    if (path === "/api/v1/ai/status")
      return Promise.resolve(
        json({ provider: "demo", modes: ["draft", "explain", "intent", "interpret"] }),
      );
    if (path !== "/api/v1/ai/interpret") return trade(url, init);
    sent.push(JSON.parse(String(init?.body)));
    return Promise.resolve(json({ status: "answer", text: answer }));
  });
  render(<App />);
  return sent;
}

describe.each([
  ["zh", "red"],
  ["en", "green"],
] as const)("trade order ✦ in %s on %s", (language, theme) => {
  const text = interpretLabels[language];
  it("sends the order id and its month, and returns focus on Esc", async () => {
    const sent = openOrder(language, theme);
    const opener = await screen.findByRole("button", { name: opens[language] });
    expect(opener.closest(".tord-lookup-result")).not.toBeNull();
    opener.focus();
    fireEvent.click(opener);
    const aside = await screen.findByRole("complementary", { name: text.title });
    expect(within(aside).getByText(text.scopes.tradeOrder.summary)).toBeTruthy();
    fireEvent.click(await within(aside).findByRole("button", { name: `✦ ${text.demoSend}` }));
    await within(aside).findByText(answer);
    expect(sent).toEqual([
      {
        company: "DEFAULT",
        month: "2026-04",
        scope: { kind: "tradeOrder", orderId: "PO-1" },
        teaching: theme === "green",
        language,
      },
    ]);
    fireEvent.keyDown(aside, { key: "Escape" });
    expect(screen.queryByRole("complementary", { name: text.title })).toBeNull();
    expect(document.activeElement).toBe(opener);
  });
});

it("puts ✦ on the order just saved, before its KPIs", async () => {
  openOrder("zh", "red", "");
  await fillOrder();
  save();
  const opener = await screen.findByRole("button", { name: opens.zh });
  const view = opener.closest(".tord-order") as HTMLElement;
  expect(opener.closest("#tord-saved-body")).not.toBeNull();
  expect(view.firstElementChild?.contains(opener)).toBe(true);
});

it("has the same disclosure keys, none empty, in both languages", () => {
  const { zh, en } = {
    zh: interpretLabels.zh.scopes.tradeOrder,
    en: interpretLabels.en.scopes.tradeOrder,
  };
  expect(Object.keys(zh).sort()).toEqual(Object.keys(en).sort());
  for (const value of [...Object.values(zh), ...Object.values(en)])
    expect(value.trim()).not.toBe("");
});

/** AI-16's whitelist row by row (task book §2), each with the words the disclosure must use. */
const whitelist = {
  question: ["你的追问", "Your question"],
  teaching: ["教学模式", "teaching flag"],
  language: ["界面语言", "language"],
  side: ["订单类型（采购 / 销售）", "order type (purchase / sales)"],
  currency: ["币种", "currency"],
  orderDate: ["订单日期", "order date"],
  priceIncludesTax: ["单价是否含税", "whether prices include tax"],
  rounding: ["舍入方式", "rounding"],
  aiFilled: ["是否由 AI 起草", "whether AI drafted it"],
  totals: ["不含税 / 税额 / 含税合计", "net / tax / gross totals"],
  invoicing: ["开票状态", "invoicing status"],
  lineCount: ["总行数", "line count"],
  lines: ["前 10 行的数量、单价、折扣、金额", "first 10 lines the quantity, unit price, discount"],
  lineQuantities: [
    "已开票（扣除贷项后）、已贷项、未开票数量",
    "invoiced (net of credits), credited",
  ],
  omittedLines: ["未列出的行数", "lines are not listed"],
} as const;

it("discloses every whitelisted category in both languages, and names what is withheld", () => {
  for (const [index, language] of (["zh", "en"] as const).entries()) {
    const { summary, detail } = interpretLabels[language].scopes.tradeOrder;
    for (const words of Object.values(whitelist)) expect(detail).toContain(words[index]);
    const withheld = [
      "不含订单号、往来单位、产品、税码与发票号",
      "no order number, party, product, tax code or invoice number",
    ][index];
    expect(summary).toContain(withheld);
    expect(detail.toLowerCase()).toContain(withheld?.toLowerCase());
  }
});
