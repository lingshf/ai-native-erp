import { fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { App } from "../src/App.tsx";
import { interpretLabels } from "../src/ai-interpret/interpret-labels.ts";
import { type Language, preferenceStorageKey } from "../src/ui/index.ts";
import { quoteLabel } from "../src/ui/trade-quote-labels.ts";
import { json } from "./support/ai-origin.ts";
import {
  FUTURE,
  fillQuote,
  quoteOf,
  quoteServer,
  save,
  stubQuotes,
} from "./support/trade-quotes-server.ts";

// AI-17 AC9 (D1012): the quote detail carries ✦ in its top row before Close, whether it opens
// after saving or from the list; ✦ sends the quote number and its month, Esc returns the focus,
// and the disclosure lists every whitelist category and what is withheld.
const answer = "演示解读：合成回答";
const opens = { zh: "✦ AI 解读这张报价", en: "✦ Interpret this quote" } as const;

afterEach(() => {
  window.history.replaceState(null, "", "/");
  window.localStorage.clear();
  vi.unstubAllGlobals();
});

/** The quote page with the demo AI answering; returns the interpret bodies sent. */
function openPage(language: Language, theme: "red" | "green", query = "") {
  const teaching = theme === "green";
  window.localStorage.setItem(preferenceStorageKey, JSON.stringify({ language, theme, teaching }));
  window.history.replaceState(null, "", `/#/trade-quotes${query}`);
  const sent: unknown[] = [];
  stubQuotes(quoteServer([quoteOf("Q-LIST", FUTURE)]), undefined, (url, init) => {
    if (url === "/api/v1/ai/status")
      return json({ provider: "demo", modes: ["draft", "explain", "intent", "interpret"] });
    if (url === "/api/v1/ai/interpret") {
      sent.push(JSON.parse(String(init?.body)));
      return json({ status: "answer", text: answer });
    }
    return undefined;
  });
  render(<App />);
  return sent;
}

const detailOf = (language: Language, quoteId: string) =>
  screen.findByRole("region", { name: quoteLabel(language, "tquo.detail", { quoteId }) });

/** ✦ sits in the detail's top row right before Close; opens, answers and closes on Esc. */
async function interpret(language: Language, quoteId: string) {
  const detail = await detailOf(language, quoteId);
  const opener = await within(detail).findByRole("button", { name: opens[language] });
  expect(opener.parentElement?.className).toBe("tquo-view-head");
  expect(opener.nextElementSibling?.textContent).toBe(quoteLabel(language, "tquo.close"));
  expect(opener.tabIndex).toBe(0);
  opener.focus();
  fireEvent.click(opener);
  const text = interpretLabels[language];
  const aside = await screen.findByRole("complementary", { name: text.title });
  expect(within(aside).getByText(text.scopes.tradeQuote.summary)).toBeTruthy();
  fireEvent.click(await within(aside).findByRole("button", { name: `✦ ${text.demoSend}` }));
  await within(aside).findByText(answer);
  fireEvent.keyDown(aside, { key: "Escape" });
  expect(screen.queryByRole("complementary", { name: text.title })).toBeNull();
  expect(document.activeElement).toBe(opener);
}

const bodyOf = (quoteId: string, language: Language, teaching: boolean) => ({
  company: "DEFAULT",
  month: "2020-01",
  scope: { kind: "tradeQuote", quoteId },
  teaching,
  language,
});

describe.each([
  ["zh", "red"],
  ["en", "green"],
] as const)("quote ✦ in %s on %s", (language, theme) => {
  it("opens from the list and sends the quote number and its month", async () => {
    const sent = openPage(language, theme);
    const list = await screen.findByRole("table", { name: quoteLabel(language, "tquo.list") });
    fireEvent.click(within(list).getByRole("button", { name: "Q-LIST" }));
    await interpret(language, "Q-LIST");
    expect(sent).toEqual([bodyOf("Q-LIST", language, theme === "green")]);
  });
});

it("opens on the quote just saved", async () => {
  const sent = openPage("zh", "red");
  await fillQuote();
  save();
  await interpret("zh", "Q-1");
  expect(sent).toEqual([bodyOf("Q-1", "zh", false)]);
});

/** AI-17's whitelist by category (task book §2.1), each with the words the disclosure uses. */
const whitelist = {
  question: ["你的追问", "Your question"],
  teaching: ["教学模式", "teaching flag"],
  language: ["界面语言", "language"],
  currency: ["币种", "currency"],
  quoteDate: ["报价日期", "quote date"],
  validUntil: ["有效期至", "valid-until date"],
  businessDay: ["营业日", "business day"],
  status: ["报价状态", "quote status"],
  daysToExpiry: ["剩余天数", "days left"],
  priceIncludesTax: ["单价是否含税", "unit prices include tax"],
  rounding: ["舍入方式", "rounding"],
  aiFilled: ["是否由 AI 起草", "whether AI drafted it"],
  totals: ["不含税 / 税额 / 含税合计", "net / tax / gross totals"],
  lineCount: ["总行数", "line count"],
  lines: ["前 10 行的数量、单价、折扣与金额", "quantity, unit price, discount and amounts"],
  omittedLines: ["未列出的行数", "lines are not listed"],
} as const;
const withheld = [
  "不含报价号、客户、产品、税码与订单号",
  "No quote number, customer, products, tax codes or order number",
];

it("discloses every whitelist category in both languages, and names what is withheld", () => {
  for (const [index, language] of (["zh", "en"] as const).entries()) {
    const { summary, detail } = interpretLabels[language].scopes.tradeQuote;
    const disclosure = `${summary} ${detail}`;
    for (const words of Object.values(whitelist)) expect(disclosure).toContain(words[index]);
    expect(summary).toContain(withheld[index]);
  }
});

it("has the tradeQuote disclosure in both languages with no missing key", () => {
  const keys = (language: Language) => Object.keys(interpretLabels[language].scopes.tradeQuote);
  expect(keys("zh").sort()).toEqual(["detail", "summary"]);
  expect(keys("en").sort()).toEqual(keys("zh").sort());
  for (const language of ["zh", "en"] as const)
    for (const value of Object.values(interpretLabels[language].scopes.tradeQuote))
      expect(value.trim()).not.toBe("");
});
