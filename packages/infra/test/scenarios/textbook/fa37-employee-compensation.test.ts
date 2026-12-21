// FA-37 (D1304): employee compensation — payroll accrued and paid, social insurance, housing fund,
// union fees and accrued paid absences — on a new company through the public HTTP API, from journal
// entries to the three trials, the statements and the cash flow statement. Expectations are the
// sample's hand-calculated constants, never values read back from the system.
import { expect, it } from "vitest";
import { fa37EmployeeCompensation as sample } from "@erp/core/textbook";
import { expectCycleResults } from "../../support/textbook-expect.ts";
import {
  type Body,
  createSampleCompany,
  postStep,
  startTextbookApi,
} from "../../support/textbook-http.ts";

it("FA-37: employee compensation matches the hand-calculated trials, statements and cash flow", async () => {
  const call = await startTextbookApi();
  await createSampleCompany(call, "FA37", sample);
  for (const step of sample.steps) await postStep(call, "FA37", step);

  const page = await call("GET", "/api/v1/journals?company=FA37&status=posted&limit=100");
  const kinds = Object.fromEntries(page.items.map((item: Body) => [item.sourceRef, item.kind]));
  expect(kinds).toEqual(
    Object.fromEntries(
      sample.steps.map(({ id }) => [
        `TEXTBOOK:${id}`,
        id === "A1" || id === "A2" ? "adjusting" : "normal",
      ]),
    ),
  );

  await expectCycleResults(call, "FA37", sample);
});
