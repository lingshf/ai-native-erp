import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { App } from "../src/App.tsx";
import { thisMonth } from "../src/ui/this-month.ts";
import { interpretLabels } from "../src/ai-interpret/interpret-labels.ts";
import { type Language, label, preferenceStorageKey } from "../src/ui/index.ts";
import { atLocalTime } from "./support/local-clock.ts";
import {
  detail,
  response,
  serve,
  setUpInvoicePageTests,
} from "./support/trade-invoice-fixtures.ts";

// AI-18 AC9 (D1021): ✦ sits in the invoice list's card header right after its title and sends the
// filters applied in the address — not the unapplied inputs — and nothing once they are cleared.
// It opens and closes from the keyboard with the focus back on it, in both languages and themes,
// and the disclosure names every whitelist category and what is withheld.
setUpInvoicePageTests();
afterEach(() => window.localStorage.clear());

const opens = { zh: "✦ AI 解读当前列表", en: "✦ Interpret this list" } as const;
const answer = "演示解读：合成回答";

/** The invoice page at `search` with the demo AI answering; returns the interpret bodies sent. */
function openPage(language: Language, theme: "red" | "green", search: string) {
  const teaching = theme === "green";
  window.localStorage.setItem(preferenceStorageKey, JSON.stringify({ language, theme, teaching }));
  window.history.replaceState(null, "", `/#/trade-invoices${search}`);
  const served = serve(detail());
  const fallback = served.fetchMock.getMockImplementation() as typeof fetch;
  const sent: unknown[] = [];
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
  expect(within(aside).getByText(text.scopes.tradeInvoiceList.summary)).toBeTruthy();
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
  scope: { kind: "tradeInvoiceList", ...filter },
  teaching,
  language,
});
const applied = "?company=DEFAULT&party=V1&side=AR&from=2026-01-01&to=2026-02-28";
const appliedScope = { party: "V1", side: "AR", from: "2026-01-01", to: "2026-02-28" };

describe.each([
  ["zh", "red"],
  ["en", "green"],
] as const)("invoice list ✦ in %s on %s", (language, theme) => {
  it("sits right after the list title and sends the applied filters", async () => {
    const sent = openPage(language, theme, applied);
    const opener = await interpret(language);
    const title = opener.previousElementSibling;
    expect(title?.tagName).toBe("H3");
    expect(title?.textContent).toBe(label(language, "tinv.list"));
    expect(opener.parentElement?.tagName).toBe("HEADER");
    expect(sent).toEqual([bodyOf("2026-02", appliedScope, language, theme === "green")]);
  });
});

it("ignores unapplied inputs, follows Apply and sends no filter once cleared", async () => {
  const sent = openPage("zh", "red", applied);
  await interpret("zh");
  const zh = (key: Parameters<typeof label>[1]) => label("zh", key);
  fireEvent.change(screen.getByLabelText(zh("tinv.filter.side")), { target: { value: "AP" } });
  await interpret("zh");
  fireEvent.click(screen.getByRole("button", { name: zh("tinv.filter.apply") }));
  await waitFor(() => expect(window.location.hash).toContain("side=AP"));
  await interpret("zh");
  fireEvent.click(screen.getByRole("button", { name: zh("tinv.filter.clear") }));
  await waitFor(() => expect(window.location.hash).toBe("#/trade-invoices?company=DEFAULT"));
  await interpret("zh");
  expect(sent).toEqual([
    bodyOf("2026-02", appliedScope, "zh", false),
    bodyOf("2026-02", appliedScope, "zh", false),
    bodyOf("2026-02", { ...appliedScope, side: "AP" }, "zh", false),
    bodyOf(thisMonth(), {}, "zh", false),
  ]);
});

// D1329: just after local midnight on the 1st in Shanghai, UTC is still the day (and month) before.
describe("at 00:30 local time on the 1st in Shanghai (D1329)", () => {
  const atShanghaiMonthStart = (run: () => Promise<void>) =>
    atLocalTime("Asia/Shanghai", "2026-02-01T00:30", () => {
      expect(new Date().toISOString().slice(0, 10)).toBe("2026-01-31");
      return run();
    });

  it("defaults a new invoice's accounting date to the local day", () =>
    atShanghaiMonthStart(async () => {
      openPage("zh", "red", "?company=DEFAULT");
      const date = await screen.findByLabelText<HTMLInputElement>(
        label("zh", "tinv.accountingDate"),
      );
      expect(date.value).toBe("2026-02-01");
    }));

  it("sends the local month when the list has no to date", () =>
    atShanghaiMonthStart(async () => {
      const sent = openPage("zh", "red", "?company=DEFAULT");
      await interpret("zh");
      expect(sent).toEqual([bodyOf("2026-02", {}, "zh", false)]);
    }));
});

/** The design's whitelist by category, each with the words the disclosure uses (zh, en). */
const whitelist = {
  question: ["你的追问", "Your question"],
  teaching: ["教学模式", "teaching flag"],
  language: ["界面语言", "language"],
  businessDay: ["营业日", "business day"],
  side: ["方向", "direction"],
  dates: ["记账日期区间", "accounting date range"],
  partyFiltered: ["是否按往来单位筛选", "whether filtered by party"],
  groups: ["按方向和币种分组", "per direction and currency"],
  invoiceCount: ["张数", "invoice count"],
  aiFilledCount: ["由 AI 起草的张数", "how many AI drafted"],
  gross: ["含税合计", "gross total"],
  statusCounts: ["未结 / 已结清 / 已冲销张数", "open / settled / cancelled counts"],
  cancelledGross: ["冲销金额", "cancelled amount"],
  remaining: ["未结余额", "open balance"],
  buckets: [
    "未到期与逾期 1–30、31–60、61–90、91 天以上",
    "not due and 1–30, 31–60, 61–90 and 91+ days overdue",
  ],
} as const;
const withheld = [
  "不含单据号与往来单位；组内只有一张时，合计就是该张发票的金额",
  "No document numbers or parties; when a group has only one invoice, its total is that invoice's amount",
];

it("discloses every whitelist category in both languages, and the single-invoice sentence", () => {
  for (const [index, language] of (["zh", "en"] as const).entries()) {
    const { summary, detail: more } = interpretLabels[language].scopes.tradeInvoiceList;
    const disclosure = `${summary} ${more}`;
    for (const words of Object.values(whitelist)) expect(disclosure).toContain(words[index]);
    expect(summary).toContain(withheld[index]);
  }
});

it("has the tradeInvoiceList disclosure in both languages with no missing key", () => {
  const keys = (language: Language) =>
    Object.keys(interpretLabels[language].scopes.tradeInvoiceList);
  expect(keys("zh").sort()).toEqual(["detail", "summary"]);
  expect(keys("en").sort()).toEqual(keys("zh").sort());
  for (const language of ["zh", "en"] as const)
    for (const value of Object.values(interpretLabels[language].scopes.tradeInvoiceList))
      expect(value.trim()).not.toBe("");
});
