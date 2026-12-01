// TAX-03 test support: the tax settlement routes on a listening API, called through inject.
import { randomUUID } from "node:crypto";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { onTestFinished } from "vitest";
import type { ApplicationServices } from "@erp/core/application";
import { createApi } from "../../src/http/index.ts";

export const taxRoot = "/api/v1/tax-settlements";

export interface TaxResponse {
  readonly status: number;
  // biome-ignore lint/suspicious/noExplicitAny: response bodies are asserted per test
  readonly body: any;
}
export type TaxCall = (
  method: "GET" | "POST" | "PUT",
  url: string,
  payload?: object,
) => Promise<TaxResponse>;

/** Starts the API with `tax` (or without it) and returns a caller for its routes. */
export async function startTaxApi(tax?: ApplicationServices["tax"]): Promise<TaxCall> {
  const api = await createApi({
    environment: { ERP_PORT: "0" },
    allowPortZero: true,
    webRoot: join(tmpdir(), `erp-missing-web-${randomUUID()}`),
    logError: () => undefined,
    ...(tax ? { tax } : {}),
  });
  onTestFinished(() => api.close());
  const host = new URL(await api.listen()).host;
  return async (method, url, payload) => {
    const response = await api.server.inject({
      method,
      url: `${taxRoot}${url}`,
      headers: { host },
      ...(payload ? { payload } : {}),
    });
    return { status: response.statusCode, body: response.json() };
  };
}

/** Previews `body` at `path`, then confirms it with the previewed fingerprint and a new key. */
export async function confirmVia(call: TaxCall, path: string, body: object) {
  const preview = await call("POST", `${path}/preview`, body);
  const confirmation = { fingerprint: preview.body.fingerprint, idempotencyKey: randomUUID() };
  const confirmed = await call("POST", `${path}/confirm`, { ...body, ...confirmation });
  return { preview, confirmed, confirmation };
}

/** The rule reason of an error response, with its HTTP status. */
export const rejection = (response: TaxResponse) => ({
  status: response.status,
  reason: response.body.params?.reason,
});
