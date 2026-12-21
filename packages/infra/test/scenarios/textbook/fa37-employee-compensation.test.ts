// FA-37 (D1304): employee compensation — payroll accrued and paid, social insurance, housing fund,
// accrued paid absences and a termination benefit — on a new company through the public HTTP API,
// from journal entries to the three trials, the statements and the cash flow statement. Expectations
// are the sample's hand-calculated constants, never values read back from the system.
import { expect, it } from "vitest";
import { fa37EmployeeCompensation as sample } from "@erp/core/textbook";
import { expectCycleResults } from "../../support/textbook-expect.ts";
import {
  type Body,
  type Call,
  createSampleCompany,
  postStep,
  startTextbookApi,
} from "../../support/textbook-http.ts";

/** Each posted journal's `entry.kind`, read from its detail, by source reference. */
async function postedKinds(call: Call, company: string): Promise<Record<string, string>> {
  const page = await call("GET", `/api/v1/journals?company=${company}&status=posted&limit=100`);
  const details: Body[] = await Promise.all(
    page.items.map(({ id }: Body) => call("GET", `/api/v1/journals/${id}?company=${company}`)),
  );
  return Object.fromEntries(details.map(({ entry }) => [entry.sourceRef, entry.kind]));
}

it("FA-37: employee compensation matches the hand-calculated trials, statements and cash flow", async () => {
  const call = await startTextbookApi();
  await createSampleCompany(call, "FA37", sample);
  for (const step of sample.steps) await postStep(call, "FA37", step);

  expect(await postedKinds(call, "FA37")).toEqual(
    Object.fromEntries(
      sample.steps.map(({ id }) => [
        `TEXTBOOK:${id}`,
        id === "A1" || id === "A2" ? "adjusting" : "normal",
      ]),
    ),
  );
  await expectCycleResults(call, "FA37", sample);
});
