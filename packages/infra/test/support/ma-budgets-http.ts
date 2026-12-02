// FAMA-08 (D861): the FA-1 company behind loopback HTTP for the budget API tests.
import { fa1ServiceCycle as sample } from "@erp/core/textbook";
import { type Call, createSampleCompany, postStep, startTextbookApiAt } from "./textbook-http.ts";

export const { month } = sample.company;
export type Row = { account: string; amount: string };
export const account = (code: string, fields: object) => ({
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
export const expense6100 = account("6100", {
  name: "差旅费 / Travel",
  category: "EXPENSE",
  reportGroup: "operatingExpense",
  normalSide: "DEBIT",
});

export async function startFa1(posted: boolean) {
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
export const budgetActual = (call: Call) =>
  call("GET", `/api/v1/ma/budget-actual?company=FA1&month=${month}`);
