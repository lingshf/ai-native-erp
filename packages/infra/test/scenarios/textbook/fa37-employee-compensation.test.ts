// FA-37 (D1304): employee compensation — payroll accrued and paid, social insurance, housing fund,
// union fees and accrued paid absences — on a new company through the public HTTP API, from journal
// entries to the three trials, the statements and the cash flow statement. Expectations are the
// sample's hand-calculated constants, never values read back from the system.
import { it } from "vitest";
import { fa37EmployeeCompensation as sample } from "@erp/core/textbook";
import { expectCycleResults } from "../../support/textbook-expect.ts";
import { createSampleCompany, postStep, startTextbookApi } from "../../support/textbook-http.ts";

it("FA-37: employee compensation matches the hand-calculated trials, statements and cash flow", async () => {
  const call = await startTextbookApi();
  await createSampleCompany(call, "FA37", sample);
  for (const step of sample.steps) await postStep(call, "FA37", step);

  await expectCycleResults(call, "FA37", sample);
});
