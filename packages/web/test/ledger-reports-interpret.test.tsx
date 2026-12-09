import { fireEvent, screen, within } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { interpretLabels } from "../src/ai-interpret/interpret-labels.ts";
import { ledgerInterpretWords } from "../src/ledger-reports/ledger-interpret.ts";
import { label, type Language } from "../src/ui/index.ts";
import { json } from "./support/ai-origin.ts";
import {
  answer,
  conflictBody,
  ledgerPage,
  openLedger,
  pinned,
} from "./support/ledger-interpret-api.tsx";

// AI-25 AC6, AC7 (D1088 ④): ✦ on the ledger follows the §4 state table — only a settled snapshot
// that the URL names offers it, and it sends that snapshot's numbers, never more than the scope.
afterEach(() => {
  window.history.replaceState(null, "", "/");
  window.localStorage.clear();
});
const opener = (language: Language) => `✦ ${ledgerInterpretWords[language]}`;
const scope = (watermark = 7, accountRevision = 3, filter = {}) => ({
  ...{ kind: "ledgerAccount", account: "1000", stage: "unadjusted" },
  ...{ ...filter, watermark, accountRevision },
});

/** Opens the panel from ✦, sends, waits for the answer and returns the panel. */
async function interpret(language: Language = "zh") {
  fireEvent.click(await screen.findByRole("button", { name: opener(language) }));
  const text = interpretLabels[language];
  const aside = await screen.findByRole("complementary", { name: text.title });
  fireEvent.click(await within(aside).findByRole("button", { name: `✦ ${text.demoSend}` }));
  return aside;
}

describe.each(["zh", "en"] as const)("ledger ✦ in %s", (language) => {
  const text = interpretLabels[language];
  it("sends the snapshot on screen only after Send, and returns focus on Esc", async () => {
    const { sent } = openLedger(pinned, { ledger: () => json(ledgerPage()) }, language);
    const button = await screen.findByRole("button", { name: opener(language) });
    expect(button.tabIndex).toBe(0);
    button.focus();
    fireEvent.click(button);
    const aside = await screen.findByRole("complementary", { name: text.title });
    expect(within(aside).getByText(text.scopes.ledgerAccount.summary)).toBeTruthy();
    expect(sent).toEqual([]);
    fireEvent.click(await within(aside).findByRole("button", { name: `✦ ${text.demoSend}` }));
    await within(aside).findByText(answer);
    expect(sent).toEqual([
      {
        ...{ company: "DEFAULT", month: "2026-01", scope: scope() },
        ...{ teaching: language === "en", language },
      },
    ]);
    fireEvent.keyDown(aside, { key: "Escape" });
    expect(screen.queryByRole("complementary", { name: text.title })).toBeNull();
    expect(document.activeElement).toBe(button);
  });
});

it("pins a deep link first and offers ✦ only once the pinned snapshot is shown", async () => {
  const query = "company=DEFAULT&month=2026-01&stage=unadjusted&account=1000";
  const { sent } = openLedger(query, { ledger: () => json(ledgerPage(9, 4)) });
  await interpret();
  await screen.findByText(answer);
  expect(sent).toEqual([expect.objectContaining({ scope: scope(9, 4) })]);
});

it("shows no ✦ while the ledger loads", async () => {
  openLedger(pinned, { ledger: () => undefined });
  expect(await screen.findByText(label("zh", "master.loading"))).toBeTruthy();
  expect(screen.queryByRole("button", { name: opener("zh") })).toBeNull();
});

it("shows no ✦ when the ledger read fails", async () => {
  openLedger(pinned, { ledger: () => json({ code: "INTERNAL" }, 500) });
  expect(await screen.findByRole("alert")).toBeTruthy();
  expect(screen.queryByRole("button", { name: opener("zh") })).toBeNull();
});

it("shows no ✦ for a URL the page cannot show", async () => {
  openLedger(`${pinned.replace("2026-01", "2026-13")}`, { ledger: () => json(ledgerPage()) });
  expect(await screen.findByText(label("zh", "ledger.invalid"))).toBeTruthy();
  expect(screen.queryByRole("button", { name: opener("zh") })).toBeNull();
});

it("hides ✦ while a new filter reloads, then targets the filtered snapshot without the old answer", async () => {
  let release: ((reply: Response) => void) | undefined;
  const ledger = (query: URLSearchParams) =>
    query.has("dimension")
      ? new Promise<Response>((resolve) => {
          release = resolve;
        })
      : json(ledgerPage());
  const { sent } = openLedger(pinned, { ledger });
  await interpret();
  await screen.findByText(answer);
  fireEvent.change(screen.getByLabelText(label("zh", "ledger.dimension")), {
    target: { value: "DEPT" },
  });
  fireEvent.change(screen.getByLabelText(label("zh", "ledger.value")), {
    target: { value: "OPS1" },
  });
  fireEvent.click(screen.getByRole("button", { name: label("zh", "ledger.apply") }));
  expect(await screen.findByText(label("zh", "master.loading"))).toBeTruthy();
  expect(screen.queryByRole("button", { name: opener("zh") })).toBeNull();
  expect(screen.queryByText(answer)).toBeNull();
  release?.(json(ledgerPage()));
  await interpret();
  await screen.findByText(answer);
  expect(sent.at(-1)).toMatchObject({ scope: scope(7, 3, { dimension: "DEPT", value: "OPS1" }) });
});

it("hides ✦ while the page snapshot is in conflict and offers it again after refresh", async () => {
  let reply = conflictBody;
  const { sent } = openLedger(pinned, { ledger: () => reply() });
  expect(await screen.findByText(label("zh", "ledger.snapshotUnavailable"))).toBeTruthy();
  expect(screen.queryByRole("button", { name: opener("zh") })).toBeNull();
  reply = () => json(ledgerPage(7, 4));
  fireEvent.click(screen.getByRole("button", { name: label("zh", "ledger.refresh") }));
  await interpret();
  await screen.findByText(answer);
  expect(sent).toEqual([expect.objectContaining({ scope: scope(7, 4) })]);
});

it("AC7: an interpret 409 after a rename shows the error bar; refresh re-pins a newer revision", async () => {
  let revision = 3;
  let interpretReply = conflictBody;
  const { sent } = openLedger(pinned, {
    ledger: () => json(ledgerPage(7, revision)),
    interpret: () => interpretReply(),
  });
  const aside = await interpret();
  expect(await within(aside).findByText(label("zh", "ai.error"))).toBeTruthy();
  revision = 4;
  interpretReply = () => json({ status: "answer", text: answer });
  fireEvent.click(screen.getByRole("button", { name: label("zh", "ledger.refresh") }));
  await interpret();
  await screen.findByText(answer);
  expect(sent.map((body) => (body as { scope: unknown }).scope)).toEqual([
    scope(7, 3),
    scope(7, 4),
  ]);
});

/** AI-25's whitelist (task book §2), each with the words the disclosure must use. */
const whitelist = [
  ["科目的代码、名称与类别", "account's code, name and category"],
  ["月份、阶段与币种", "month, stage and currency"],
  ["期初余额、借方合计、贷方合计、期末余额与行数", "opening balance, debit and credit totals"],
  ["是否按维度筛选", "whether a dimension filter is on"],
  ["前 3 行的日期、借方、贷方与余额", "first 3 rows' date, debit, credit and balance"],
  ["你的追问、教学模式与界面语言", "Your question, the teaching flag and language"],
  ["来源单据、摘要、分录号、行号、维度与维度值、公司名称不发送", "are not sent"],
  ["打开面板不发送", "Opening the panel sends nothing"],
] as const;

it("discloses exactly the whitelist in both languages, and names what is withheld", () => {
  for (const [index, language] of (["zh", "en"] as const).entries()) {
    const { summary, detail } = interpretLabels[language].scopes.ledgerAccount;
    for (const words of whitelist) expect(`${summary} ${detail}`).toContain(words[index]);
  }
});
