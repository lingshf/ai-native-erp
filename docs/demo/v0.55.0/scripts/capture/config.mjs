import { pathToFileURL } from "node:url";
import { createRequire } from "node:module";
import { join } from "node:path";
import { readFile } from "node:fs/promises";

// ERP_CAPTURE_FAKE_BROWSER (capture.selftest.mjs only, D1036 ①): a module path whose `chromium` replaces Playwright; ERP_CAPTURE_SCENES then limits the loop to the named scene functions. A real run sets neither.
export const FAKE = process.env.ERP_CAPTURE_FAKE_BROWSER;

export const { chromium } = FAKE
  ? await import(pathToFileURL(FAKE).href)
  : createRequire(join(process.cwd(), "package.json"))("playwright");

export const [base, out, seedIdsFile] = process.argv.slice(2);

if (!base || !out || !seedIdsFile) throw new Error("usage: capture-v0.55.0.mjs <address> <outDir> <seedIdsFile>");

/** What seed-docs.mjs saved: day, journalId, orderId, quoteId, stockProduct, invoices (see that script). */
export const seeded = JSON.parse(await readFile(seedIdsFile, "utf8"));

// D1305 ②: the one place the catalogue row count is defined. Derive it from the commit under test (no browser, no Vitest):
//   node --input-type=module -e "import('./packages/core/src/textbook/catalogue.ts').then(m=>console.log(m.textbookCatalogue.length))"
// Scene 110 reads the section counts from the page and checks them against the counted rows and against this number.
export const CATALOGUE_ROWS = 88;

// UI-20: the catalogue table also holds section and chapter header rows; only a sample row has a row header.
export const SAMPLE_ROWS = 'tbody tr:has(> th[scope="row"])';

export const WIDTH = 1440;

export const HEIGHT = 900;

// 90 s: the shared machine is slow while other projects run browsers; a slow load must not look like a product failure.
export const WAIT_MS = 90_000;

export const COMBOS = [
  { lang: "zh", theme: "red" },
  { lang: "en", theme: "green" },
];

export const MONTH = "2026-01";

export const log = [];
