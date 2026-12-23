// Backlog 43: what both MA walkthrough slow tests share (textbook-walkthrough-ma-gui and
// textbook-walkthrough-ma-gui-2), so the cases move between them unchanged.
import type { Page } from "playwright";
import { test } from "vitest";
import { runCase } from "./business-events-gui.ts";
import { teachingOn, type WriteGuard } from "./textbook-walkthrough.ts";
import { walkthroughSuite } from "./textbook-walkthrough-suite.ts";

type Walk = (page: Page, writes: WriteGuard) => Promise<void>;

/** Registers the file's walkthrough suite (named so no two files share an artifact). */
export function maWalkthrough(suiteName: string) {
  const suite = walkthroughSuite(suiteName);
  /** The sample list, opened from the MA-4 company. */
  const companies = () => `${suite.address}/#/companies?company=${suite.hosts["MA-4"]}`;

  /** One case in en / green with teaching on, dialogs accepted and writes guarded. */
  function walkthroughCase(name: string, samplesWalked: string, walk: Walk) {
    test(`management accounting with the mouse: ${samplesWalked} (en, green)`, async () => {
      await runCase(suite.options(name, "en", "green"), async (page) => {
        const writes = suite.guard();
        await teachingOn(page, "en", "green");
        page.on("dialog", (dialog) => void dialog.accept());
        await walk(page, writes);
      });
    }, 90_000);
  }

  return { suite, companies, walkthroughCase };
}
