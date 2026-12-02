// FAMA-05 (D859): FA-2, a merchandising month with 13 % VAT, on a new company through the
// public HTTP API: a credit purchase and sale, a sales return, its application and two
// settlements. Expectations are the sample's hand-calculated constants (FAMA §4), never values
// read back from the system.
import { expect, it } from "vitest";
import { fa2Merchandising as sample } from "@erp/core/textbook";
import { startTextbookApi, trialReport } from "../../support/textbook-http.ts";
import { setupTradeCompany } from "../../support/textbook-trade.ts";
import { runTradeSteps } from "../../support/textbook-trade-steps.ts";
import { expectTradeResults } from "../../support/textbook-trade-expect.ts";

const { month } = sample.company;

it("FA-2: the merchandising month matches the hand-calculated results", async () => {
  const call = await startTextbookApi();
  // Acceptance item 5: another company in the same database with its own purchase and sale.
  await setupTradeCompany(call, "OTHER", sample);
  await runTradeSteps(call, "OTHER", sample, sample.steps.slice(0, 2));
  const neighbour = await trialReport(call, "OTHER", month, "adjusted");

  await setupTradeCompany(call, "FA2", sample);
  const items = await runTradeSteps(call, "FA2", sample);

  await expectTradeResults(call, "FA2", sample, items);
  expect((await trialReport(call, "OTHER", month, "adjusted")).trial).toEqual(neighbour.trial);
}, 60_000);
