// FAMA-08 (D861) AC2–AC4 over loopback HTTP: budget save rules, whole-month replacement, verdict
// edges, and the read-only budget-actual report. Built on the FA-1 company's posted January.
import { expect, it } from "vitest";
import { fa1ServiceCycle as sample } from "@erp/core/textbook";
import { snapshotCompanyDb, watchCommits } from "../support/company-db-snapshot.ts";
import {
  type Call,
  createSampleCompany,
  minor,
  postStep,
  startTextbookApiAt,
} from "../support/textbook-http.ts";

const { month } = sample.company;
type Row = { account: string; amount: string };
const account = (code: string, fields: object) => ({
  company: "FA1",
  code,
  revision: 0,
  purpose: "general",
  controlModule: null,
  contraOf: null,
  manualAllowed: true,
  active: true,
  ...fields,
});
const expense6100 = account("6100", {
  name: "差旅费 / Travel",
  category: "EXPENSE",
  reportGroup: "operatingExpense",
  normalSide: "DEBIT",
});

async function startFa1(posted: boolean) {
  const api = await startTextbookApiAt();
  await createSampleCompany(api.call, "FA1", sample);
  if (posted) for (const step of sample.steps) await postStep(api.call, "FA1", step);
  const send = async (method: "GET" | "PUT", url: string, payload?: object) => {
    const response = await fetch(new URL(url, api.base), {
      method,
      ...(payload
        ? { headers: { "content-type": "application/json" }, body: JSON.stringify(payload) }
        : {}),
    });
    return { status: response.status, body: await response.json() };
  };
  const save = (revision: number, rows: Row[]) =>
    send("PUT", "/api/v1/ma/budgets", { company: "FA1", month, revision, rows });
  return { ...api, send, save };
}
const budgetActual = (call: Call) =>
  call("GET", `/api/v1/ma/budget-actual?company=FA1&month=${month}`);
const amounts = (body: { rows: Row[] }) =>
  body.rows.map(({ account, amount }) => [account, amount]);

it("AC2: rejects stale, ineligible, duplicate, malformed and oversized saves without writing", async () => {
  const { call, filename, save } = await startFa1(false);
  await call(
    "POST",
    "/api/v1/accounts",
    account("6200", { ...expense6100, code: "6200", active: false }),
  );
  await call(
    "POST",
    "/api/v1/accounts",
    account("4010", {
      name: "销售折让 / Sales allowances",
      category: "REVENUE",
      reportGroup: "sales",
      normalSide: "DEBIT",
      contraOf: "4000",
    }),
  );
  expect((await save(0, [{ account: "4000", amount: "15000.00" }])).body.revision).toBe(1);
  const commits = watchCommits(filename);
  try {
    const before = { hash: snapshotCompanyDb(filename).hash, version: commits.version() };
    const rejected = async (
      revision: number,
      rows: Row[],
      status: number,
      path: string,
      rule: string,
    ) => {
      const reply = await save(revision, rows);
      expect(reply.status, JSON.stringify(rows)).toBe(status);
      expect(reply.body.fieldErrors).toEqual([{ path, messageKey: `api.error.budget.${rule}` }]);
    };
    await rejected(0, [{ account: "4000", amount: "1.00" }], 409, "revision", "stale");
    for (const code of ["1000", "6200", "4010", "9999"])
      await rejected(
        1,
        [{ account: code, amount: "1.00" }],
        400,
        "rows.0.account",
        "not_budget_account",
      );
    const duplicate = [
      { account: "4000", amount: "1.00" },
      { account: "4000", amount: "2.00" },
    ];
    await rejected(1, duplicate, 400, "rows.1.account", "duplicate");
    for (const amount of ["-1.00", "1.001", "1e3", ""])
      await rejected(1, [{ account: "4000", amount }], 400, "rows.0.amount", "amount");
    const tooMany = Array.from({ length: 501 }, () => ({ account: "4000", amount: "1.00" }));
    await rejected(1, tooMany, 400, "rows", "too_many_rows");
    expect({ hash: snapshotCompanyDb(filename).hash, version: commits.version() }).toEqual(before);
  } finally {
    commits.close();
  }
});

it("AC2: every save bumps the revision and replaces the whole month; empty rows clear it", async () => {
  const { call, save } = await startFa1(false);
  await call("POST", "/api/v1/accounts", expense6100);
  const three = [
    { account: "4000", amount: "15000.00" },
    { account: "5300", amount: "8000.5" },
    { account: "6100", amount: "300" },
  ];
  const first = await save(0, three);
  expect(first.status).toBe(200);
  expect(first.body).toMatchObject({ company: "FA1", month, revision: 1, scale: 2 });
  expect(amounts(first.body)).toEqual([
    ["4000", "15000.00"],
    ["5300", "8000.50"],
    ["6100", "300.00"],
  ]);
  expect(amounts((await save(1, [{ account: "5300", amount: "8000.00" }])).body)).toEqual([
    ["5300", "8000.00"],
  ]);
  const read = await call("GET", `/api/v1/ma/budgets?company=FA1&month=${month}`);
  expect(read.revision).toBe(2);
  expect(amounts(read)).toEqual([["5300", "8000.00"]]);
  const cleared = await save(2, []);
  expect(cleared.body).toMatchObject({ revision: 3, rows: [] });
  expect(
    (await budgetActual(call)).rows.every((row: { budget: string }) => row.budget === "0.00"),
  ).toBe(true);
});

it("AC3/AC4: even, zero-budget and inactive edges; totals equal the income statement; reads write nothing", async () => {
  const { call, filename, save } = await startFa1(true);
  await save(0, [
    { account: "4000", amount: "13000.00" },
    { account: "5300", amount: "8700.00" },
  ]);
  const even = await budgetActual(call);
  for (const measure of [
    ...even.rows,
    even.totals.revenue,
    even.totals.expense,
    even.totals.profit,
  ])
    expect(measure).toMatchObject({ variance: "0.00", rate: "0.00", verdict: "even" });

  await postStep(call, "FA1", {
    id: "FAMA-08-wages",
    kind: "normal",
    date: `${month}-31`,
    description: "Wages",
    lines: [
      { account: "5100", debit: "500.00", credit: "" },
      { account: "1000", debit: "", credit: "500.00" },
    ],
  });
  await save(1, [
    { account: "4000", amount: "13000.00" },
    { account: "5100", amount: "0" },
  ]);
  const admin = sample.accounts.find((row) => row.code === "5300");
  await call("PUT", "/api/v1/accounts", account("5300", { ...admin, revision: 1, active: false }));

  const commits = watchCommits(filename);
  try {
    const before = { hash: snapshotCompanyDb(filename).hash, version: commits.version() };
    const report = await budgetActual(call);
    expect(report.rows.find((row: { code: string }) => row.code === "5100")).toMatchObject({
      budgetable: true,
      budget: "0.00",
      actual: "500.00",
      variance: "500.00",
      rate: null,
      verdict: "unfavourable",
    });
    expect(report.rows.find((row: { code: string }) => row.code === "5300")).toMatchObject({
      budgetable: false,
      budget: "0.00",
      actual: "8700.00",
    });
    const income = await call(
      "GET",
      `/api/v1/reports/income?company=FA1&month=${month}&stage=adjusted`,
    );
    const actual = (measure: { actual: string }) => minor(measure.actual, 2);
    expect({
      revenue: actual(report.totals.revenue),
      expense: actual(report.totals.expense),
      profit: actual(report.totals.profit),
    }).toEqual(income.income.month);
    await call("GET", `/api/v1/ma/budgets?company=FA1&month=${month}`);
    expect({ hash: snapshotCompanyDb(filename).hash, version: commits.version() }).toEqual(before);
  } finally {
    commits.close();
  }
}, 60_000);
