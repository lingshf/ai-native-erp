// FAMA-06 (D862): MA-3 through the public API. The departmental P&L before and after the
// allocation, the allocation candidate and its posting match the sample's hand-calculated
// constants (FAMA §4); reading the P&L and asking for a candidate never write.
import { expect, it } from "vitest";
import { ma3Allocation as sample, type SegmentReport } from "@erp/core/textbook";
import { snapshotCompanyDb, watchCommits } from "../../support/company-db-snapshot.ts";
import {
  type Call,
  minor,
  postDraft,
  startTextbookApiAt,
  trialReport,
} from "../../support/textbook-http.ts";
import {
  ma3AllocationRequest,
  postMa3Steps,
  seedMa3Company,
  segmentsUrl,
} from "../../support/ma3-segments.ts";

const company = "MA3";
const { month } = sample.company;
const names = Object.fromEntries(sample.dimension.values.map((value) => [value.code, value.name]));

/** The expected payload: every value is active and named as in the sample. */
const report = (expected: SegmentReport) => ({
  currency: "CNY",
  dimension: { code: sample.dimension.code, name: sample.dimension.name },
  columns: Object.entries(expected.columns).map(([code, amounts]) => ({
    code,
    name: names[code],
    active: true,
    ...amounts,
  })),
  unassigned: expected.unassigned,
  total: expected.total,
});

/** The total row equals the adjusted income statement of the month. */
async function expectIncomeTotal(call: Call, total: SegmentReport["total"]) {
  const trial = await trialReport(call, company, month, "adjusted");
  expect(trial.income.month).toEqual({
    revenue: minor(total.revenue, 2),
    expense: minor(total.expense, 2),
    profit: minor(total.profit, 2),
  });
}

it("MA-3: departmental P&L, allocation candidate and posting match the textbook", async () => {
  const { call, filename } = await startTextbookApiAt();
  await seedMa3Company(call, company);
  await postMa3Steps(call, company);

  const commits = watchCommits(filename);
  const state = () => ({ hash: snapshotCompanyDb(filename).hash, commits: commits.version() });
  try {
    const before = state();
    expect(await call("GET", segmentsUrl(company))).toEqual(report(sample.expected.before));
    const candidate = await call("POST", "/api/v1/ma/allocation", ma3AllocationRequest(company));
    expect(state()).toEqual(before);

    expect(candidate).toMatchObject({
      revision: 0,
      date: "2026-01-31",
      kind: "normal",
      operation: "journal",
      headerDimensions: {},
      lines: sample.allocation.lines.map(({ value, ...line }) => ({
        ...line,
        dimensions: { DEPT: value },
        suspense: null,
      })),
    });
    expect(candidate.memo).toContain("4 : 5");
    expect(candidate.memo).toContain("44.44% : 55.56%");
    await expectIncomeTotal(call, sample.expected.before.total);

    await postDraft(call, company, candidate);
    expect(state().commits).not.toBe(before.commits);
    expect(await call("GET", segmentsUrl(company))).toEqual(report(sample.expected.after));
    await expectIncomeTotal(call, sample.expected.after.total);
  } finally {
    commits.close();
  }
}, 10_000);
