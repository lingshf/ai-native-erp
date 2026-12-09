// AI-25 (D1088 ⑤, R3): the ledger ✦ steps of ai-interpret-gui.slow.test.ts — a non-built-in cash
// account with one January posting, its rename, a 390 px check that no word or amount of the
// answer or the filter bars is split across lines, and the R3 screenshots.
import assert from "node:assert/strict";
import { join } from "node:path";
import type { Locator, Page } from "playwright";
import { step } from "./ai-interpret.ts";
import { type Call, postStep } from "./textbook-http.ts";
import { artifacts } from "./trade-gui/paths.ts";

export const LEDGER_ACCOUNT = "1999";
export const LEDGER =
  "/#/ledger?company=DEFAULT&month=2026-01&stage=unadjusted&account=" + LEDGER_ACCOUNT;
const account = {
  company: "DEFAULT",
  code: LEDGER_ACCOUNT,
  category: "ASSET",
  reportGroup: "cash",
  controlModule: null,
  purpose: "general",
  normalSide: "DEBIT",
  contraOf: null,
  active: true,
  manualAllowed: true,
};

/** Adds the account and posts 1,234,567.89 to it in January; returns its revision. */
export async function seedLedgerAccount(call: Call): Promise<number> {
  const saved = await call("POST", "/api/v1/accounts", {
    ...account,
    name: "Synthetic petty cash",
    revision: 0,
  });
  await postStep(
    call,
    "DEFAULT",
    step("LEDGER-1", "2026-01-10", LEDGER_ACCOUNT, "4000", "1234567.89"),
  );
  return saved.revision;
}

/** Renames the account, as another tab would; returns the new revision. */
export async function renameLedgerAccount(call: Call, revision: number): Promise<number> {
  const saved = await call("PUT", "/api/v1/accounts", {
    ...account,
    name: `Synthetic petty cash ${revision + 1}`,
    revision,
  });
  return saved.revision;
}

/**
 * Words in `scope` whose boxes span more than one line. Han text and full-width punctuation may
 * wrap between characters, so they separate words (a date after "：" may start the next line).
 */
const brokenWords = (scope: Locator) =>
  scope.evaluateAll((roots) => {
    const broken: string[] = [];
    for (const root of roots) {
      const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
      for (let node = walker.nextNode(); node; node = walker.nextNode()) {
        for (const word of (node.textContent ?? "").matchAll(
          /[^\s\p{Script=Han}\u3000-\u303f\uff01-\uff20]+/gu,
        )) {
          const range = document.createRange();
          range.setStart(node, word.index);
          range.setEnd(node, word.index + word[0].length);
          const tops = new Set([...range.getClientRects()].map((rect) => Math.round(rect.top)));
          if (tops.size > 1) broken.push(word[0]);
        }
      }
    }
    return { roots: roots.length, broken };
  });

/** Every word and amount in `scope` stays on one line. */
export async function expectWordsWhole(scope: Locator, name: string) {
  const { roots, broken } = await brokenWords(scope);
  assert.ok(roots > 0, `${name}: shown`);
  assert.deepEqual(broken, [], `${name}: words split across lines`);
}

/** An R3 screenshot of the whole page. */
export const shoot = (page: Page, name: string) =>
  page.screenshot({ path: join(artifacts, `ledger-interpret-${name}.png`), fullPage: true });
