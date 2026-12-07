import { fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { App } from "../src/App.tsx";
import { interpretLabels } from "../src/ai-interpret/interpret-labels.ts";
import { label, type Language, preferenceStorageKey } from "../src/ui/index.ts";
import { journalEntry, journalId } from "./support/ai-drafted-pages.tsx";
import { companiesOf, json, stubFetch } from "./support/ai-origin.ts";
import { company } from "./trade-orders-fixtures.ts";

// AI-14 AC7 (D981): the posted journal's header carries ✦ after the "AI drafted" badge; drafts do
// not; it sends the journal scope, returns focus on Esc, and its disclosure lists the whitelist.
afterEach(() => window.history.replaceState(null, "", "/"));
const answer = "演示解读：合成回答";
const opens = { zh: "✦ AI 解读", en: "✦ AI interpret" } as const;
const draftId = "00000000-0000-4000-8000-000000000099";
const draft = {
  ...{ id: draftId, revision: 1, sourceRef: "DRAFT-1", date: "2026-01-15", memo: "Draft" },
  ...{ kind: "normal", operation: "journal", originalId: null, headerDimensions: {} },
  lines: [
    { account: "1000", debit: "1", credit: "", dimensions: {}, suspense: null },
    { account: "4000", debit: "", credit: "1", dimensions: {}, suspense: null },
  ],
};

/** Opens the journals page (posted or drafts) with the demo AI answering every interpretation. */
type ListedJournal = Pick<typeof draft, "id" | "date" | "sourceRef" | "memo" | "operation">;

function openJournals(language: Language, theme: "red" | "green", teaching: boolean) {
  const preferences = { language, theme, teaching };
  window.localStorage.setItem(preferenceStorageKey, JSON.stringify(preferences));
  window.history.replaceState(null, "", "/#/journals");
  const sent: unknown[] = [];
  const entry = journalEntry(true);
  stubFetch(companiesOf(company), (url, init) => {
    const path = url.split("?")[0];
    if (path === "/api/v1/ai/status")
      return json({ provider: "demo", modes: ["draft", "explain", "intent", "interpret"] });
    if (path === "/api/v1/ai/interpret") {
      sent.push(JSON.parse(String(init?.body)));
      return json({ status: "answer", text: answer });
    }
    if (path === "/api/v1/accounts" || path === "/api/v1/dimensions")
      return json({ items: [], nextCursor: null });
    if (path === "/api/v1/journals") {
      const row = (
        { id, date, sourceRef, memo, operation }: ListedJournal,
        revision: number | null,
      ) => ({ id, date, sourceRef, memo, operation, revision, aiFilled: false });
      return json({ items: [row(draft, 1), row(entry, null)], nextCursor: null });
    }
    if (path === `/api/v1/journals/${journalId}`)
      return json({ entry, chain: [], businessEventId: null });
    if (path === `/api/v1/journals/drafts/${draftId}`) return json({ ...draft, aiFilled: false });
    return undefined;
  });
  render(<App />);
  return sent;
}
async function openPosted(language: Language) {
  fireEvent.click(
    await screen.findByRole("button", { name: `${label(language, "journal.view")} JV-AI` }),
  );
  const heading = await screen.findByRole("heading", { name: "JV-AI · 2026-01-15" });
  return heading.closest("header") as HTMLElement;
}
const panel = (language: Language) =>
  screen.queryByRole("complementary", { name: interpretLabels[language].title });

describe.each([
  ["zh", "red"],
  ["en", "green"],
] as const)("posted journal ✦ in %s on %s", (language, theme) => {
  const text = interpretLabels[language];
  it("follows the AI drafted badge, sends the journal scope and returns focus on Esc", async () => {
    const sent = openJournals(language, theme, theme === "green");
    const header = await openPosted(language);
    const opener = await within(header).findByRole("button", { name: opens[language] });
    const badge = await within(header).findByRole("img", {
      name: language === "zh" ? "AI 起草" : "AI drafted",
    });
    expect(badge.compareDocumentPosition(opener) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    expect(opener.tabIndex).toBe(0);
    fireEvent.click(opener);
    const aside = await screen.findByRole("complementary", { name: text.title });
    expect(within(aside).getByText(text.scopes.journalEntry.summary)).toBeTruthy();
    fireEvent.click(await within(aside).findByRole("button", { name: `✦ ${text.demoSend}` }));
    await within(aside).findByText(answer);
    expect(sent).toEqual([
      {
        company: "DEFAULT",
        month: "2026-01",
        scope: { kind: "journalEntry", journalId },
        teaching: theme === "green",
        language,
      },
    ]);
    fireEvent.keyDown(aside, { key: "Escape" });
    expect(panel(language)).toBeNull();
    expect(document.activeElement).toBe(opener);
  });
});

it("puts no ✦ on a draft or in the draft editor", async () => {
  openJournals("zh", "red", false);
  fireEvent.click(
    await screen.findByRole("button", { name: `${label("zh", "journal.edit")} DRAFT-1` }),
  );
  await screen.findByDisplayValue("Draft");
  expect(screen.queryByRole("button", { name: opens.zh })).toBeNull();
});

/** AI-14's whitelist row by row (task book §2), each with the words the disclosure must use. */
const whitelist = {
  question: ["你的追问", "Your question"],
  teaching: ["教学模式", "teaching flag"],
  language: ["界面语言", "language"],
  currency: ["本位币", "accounting currency"],
  entry: [
    "日期、类型、角色、来源模块、借贷合计与行数",
    "date, kind, role, module, totals and line count",
  ],
  accounts: [
    "至多 40 个科目的代码、名称、类别、正常方向、备抵对象与借贷合计",
    "up to 40 accounts by code with code, name, category, normal side, contra account and totals",
  ],
  omittedAccounts: ["未列出的科目数", "the number not listed"],
  chain: ["凭证链的操作与日期（至多 10 条）", "chain operations with dates (at most 10)"],
  chainTotal: ["及总数", "and their total"],
  hasBusinessEvent: ["是否有业务事件", "whether it has a business event"],
  withheld: [
    "不发来源号、摘要、维度、外币明细与任何编号",
    "No source reference, memo, dimensions, foreign-currency details or ids",
  ],
} as const;

it("discloses exactly the whitelist in both languages", () => {
  expect(Object.keys(whitelist)).toEqual([
    ...["question", "teaching", "language", "currency", "entry", "accounts"],
    ...["omittedAccounts", "chain", "chainTotal", "hasBusinessEvent", "withheld"],
  ]);
  for (const [index, language] of (["zh", "en"] as const).entries()) {
    const { summary, detail } = interpretLabels[language].scopes.journalEntry;
    expect(summary).not.toBe("");
    for (const words of Object.values(whitelist)) expect(detail).toContain(words[index]);
  }
});
