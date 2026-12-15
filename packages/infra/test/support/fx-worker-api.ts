// The production worker executor and HTTP API over a test's ledger file, for FX HTTP acceptance tests.
import { randomUUID } from "node:crypto";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { expect } from "vitest";
import { errorSchema } from "@erp/core/contracts";
import { type CreateApiOptions, createApi, type LocalApi } from "../../src/http/index.ts";
import { createMasterDataStore } from "../../src/storage/master-data.ts";
import { SqliteExecutor } from "../../src/workers/executor.ts";
import type { InventoryTestLedger } from "./inventory-ledger.ts";

export type Call = (method: "GET" | "POST" | "PUT", url: string, body?: unknown) => Promise<Reply>;
export interface Reply {
  readonly status: number;
  readonly body: unknown;
}

export type WorkerServices = ReturnType<SqliteExecutor["services"]>;
/**
 * Runs `requests` against the worker executor and HTTP API that own `env`'s ledger file; `extra`
 * adds API options built over the executor's services, such as an AI mode.
 */
export async function overApi(
  env: InventoryTestLedger,
  requests: (call: Call) => Promise<void>,
  extra: (services: WorkerServices) => Partial<CreateApiOptions> = () => ({}),
) {
  await env.store.close();
  const executor = await SqliteExecutor.create({ filename: env.ledger.filename, readers: 2 });
  const services = executor.services();
  const api = await createApi({
    environment: { ERP_PORT: "0" },
    allowPortZero: true,
    webRoot: join(tmpdir(), `erp-missing-web-${randomUUID()}`),
    ...services,
    ...extra(services),
    logError: () => undefined,
  });
  try {
    await requests(await callerOf(api));
  } finally {
    await api.close();
    await executor.close();
    env.store = createMasterDataStore({ filename: env.ledger.filename });
  }
}

/**
 * Runs `requests` against the HTTP API over in-process `services`. It skips the worker start-up and
 * shutdown that make {@link overApi} cost about a second, so keep `overApi` for the wiring tests.
 */
export async function overServices(
  services: Omit<CreateApiOptions, "environment" | "allowPortZero" | "webRoot" | "logError">,
  requests: (call: Call) => Promise<void>,
) {
  const api = await createApi({
    environment: { ERP_PORT: "0" },
    allowPortZero: true,
    webRoot: join(tmpdir(), `erp-missing-web-${randomUUID()}`),
    ...services,
    logError: () => undefined,
  });
  try {
    await requests(await callerOf(api));
  } finally {
    await api.close();
  }
}

/** Starts `api` and returns a JSON caller on its host; a body is sent as `application/json`. */
export async function callerOf(api: LocalApi): Promise<Call> {
  const host = new URL(await api.listen()).host;
  return async (method, url, body) => {
    const reply = await api.app.inject({
      method,
      url,
      headers: body === undefined ? { host } : { host, "content-type": "application/json" },
      ...(body === undefined ? {} : { payload: JSON.stringify(body) }),
    });
    return { status: reply.statusCode, body: reply.json() as unknown };
  };
}

/** Asserts `reply` is the shared error body with `status` and exactly these FX params. */
export function expectFxError(reply: Reply, status: number, params: Record<string, string>) {
  expect(reply.status, JSON.stringify(reply.body)).toBe(status);
  expect(errorSchema.parse(reply.body).params).toEqual(params);
}
