// FAMA-07 (D863): MA-2 through the public API. A new company with seven accounts; the variances
// and the candidate entry match the sample's hand-calculated constants (FAMA §4), the endpoint
// writes nothing, and the candidate posts to a trial balance of the same amounts.
import { expect, it } from "vitest";
import { ma2StandardCost as sample } from "@erp/core/textbook";
import { snapshotCompanyDb, watchCommits } from "../../support/company-db-snapshot.ts";
import { postDraft, startTextbookApiAt } from "../../support/textbook-http.ts";
import {
  createVarianceCompany,
  expectMa2Trial,
  ma2Request,
  varianceAccounts,
  varianceDate,
} from "../../support/variance-company.ts";

const { expected } = sample;

it("MA-2: the variance entry matches the textbook, writes nothing and posts", async () => {
  const { call, filename } = await startTextbookApiAt();
  await createVarianceCompany(call, "MA2");

  const before = snapshotCompanyDb(filename);
  const commits = watchCommits(filename);
  try {
    const version = commits.version();
    const result = await call("POST", "/api/v1/ma/variance", ma2Request("MA2"));
    expect(snapshotCompanyDb(filename).hash).toBe(before.hash);
    expect(commits.version()).toBe(version);

    expect(result).toMatchObject({
      company: "MA2",
      date: varianceDate,
      currency: "CNY",
      scale: 2,
      standard: expected.standard,
      actual: expected.actual,
      lines: expected.lines,
    });
    expect(result.variances).toEqual([
      { kind: "materialsPrice", amount: "-1050.00", verdict: "favourable", roundingNote: false },
      {
        kind: "materialsQuantity",
        amount: "1500.00",
        verdict: "unfavourable",
        roundingNote: false,
      },
      { kind: "labourRate", amount: "520.00", verdict: "unfavourable", roundingNote: false },
      { kind: "labourEfficiency", amount: "800.00", verdict: "unfavourable", roundingNote: false },
    ]);
    const { candidate } = result;
    expect(candidate).toMatchObject({
      revision: 0,
      date: varianceDate,
      memo: `标准成本差异：产量 ${sample.inputs.units}`,
      kind: "normal",
    });
    expect(candidate.lines).toEqual(
      expected.lines.map((line) => ({
        account: varianceAccounts[line.role as keyof typeof varianceAccounts],
        debit: line.debit,
        credit: line.credit,
        dimensions: {},
        suspense: null,
      })),
    );

    // Positive control: posting through the same fixture changes both probes.
    await postDraft(call, "MA2", candidate);
    expect(commits.version()).not.toBe(version);
    expect(snapshotCompanyDb(filename).hash).not.toBe(before.hash);
  } finally {
    commits.close();
  }

  await expectMa2Trial(call, "MA2");
});
