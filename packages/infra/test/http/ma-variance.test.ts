// FAMA-07 (D863): POST /api/v1/ma/variance over a real served API. Each issue code is a 400 with
// its `api.error.variance.*` key; every posting check comes from the journal preview itself, so in
// the same unchanged state the endpoint and POST /api/v1/journals/preview give the same status,
// path and code. No call writes: an all-table hash and `PRAGMA data_version` on a held connection.
import { randomUUID } from "node:crypto";
import { expect, it } from "vitest";
import { ma2StandardCost } from "@erp/core/textbook";
import { snapshotCompanyDb, watchCommits } from "../support/company-db-snapshot.ts";
import { type Body, closeMonth, postDraft, startTextbookApiAt } from "../support/textbook-http.ts";
import {
  createVarianceCompany,
  ma2Request,
  varianceAccounts,
  varianceDate,
} from "../support/variance-company.ts";

const ma2 = ma2StandardCost.inputs;

async function varianceApi() {
  const { call, base, filename } = await startTextbookApiAt();
  await createVarianceCompany(call, "MA2");
  const post = async (url: string, payload: object) => {
    const response = await fetch(new URL(url, base), {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(payload),
    });
    return { status: response.status, body: (await response.json()) as Body };
  };
  /** `work` leaves the file's content and its commit counter unchanged. */
  const unchanged = async <T>(work: () => Promise<T>) => {
    const before = snapshotCompanyDb(filename).hash;
    const commits = watchCommits(filename);
    try {
      const version = commits.version();
      const result = await work();
      expect(commits.version()).toBe(version);
      expect(snapshotCompanyDb(filename).hash).toBe(before);
      return result;
    } finally {
      commits.close();
    }
  };
  const addAccount = (code: string, changes: object = {}) =>
    call("POST", "/api/v1/accounts", {
      company: "MA2",
      revision: 0,
      code,
      name: `Variance ${code}`,
      category: "EXPENSE",
      reportGroup: "costOfSales",
      normalSide: "DEBIT",
      purpose: "general",
      controlModule: null,
      contraOf: null,
      manualAllowed: true,
      active: true,
      ...changes,
    });
  return { call, post, unchanged, addAccount, filename };
}

const issue = (status: number, path: string, messageKey: string) => ({
  status,
  fieldErrors: [{ path, messageKey }],
});
const outcome = ({ status, body }: { status: number; body: Body }) => ({
  status,
  fieldErrors: body.fieldErrors,
});

it("answers each variance issue with 400 and its code, writing nothing", async () => {
  const { post, unchanged } = await varianceApi();
  const variance = (inputs: object, accounts?: object) =>
    post("/api/v1/ma/variance", { ...ma2Request("MA2", accounts), inputs: { ...ma2, ...inputs } });
  const tiny = Object.fromEntries(Object.keys(ma2).map((key) => [key, "0.0001"]));
  const cases: [object, string, string][] = [
    [{ units: "0" }, "inputs.units", "units_not_positive"],
    [{ units: "1.5" }, "inputs.units", "units_not_positive"],
    [{ standardPrice: "-1" }, "inputs.standardPrice", "input_not_positive"],
    [{ actualPrice: "14.50001" }, "inputs.actualPrice", "too_many_decimals"],
    [{ actualQuantity: "1000000000.0001" }, "inputs.actualQuantity", "input_too_large"],
    [
      { units: "1000000", standardQuantity: "1000000000", standardPrice: "1000000000" },
      "inputs",
      "amount_too_large",
    ],
    [
      { units: "1", standardRate: "0.001", actualHours: "1", actualRate: "0.001" },
      "inputs",
      "rounds_to_zero",
    ],
    [{ ...tiny, units: "1" }, "inputs", "rounds_to_zero"],
  ];
  await unchanged(async () => {
    for (const [inputs, path, rule] of cases)
      expect(outcome(await variance(inputs)), rule).toEqual(
        issue(400, path, `api.error.variance.${rule}`),
      );
    const duplicate = await variance({}, { ...varianceAccounts, wages: "5401" });
    expect(outcome(duplicate)).toEqual(
      issue(400, "accounts.wages", "api.error.variance.duplicate_account"),
    );
    const even = await variance({
      actualQuantity: "2000",
      actualPrice: "15",
      actualHours: "500",
      actualRate: "40",
    });
    expect(even.status).toBe(200);
    expect(even.body.variances.map((row: Body) => row.verdict)).toEqual(Array(4).fill("even"));
    expect(even.body.candidate.lines.map((line: Body) => line.account)).toEqual([
      "1405",
      "1403",
      "2211",
    ]);
  });
});

it("rejects an unpostable candidate exactly as the journal preview does", async () => {
  const { call, post, unchanged, addAccount } = await varianceApi();
  await addAccount("5411", { active: false });
  await addAccount("5412", { manualAllowed: false });
  await addAccount("5413");
  await call("POST", "/api/v1/dimensions", {
    company: "MA2",
    config: {
      revision: 0,
      active: true,
      from: "2026-01-01",
      to: "2026-12-31",
      kind: "dimension",
      code: "DEPT",
      name: "DEPT",
    },
  });
  await call("POST", "/api/v1/dimensions", {
    company: "MA2",
    config: {
      ...{ revision: 0, active: true, from: "2026-01-01", to: "2026-12-31" },
      kind: "structure",
      code: "5413",
      required: ["DEPT"],
      optional: [],
      forbidden: [],
      allowed: [],
      fixed: {},
      conditionals: [],
    },
  });
  /** The endpoint, then the same candidate straight to the journal preview, in one state. */
  const both = (inputs: object, accounts: Record<string, string>) =>
    unchanged(async () => {
      const request = { ...ma2Request("MA2", accounts), inputs: { ...ma2, ...inputs } };
      const viaVariance = await post("/api/v1/ma/variance", request);
      const { body } = await post("/api/v1/ma/variance", { ...request, accounts: undefined });
      const id = randomUUID();
      const draft = {
        id,
        revision: 0,
        sourceRef: `VARIANCE-${id}`,
        date: varianceDate,
        memo: `标准成本差异：产量 ${request.inputs.units}`,
        kind: "normal",
        operation: "journal",
        originalId: null,
        headerDimensions: {},
        lines: body.lines.map((line: Body) => ({
          account: accounts[line.role],
          debit: line.debit,
          credit: line.credit,
          dimensions: {},
          suspense: null,
        })),
      };
      const viaPreview = await post("/api/v1/journals/preview", { company: "MA2", draft });
      expect(viaVariance.body).not.toHaveProperty("candidate");
      expect(outcome(viaVariance)).toEqual(outcome(viaPreview));
      return outcome(viaVariance);
    });
  const replaced = (account: string) => ({ ...varianceAccounts, materialsQuantity: account });
  const line = (rule: string) => issue(400, "lines.2.account", `api.error.journals.${rule}`);
  expect(await both({}, replaced("5999"))).toEqual(line("account"));
  expect(await both({}, replaced("5411"))).toEqual(line("account"));
  expect(await both({}, replaced("5412"))).toEqual(line("manual"));
  expect(await both({}, replaced("5413"))).toEqual(
    issue(400, "lines.2.dimensions.DEPT", "api.error.dimensions.required"),
  );
  // The task book's figures for both materials and labour: 5 × 10^15 minor units on each.
  const overflow = {
    units: "1",
    standardQuantity: "1000000",
    standardPrice: "10000000",
    actualQuantity: "5000000",
    actualPrice: "10000000",
    standardHours: "1000000",
    standardRate: "10000000",
    actualHours: "5000000",
    actualRate: "10000000",
  };
  expect(await both(overflow, varianceAccounts)).toEqual(
    issue(400, "lines", "api.error.journals.money"),
  );

  const { body } = await post("/api/v1/ma/variance", ma2Request("MA2"));
  await postDraft(call, "MA2", body.candidate);
  await closeMonth(call, "MA2", "2026-01");
  expect(await both({}, varianceAccounts)).toMatchObject({
    fieldErrors: [{ path: "date" }],
  });
});
