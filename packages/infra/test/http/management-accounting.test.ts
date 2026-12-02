// FAMA-03 (D857): request handling of the CVP routes, apart from the books (MA-1 e2e).
import { afterEach, expect, it } from "vitest";
import type { CvpActualsRequest } from "@erp/core/application";
import { createApi } from "@erp/infra/http";
import { ma1Cvp } from "@erp/core/textbook";

type Api = Awaited<ReturnType<typeof createApi>>;
let api: Api | undefined;
afterEach(async () => {
  await api?.close();
  api = undefined;
});

async function start(managementAccounting?: {
  actuals: (input: CvpActualsRequest) => Promise<never>;
}) {
  api = await createApi({
    environment: { ERP_PORT: "0" },
    allowPortZero: true,
    logError: () => undefined,
    ...(managementAccounting ? { managementAccounting } : {}),
  });
  const host = new URL(await api.listen()).host;
  const server = api.server;
  return (url: string, payload: string, contentType = "application/json") =>
    server.inject({ method: "POST", url, headers: { host, "content-type": contentType }, payload });
}

it("calculates without a company or service, and rejects malformed requests", async () => {
  const post = await start();
  const ok = await post("/api/v1/ma/cvp", JSON.stringify(ma1Cvp.inputs));
  expect(ok.statusCode).toBe(200);
  expect(ok.json()).toEqual({ status: "result", ...ma1Cvp.expected });
  expect((await post("/api/v1/ma/cvp", "price=60", "text/plain")).statusCode).toBe(415);
  expect((await post("/api/v1/ma/cvp?x=1", JSON.stringify(ma1Cvp.inputs))).statusCode).toBe(400);
  const extra = JSON.stringify({ ...ma1Cvp.inputs, company: "DEFAULT" });
  expect((await post("/api/v1/ma/cvp", extra)).statusCode).toBe(400);
  const missing = JSON.stringify({ ...ma1Cvp.inputs, price: undefined });
  expect((await post("/api/v1/ma/cvp", missing)).statusCode).toBe(400);
});

it("reads actuals only through the service, which may be unavailable", async () => {
  const request = { company: "DEFAULT", month: "2026-01", product: "BOLT", expenseAccounts: [] };
  expect(
    (await (await start())("/api/v1/ma/cvp/actuals", JSON.stringify(request))).statusCode,
  ).toBe(503);
  await api?.close();
  const calls: CvpActualsRequest[] = [];
  const post = await start({
    actuals: async (input) => {
      calls.push(input);
      throw new Error("not reached");
    },
  });
  expect(
    (await post("/api/v1/ma/cvp/actuals", JSON.stringify({ ...request, month: "2026-1" })))
      .statusCode,
  ).toBe(400);
  expect(calls).toEqual([]);
});
