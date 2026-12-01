// FX-02 acceptance 8: the FX routes over the real FxService and a copy of the §13.6 ledger.
import { randomUUID } from "node:crypto";
import { copyFile, mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { onTestFinished } from "vitest";
import { FxService } from "@erp/core/application";
import { createApi } from "../../src/http/index.ts";
import { createMasterDataStore } from "../../src/storage/master-data.ts";
import { fxBaselineLedger } from "./fx-fixture.ts";

export const fxRoot = "/api/v1/companies/DEFAULT";

/** Builds the shared ledger once per file; returns it and its cleanup. */
export async function fxHttpTemplate() {
  const directory = await mkdtemp(join(tmpdir(), "erp-fx02-http-template-"));
  const template = join(directory, "template.sqlite");
  await fxBaselineLedger(template);
  return { template, cleanup: () => rm(directory, { recursive: true, force: true }) };
}

/** An API over a fresh copy of `template`; `call` sends JSON when given a body. */
export async function fxApi(template: string) {
  const directory = await mkdtemp(join(tmpdir(), "erp-fx02-http-"));
  const filename = join(directory, "ledger.sqlite");
  await copyFile(template, filename);
  const store = createMasterDataStore({ filename });
  const api = await createApi({
    environment: { ERP_PORT: "0" },
    allowPortZero: true,
    webRoot: join(tmpdir(), `erp-missing-web-${randomUUID()}`),
    logError: () => undefined,
    fx: new FxService(store),
  });
  onTestFinished(async () => {
    await api.close();
    await store.close();
    await rm(directory, { recursive: true, force: true });
  });
  const host = new URL(await api.listen()).host;
  async function call(method: "GET" | "POST", path: string, body?: unknown) {
    const response = await api.server.inject({
      method,
      url: `${fxRoot}/${path}`,
      headers: body === undefined ? { host } : { host, "content-type": "application/json" },
      ...(body === undefined ? {} : { payload: JSON.stringify(body) }),
    });
    return { status: response.statusCode, body: response.json() as unknown };
  }
  return { filename, call };
}
