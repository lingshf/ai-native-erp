// FAMA-01 (D841): FA-1, a service business's month from journal entries to the statements,
// on a new company through the public HTTP API. Expectations are the sample's hand-calculated
// constants (FAMA §4), never values read back from the system.
import { expect, it } from "vitest";
import { fa1ServiceCycle as sample } from "@erp/core/textbook";
import { expectCycleResults } from "../../support/textbook-expect.ts";
import {
  type Call,
  createSampleCompany,
  postStep,
  startTextbookApi,
  trialReport,
} from "../../support/textbook-http.ts";

const { month } = sample.company;

/** Another company in the same database (acceptance item 3), posting capital and revenue
 * on the default chart only. */
async function seedNeighbour(call: Call) {
  await createSampleCompany(call, "OTHER", sample, []);
  for (const step of sample.steps.filter(({ id }) => id === "1" || id === "5"))
    await postStep(call, "OTHER", step);
  return await trialReport(call, "OTHER", month, "adjusted");
}

it("FA-1: the service-business cycle matches the hand-calculated trial balances and statements", async () => {
  const call = await startTextbookApi();
  const neighbour = await seedNeighbour(call);
  await createSampleCompany(call, "FA1", sample);
  for (const step of sample.steps) {
    const receipt = await postStep(call, "FA1", step);
    expect(receipt.module).toBeNull();
  }

  await expectCycleResults(call, "FA1", sample);

  const after = await trialReport(call, "OTHER", month, "adjusted");
  expect(after.trial).toEqual(neighbour.trial);
});
