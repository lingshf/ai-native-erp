import { fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { App } from "../src/App.tsx";
import { interpretLabels } from "../src/ai-interpret/interpret-labels.ts";
import { label, type Language, preferenceStorageKey } from "../src/ui/index.ts";
import { quoteLabel } from "../src/ui/trade-quote-labels.ts";
import { thisMonth } from "../src/ui/this-month.ts";
import { json } from "./support/ai-origin.ts";
import { FUTURE, quoteOf, rowOf, stubQuotes } from "./support/trade-quotes-server.ts";
import { response } from "./trade-orders-fixtures.ts";

// AI-20 AC9 (D1032): ✦ sits on the first row of the quote list FastTab's content, above the table
// and outside the FastTab's title button, and sends only the scope kind — the same before and after
// "Load more", and also on an empty list. It opens and closes from the keyboard with the focus back
// on it, in both languages and themes, and the disclosure names every whitelist category and what
// is withheld.
afterEach(() => {
  window.history.replaceState(null, "", "/");
  window.localStorage.clear();
  vi.unstubAllGlobals();
});

const opens = { zh: "✦ AI 解读当前列表", en: "✦ Interpret this list" } as const;
const answer = "演示解读：合成回答";

/** List pages by cursor: "" → Q-1 (more to come), "Q-1" → Q-2; or one empty page. */
const pagedList = (empty: boolean) => (url: string) => {
  if (empty) return response({ items: [], nextCursor: null });
  const cursor = new URL(url, "http://local").searchParams.get("cursor");
  return cursor === "Q-1"
    ? response({ items: [rowOf(quoteOf("Q-2", FUTURE))], nextCursor: null })
    : response({ items: [rowOf(quoteOf("Q-1", FUTURE))], nextCursor: "Q-1" });
};

/** The quotes page with the demo AI answering; returns the interpret bodies sent. */
function openPage(language: Language, theme: "red" | "green", empty = false) {
  const teaching = theme === "green";
  window.localStorage.setItem(preferenceStorageKey, JSON.stringify({ language, theme, teaching }));
  window.history.replaceState(null, "", "/#/trade-quotes");
  const sent: unknown[] = [];
  stubQuotes(pagedList(empty), undefined, (url, init) => {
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

/** A key press as FOCUS-03 writes it: keydown on the focused button, then the browser's click. */
function press(button: HTMLElement) {
  button.focus();
  fireEvent.keyDown(button, { key: "Enter" });
  fireEvent.click(button);
}

/** Opens ✦ from the keyboard, sends, reads the answer and closes on Escape. */
async function interpret(language: Language) {
  const opener = await screen.findByRole("button", { name: opens[language] });
  expect((opener as HTMLButtonElement).disabled).toBe(false);
  press(opener);
  const text = interpretLabels[language];
  const aside = await screen.findByRole("complementary", { name: text.title });
  expect(within(aside).getByText(text.scopes.tradeQuoteList.summary)).toBeTruthy();
  press(await within(aside).findByRole("button", { name: `✦ ${text.demoSend}` }));
  await within(aside).findByText(answer);
  fireEvent.keyDown(aside, { key: "Escape" });
  expect(screen.queryByRole("complementary", { name: text.title })).toBeNull();
  expect(document.activeElement).toBe(opener);
  return opener;
}

const bodyOf = (language: Language, teaching: boolean) => ({
  company: "DEFAULT",
  month: thisMonth(),
  scope: { kind: "tradeQuoteList" },
  teaching,
  language,
});

describe.each([
  ["zh", "red"],
  ["en", "green"],
] as const)("quote list ✦ in %s on %s", (language, theme) => {
  it("sits on the list's first content row, above the table, and sends the scope only", async () => {
    const sent = openPage(language, theme);
    const opener = await interpret(language);
    expect(opener.parentElement?.closest("button")).toBeNull();
    const tab = opener.closest(".fasttab");
    const title = quoteLabel(language, "tquo.list");
    expect(tab?.querySelector("header h3")?.textContent).toBe(title);
    const table = screen.getByRole("table", { name: title });
    expect(tab?.contains(table)).toBe(true);
    expect(opener.compareDocumentPosition(table) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    expect(sent).toEqual([bodyOf(language, theme === "green")]);
  });
});

it("sends the same request before and after Load more", async () => {
  const sent = openPage("zh", "red");
  await interpret("zh");
  fireEvent.click(await screen.findByRole("button", { name: label("zh", "master.loadMore") }));
  await screen.findByRole("button", { name: "Q-2" });
  await interpret("zh");
  expect(sent).toEqual([bodyOf("zh", false), bodyOf("zh", false)]);
});

it("is usable on an empty list", async () => {
  const sent = openPage("en", "red", true);
  await screen.findByText(quoteLabel("en", "tquo.listEmpty"));
  await interpret("en");
  expect(sent).toEqual([bodyOf("en", false)]);
});

/** The design's whitelist by category, each with the words the disclosure uses (zh, en). */
const whitelist = {
  question: ["你的追问", "Your question"],
  teaching: ["教学模式", "teaching flag"],
  language: ["界面语言", "language"],
  businessDay: ["营业日", "business day"],
  groups: ["按币种分组", "per currency"],
  quoteCount: ["张数", "quote count"],
  aiFilledCount: ["由 AI 起草的张数", "how many AI drafted"],
  lineCount: ["行数", "line count"],
  totals: ["净额 / 税额 / 价税合计", "net / tax / gross totals"],
  statusBreakdown: [
    "有效、已过期、已转订单的张数与价税合计",
    "the count and gross of open, expired and converted-to-order quotes",
  ],
} as const;
const withheld = [
  "按全部报价统计，不只是已加载的页；不含报价号、订单号与客户；组内只有一张时，合计就是该张报价的金额",
  "Counted over all quotes, not just the loaded pages; no quote numbers, order numbers or customers; when a group has only one quote, its total is that quote's amount",
];

it("discloses every whitelist category in both languages, and the whole-list sentence", () => {
  for (const [index, language] of (["zh", "en"] as const).entries()) {
    const { summary, detail } = interpretLabels[language].scopes.tradeQuoteList;
    const disclosure = `${summary} ${detail}`;
    for (const words of Object.values(whitelist)) expect(disclosure).toContain(words[index]);
    expect(summary).toContain(withheld[index]);
  }
});

it("has the tradeQuoteList disclosure in both languages with no missing key", () => {
  const keys = (language: Language) => Object.keys(interpretLabels[language].scopes.tradeQuoteList);
  expect(keys("zh").sort()).toEqual(["detail", "summary"]);
  expect(keys("en").sort()).toEqual(keys("zh").sort());
  for (const language of ["zh", "en"] as const)
    for (const value of Object.values(interpretLabels[language].scopes.tradeQuoteList))
      expect(value.trim()).not.toBe("");
});
