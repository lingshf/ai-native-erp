import { fireEvent, screen, waitFor, within } from "@testing-library/react";
import { afterEach, describe, expect, it, onTestFinished } from "vitest";
import { interpretLabels } from "../src/ai-interpret/interpret-labels.ts";
import { eventInterpretWords } from "../src/business-events/event-interpret.tsx";
import { label, type Language } from "../src/ui/index.ts";
import { answer, ids, openEvents } from "./support/business-event-interpret-api.tsx";

// AI-26 AC5 (D1092 §5): ✦ on the events detail follows the state table, one test per row, and the
// panel's privacy text discloses exactly the §3 whitelist and opens with the page's privacy line.
afterEach(() => {
  window.history.replaceState(null, "", "/");
  window.localStorage.clear();
});
const opener = (language: Language) => `✦ ${eventInterpretWords[language].open}`;
const scope = (eventId: string) => ({ kind: "businessEvent", eventId });

/** Clicks the list row's "view" for the event with `sourceRef`. */
async function view(sourceRef: string, language: Language = "zh") {
  const row = (await screen.findByText(sourceRef)).closest("tr") as HTMLElement;
  fireEvent.click(within(row).getByRole("button", { name: label(language, "journal.view") }));
  await screen.findByRole("heading", { name: new RegExp(`^${sourceRef} · `) });
}

/** Opens the panel from ✦, sends, waits for the answer and returns the panel. */
async function interpret(language: Language = "zh") {
  fireEvent.click(await screen.findByRole("button", { name: opener(language) }));
  const text = interpretLabels[language];
  const aside = await screen.findByRole("complementary", { name: text.title });
  fireEvent.click(await within(aside).findByRole("button", { name: `✦ ${text.demoSend}` }));
  await within(aside).findByText(answer);
  return aside;
}

it("shows no ✦ on the list until an event is opened", async () => {
  openEvents();
  expect(await screen.findByText("CASH-1")).toBeTruthy();
  expect(screen.queryByRole("button", { name: opener("zh") })).toBeNull();
});

describe.each(["zh", "en"] as const)("events ✦ in %s", (language) => {
  const text = interpretLabels[language];
  it("interprets the rendered detail's event only after Send, and returns focus on Esc", async () => {
    const { sent } = openEvents(language);
    await view("STAT-1", language);
    const button = await screen.findByRole("button", { name: opener(language) });
    const privacy = eventInterpretWords[language].privacy;
    expect(screen.getByText(privacy)).toBeTruthy();
    expect(button.tabIndex).toBe(0);
    button.focus();
    fireEvent.click(button);
    const aside = await screen.findByRole("complementary", { name: text.title });
    const summary = within(aside).getByText(text.scopes.businessEvent.summary);
    expect(summary.textContent?.startsWith(privacy)).toBe(true);
    expect(screen.getByText(privacy)).toBeTruthy();
    expect(sent).toEqual([]);
    fireEvent.click(await within(aside).findByRole("button", { name: `✦ ${text.demoSend}` }));
    await within(aside).findByText(answer);
    expect(sent).toEqual([
      {
        ...{ company: "DEFAULT", month: "2026-01", scope: scope(ids.statistics) },
        ...{ teaching: language === "en", language },
      },
    ]);
    fireEvent.keyDown(aside, { key: "Escape" });
    expect(screen.queryByRole("complementary", { name: text.title })).toBeNull();
    expect(document.activeElement).toBe(button);
  });
});

it("disables ✦ while a journal read keeps the page busy", async () => {
  openEvents();
  await view("CASH-1");
  const button = await screen.findByRole<HTMLButtonElement>("button", { name: opener("zh") });
  expect(button.matches(":disabled")).toBe(false);
  fireEvent.click(
    screen.getByRole("button", { name: `${label("zh", "journal.view")} ${ids.cash}` }),
  );
  await waitFor(() => expect(button.matches(":disabled")).toBe(true));
});

it("switching events clears the old answer and targets the new event", async () => {
  const { sent } = openEvents();
  await view("STAT-1");
  await interpret();
  await view("CASH-1");
  expect(screen.queryByText(answer)).toBeNull();
  await interpret();
  expect(sent.map((body) => (body as { scope: unknown }).scope)).toEqual([
    scope(ids.statistics),
    scope(ids.cash),
  ]);
});

// jsdom lacks modal dialogs; the withdraw dialog only needs `open` to follow showModal/close.
const dialogStub = {
  showModal: HTMLDialogElement.prototype.showModal,
  close: HTMLDialogElement.prototype.close,
};
/** Withdraws the queued event through its dialog and checks ✦ is disabled meanwhile. */
async function withdrawQueued() {
  Object.assign(HTMLDialogElement.prototype, {
    showModal(this: HTMLDialogElement) {
      this.open = true;
    },
    close(this: HTMLDialogElement) {
      this.open = false;
    },
  });
  onTestFinished(() => {
    Object.assign(HTMLDialogElement.prototype, dialogStub);
  });
  fireEvent.click(screen.getByRole("button", { name: label("zh", "business.withdraw") }));
  const dialog = await screen.findByRole("dialog", { name: label("zh", "business.withdraw") });
  const button = document.querySelector<HTMLButtonElement>(".event-interpret button");
  expect(button).not.toBeNull();
  expect(button?.matches(":disabled")).toBe(true);
  fireEvent.change(within(dialog).getByRole("textbox"), { target: { value: "Wrong source" } });
  fireEvent.click(
    within(dialog).getByRole("button", { name: label("zh", "business.withdrawConfirm") }),
  );
  expect(await screen.findByText(changed)).toBeTruthy();
  expect(button?.matches(":disabled")).toBe(false);
}
const changed = eventInterpretWords.zh.changed;

it("disables ✦ while the withdraw dialog edits, marks the answer outdated, and clears that after a re-send", async () => {
  const { sent } = openEvents("zh", true);
  await view("QUEUED-1");
  const aside = await interpret();
  expect(screen.queryByText(changed)).toBeNull();
  await withdrawQueued();
  expect(within(aside).getByText(answer)).toBeTruthy();
  fireEvent.click(within(aside).getByRole("button", { name: `✦ ${interpretLabels.zh.demoSend}` }));
  await waitFor(() => expect(sent).toHaveLength(2));
  expect(sent[1]).toEqual(sent[0]);
  await within(aside).findByText(answer);
  expect(screen.queryByText(changed)).toBeNull();
});

it("clears the outdated mark when the panel is closed and reopened", async () => {
  openEvents("zh", true);
  await view("QUEUED-1");
  await interpret();
  await withdrawQueued();
  const opened = screen.getByRole("button", { name: opener("zh") });
  fireEvent.click(opened);
  expect(screen.queryByText(changed)).toBeNull();
  fireEvent.click(opened);
  expect(await screen.findByRole("complementary", { name: interpretLabels.zh.title })).toBeTruthy();
  expect(screen.queryByText(changed)).toBeNull();
});

/** AI-26's whitelist (task book §3), each with the words the disclosure must use. */
const whitelist = [
  ["事件的操作、状态与日期", "operation, status and date"],
  ["收付款的方向、币种与金额", "direction, currency and amount"],
  ["规则版次", "rule revision"],
  [
    "所选科目的代码、名称、类别与正常余额方向",
    "chosen account's code, name, category and normal side",
  ],
  ["各组候选范围", "every candidate scope"],
  ["按科目汇总的借贷（至多 40 个科目）与合计", "per account (at most 40 accounts) and totals"],
  ["统计数量", "statistics quantity"],
  ["核销行数", "cleared line count"],
  ["实际已生成的总账凭证数", "actually posted"],
  ["你的追问、教学模式与界面语言", "Your question, the teaching flag and language"],
  [
    "来源单据、摘要、服务与往来方、规则编码、维度、回执、队列错误与原因以及任何编号不发送",
    "are not sent",
  ],
  ["计划分录只是预览", "Planned entries are only a preview"],
  ["打开面板不发送", "Opening the panel sends nothing"],
] as const;

it("discloses exactly the whitelist in both languages, and names what is withheld", () => {
  for (const [index, language] of (["zh", "en"] as const).entries()) {
    const { summary, detail } = interpretLabels[language].scopes.businessEvent;
    for (const words of whitelist) expect(`${summary} ${detail}`).toContain(words[index]);
  }
});
