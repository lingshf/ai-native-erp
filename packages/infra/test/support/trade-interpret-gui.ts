// AI-31 rule 14 (D1167 ④): seed and page steps for trade-interpret-gui.slow.test.ts. DEFAULT gets
// profile PAY, terms N30 and PARTY_COUNT vendor parties saved straight through the repository, so its party list has two pages.
import type { Page } from "playwright";
import type { TradeConfig } from "@erp/core/domain";
import { tradeInterpretWords } from "../../../web/src/trade-master/trade-interpret.tsx";
import { type Language, label } from "../../../web/src/ui/index.ts";
import type { createMasterDataStore } from "../../src/storage/master-data.ts";
import { tradeRows } from "./ai-interpret-trade-config.ts";
import { button, tableRow } from "./business-events-gui.ts";

export const PARTY_COUNT = 150;
const SAVED_AT = "2026-01-02T08:00:00.000Z";

export const partyCode = (index: number) => `P${String(index).padStart(3, "0")}`;

const party = (index: number): TradeConfig => ({
  kind: "tradeParty",
  code: partyCode(index),
  active: true,
  revision: 1,
  data: {
    name: `Vendor ${index}`,
    from: "2026-01-01",
    to: "2026-12-31",
    role: "vendor",
    apProfile: "PAY",
    arProfile: null,
    terms: "N30",
    allowedTaxCodes: [],
    defaultDimensions: {},
  },
});

/** Saves the parties at revision 1 in DEFAULT, after the profile and terms they name. */
export async function seedParties(store: ReturnType<typeof createMasterDataStore>) {
  await store.write(async (repo) => {
    for (const row of [tradeRows.apProfile, tradeRows.terms])
      await repo.saveTradeConfig("DEFAULT", row, 0, SAVED_AT);
    for (let index = 0; index < PARTY_COUNT; index++)
      await repo.saveTradeConfig("DEFAULT", party(index), 0, SAVED_AT);
  });
}

const listName = (language: Language) => label(language, "trade.tradeParty");

/** Party `code`'s row in the party list. */
export const partyRow = (page: Page, language: Language, code: string) =>
  tableRow(page, listName(language), code);

/** Party `code`'s ✦ button. */
export const partyStar = (page: Page, language: Language, code: string) =>
  button(partyRow(page, language, code), tradeInterpretWords[language].name(code));

/** Opens DEFAULT's party list with every page loaded; returns its scroll container. */
export async function openParties(page: Page, address: string, language: Language) {
  await page.goto(`${address}/#/trade?company=DEFAULT`);
  const table = page.getByRole("table", { name: listName(language), exact: true });
  await table.getByRole("cell", { name: partyCode(0), exact: true }).waitFor();
  await button(page, label(language, "master.loadMore")).last().click();
  await page.locator(`table[aria-rowcount="${PARTY_COUNT + 1}"]`).waitFor();
  return { list: page.getByRole("region", { name: listName(language), exact: true }) };
}
