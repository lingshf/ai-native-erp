// AI-14 (D981): "✦ AI 解读" on a posted journal by keyboard only, shared by
// journal-interpret-gui.slow.test.ts and textbook-fa37-gui.slow.test.ts. The student opens the
// host's journals, switches to posted, opens the journal by its source ref and Tabs to ✦; the
// demo answer is checked, Esc returns the focus to ✦, and nothing is written.
import assert from "node:assert/strict";
import type { Locator, Page } from "playwright";
import { interpretLabels } from "../../../web/src/ai-interpret/interpret-labels.ts";
import { label, type Language } from "../../../web/src/ui/index.ts";
import { button } from "./business-events-gui.ts";
import { httpCall } from "./textbook-http.ts";
import { demoSend, expectAnswer, guardWrites, interpretPanel } from "./textbook-walkthrough.ts";
import { isFocused, tabTo } from "./textbook-walkthrough-keys.ts";

const opens = { zh: "✦ AI 解读", en: "✦ AI interpret" } as const;

/** A posted journal of `host`, found by its source ref, on the server at `address`. */
export type PostedJournal = {
  readonly address: string;
  /** The server's database, watched for writes. */
  readonly filename: string;
  readonly host: string;
  readonly sourceRef: string;
  readonly date: string;
};

export type InterpretExpected = {
  readonly language: Language;
  readonly teaching: boolean;
  /** Substrings the demo answer must contain. */
  readonly quotes: readonly string[];
  /** Checks the page while the answer is still open. */
  readonly whileOpen?: (panel: Locator) => Promise<void>;
};

async function postedJournalId({ address, host, sourceRef }: PostedJournal): Promise<string> {
  const page = await httpCall(address)(
    "GET",
    `/api/v1/journals?company=${host}&status=posted&limit=100`,
  );
  const found = page.items.find((item: { sourceRef: string }) => item.sourceRef === sourceRef);
  assert.ok(found, `${host} has posted ${sourceRef}`);
  return found.id;
}

/** From the journals page: posted (ArrowDown on the status select), then the journal, by keys. */
async function openPostedJournal(page: Page, journal: PostedJournal, language: Language) {
  await page.goto(`${journal.address}/#/journals?company=${journal.host}`);
  const status = page.getByRole("combobox", {
    name: label(language, "journal.title"),
    exact: true,
  });
  await tabTo(page, status);
  await page.keyboard.press("ArrowDown");
  await tabTo(page, button(page, `${label(language, "journal.view")} ${journal.sourceRef}`));
  await page.keyboard.press("Enter");
  const heading = page.getByRole("heading", {
    name: `${journal.sourceRef} · ${journal.date}`,
    exact: true,
  });
  return page.locator("section.jv-detail").filter({ has: heading });
}

/** Tab to ✦ and Enter, run the demo by keys and check the answer; Esc closes, focus returns. */
export async function interpretPostedJournal(
  page: Page,
  journal: PostedJournal,
  { language, teaching, quotes, whileOpen }: InterpretExpected,
) {
  const journalId = await postedJournalId(journal);
  const guard = guardWrites(journal.filename);
  try {
    const opener = button(await openPostedJournal(page, journal, language), opens[language]);
    await guard.unchanged(`interpreting ${journal.sourceRef}`, async () => {
      await tabTo(page, opener);
      const [sent] = await Promise.all([
        page.waitForRequest((request) => request.url().endsWith("/api/v1/ai/interpret")),
        (async () => {
          await page.keyboard.press("Enter");
          await tabTo(page, demoSend(interpretPanel(page, language), language));
          await page.keyboard.press("Enter");
        })(),
      ]);
      assert.deepEqual(sent.postDataJSON().scope, { kind: "journalEntry", journalId });
      const panel = interpretPanel(page, language);
      await expectAnswer(panel, language, quotes, teaching);
      await whileOpen?.(panel);
      await tabTo(page, button(panel, interpretLabels[language].collapse));
      await page.keyboard.press("Escape");
      await panel.waitFor({ state: "detached" });
    });
    assert.ok(await isFocused(opener), "focus returns to ✦");
  } finally {
    guard.close();
  }
}
