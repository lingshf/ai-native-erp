// FAMA-09 (D880) acceptance 1, 2, 4 and 5 through the public HTTP API: one click creates TB01
// (FA-1, FA-3, MA-4), TB02 (FA-2), TB03 (MA-3) and TB04 (FA-37, D1304); a second click TB05–TB08
// without touching the first four. Results are checked with the existing sample assertions against
// the sample files' hand-calculated constants (FAMA §4), never against values read back. Hosts and
// the source scan are in generator-hosts.test.ts.
import { expect, it } from "vitest";
import {
  fa1ServiceCycle as fa1,
  fa2Merchandising as fa2,
  fa37EmployeeCompensation as fa37,
  ma3Allocation as ma3,
  ma4Budget as ma4,
  type SegmentReport,
} from "@erp/core/textbook";
import { ma3AllocationRequest, segmentsUrl } from "../../support/ma3-segments.ts";
import { companyReceipts, companyRowsHash } from "../../support/textbook-company-rows.ts";
import { expectCycleResults } from "../../support/textbook-expect.ts";
import {
  generate,
  generated,
  generatedFrom,
  hostsFrom,
  hostsOf,
  tb,
} from "../../support/textbook-generated.ts";
import {
  type Body,
  type Call,
  createSampleCompany,
  postDraft,
  postStep,
  startTextbookApiAt,
} from "../../support/textbook-http.ts";
import { expectTradeResults } from "../../support/textbook-trade-expect.ts";

/** FA-2's invoices by step, from the `TEXTBOOK:FA-2:<step>` external invoice the generator set. */
async function fa2Invoices(call: Call, company: string) {
  const page = await call("GET", `/api/v1/trade/invoices?company=${company}&limit=100`);
  const prefix = "TEXTBOOK:FA-2:";
  const details = await Promise.all(
    page.items.map(({ documentId }: Body) =>
      call("GET", `/api/v1/trade/invoices/${documentId}?company=${company}`),
    ),
  );
  return new Map<string, string>(
    details
      .map(({ document }: Body) => document)
      .filter(({ externalNo }: Body) => externalNo.startsWith(prefix))
      .map(({ externalNo, documentId }: Body) => [externalNo.slice(prefix.length), documentId]),
  );
}

/** A departmental P&L response reduced to the sample's report shape. */
const segmentAmounts = (body: Body): SegmentReport => ({
  columns: Object.fromEntries(
    body.columns.map(({ code, revenue, expense, profit }: Body) => [
      code,
      { revenue, expense, profit },
    ]),
  ),
  unassigned: body.unassigned,
  total: body.total,
});
const budgetActual = (call: Call, company: string) =>
  call("GET", `/api/v1/ma/budget-actual?company=${company}&month=${ma4.month}`);

it("generates TB01–TB04 in host order, then TB05–TB08 leaving the first four unchanged", async () => {
  const { call, base, filename } = await startTextbookApiAt();
  const first = await generate(base);
  expect(first.status).toBe(201);
  expect(generated(first.body)).toEqual(generatedFrom(1));
  const codes = [tb(1), tb(2), tb(3), tb(4)];
  const before = codes.map((code) => companyRowsHash(filename, code));

  const second = await generate(base);
  expect(second.status).toBe(201);
  expect(generated(second.body)).toEqual(generatedFrom(5));
  expect(codes.map((code) => companyRowsHash(filename, code))).toEqual(before);
  expect(await hostsOf(call)).toEqual([...hostsFrom(5), ...hostsFrom(1)]);

  // Acceptance 5: every MA-3 journal carries its step's ref; FA-2's opening journal marks the
  // host and its trade documents carry `TEXTBOOK:FA-2:<step>` as the external invoice (D883).
  const journals = (company: string) =>
    companyReceipts(filename, company)
      .filter(({ operation }) => operation === "journal.confirm")
      .map(({ sourceRef }) => sourceRef);
  expect(journals(tb(3))).toEqual(ma3.steps.map(({ id }) => `TEXTBOOK:MA-3:${id}`));
  const [opening, ...trade] = journals(tb(2));
  expect(opening).toBe(`TEXTBOOK:FA-2:${fa2.opening.id}`);
  expect(trade).toHaveLength(6);
  for (const ref of trade) expect(ref).toMatch(/^TRADE-(AP-INV|AR-INV|CREDIT|APPLY|PAY):/u);
  const invoiceSteps = fa2.steps.filter((step) => step.kind === "invoice").map(({ id }) => id);
  expect([...(await fa2Invoices(call, tb(2))).keys()].sort()).toEqual([...invoiceSteps].sort());
}, 60_000);

it("each generated company matches its samples' hand-calculated results", async () => {
  const { call, base } = await startTextbookApiAt();
  expect((await generate(base)).status).toBe(201);

  const budget = await budgetActual(call, "TB01");
  expect(budget.totals).toEqual(ma4.expected);
  // FA-1's three trials, statements and close, with FA-3's cash flow statement before and after.
  await expectCycleResults(call, "TB01", fa1);
  expect(await budgetActual(call, "TB01")).toEqual(budget);

  await expectTradeResults(call, "TB02", fa2, await fa2Invoices(call, "TB02"));

  expect(segmentAmounts(await call("GET", segmentsUrl("TB03")))).toEqual(ma3.expected.before);
  const candidate = await call("POST", "/api/v1/ma/allocation", ma3AllocationRequest("TB03"));
  await postDraft(call, "TB03", candidate);
  expect(segmentAmounts(await call("GET", segmentsUrl("TB03")))).toEqual(ma3.expected.after);

  await expectCycleResults(call, "TB04", fa37);
}, 60_000);

it("names the second company when its posting fails, keeps the first whole and stops", async () => {
  const { call, base, filename } = await startTextbookApiAt("TB02");
  await createSampleCompany(call, "REAL", fa1);
  await postStep(call, "REAL", fa1.steps[0]);
  const real = companyRowsHash(filename, "REAL");

  const failed = await generate(base);
  expect(failed.status).toBe(503);
  expect(failed.body).toMatchObject({
    code: "UNAVAILABLE",
    params: { incompleteCompany: "TB02", completedCompanies: "TB01" },
  });
  const { items } = await call("GET", "/api/v1/companies");
  expect(items.map(({ code }: Body) => code).sort()).toEqual(["REAL", "TB01", "TB02"]);
  await expectCycleResults(call, "TB01", fa1);
  expect(companyRowsHash(filename, "REAL")).toBe(real);
}, 60_000);
