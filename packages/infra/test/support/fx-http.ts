// FX-02 acceptance 8: the FX routes over the real FxService and a copy of the §13.6 ledger.
import { randomUUID } from "node:crypto";
import { copyFile, mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import Database from "better-sqlite3";
import { onTestFinished } from "vitest";
import { FxService } from "@erp/core/application";
import { createApi } from "../../src/http/index.ts";
import { createMasterDataStore } from "../../src/storage/master-data.ts";
import { fxBaselineLedger, fxSettingsInput } from "./fx-fixture.ts";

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
  /** `path` is relative to DEFAULT's prefix unless it starts with `/`. */
  async function call(method: "GET" | "POST", path: string, body?: unknown) {
    const response = await api.server.inject({
      method,
      url: path.startsWith("/") ? path : `${fxRoot}/${path}`,
      headers: body === undefined ? { host } : { host, "content-type": "application/json" },
      ...(body === undefined ? {} : { payload: JSON.stringify(body) }),
    });
    return { status: response.statusCode, body: response.json() as unknown };
  }
  return { filename, store, call };
}

/** Writes `count` foreign currencies (QAA, QAB, ...) and `count` settings revisions straight to storage. */
export function seedLongLists(filename: string, count: number): void {
  const letter = (index: number) => String.fromCharCode(65 + index);
  const settings = fxSettingsInput(filename, "2026-07-01");
  const db = new Database(filename);
  try {
    const currency = db.prepare(
      "INSERT INTO currencies(company_id,code,scale,active,recorded_at) VALUES('DEFAULT',?,2,1,'2026-07-01T00:00:00.000Z')",
    );
    const revision = db.prepare(
      "INSERT INTO fx_settings(company_id,revision,realized_gain,realized_loss,unrealized_gain,unrealized_loss,effective_from,recorded_at) VALUES('DEFAULT',?,?,?,?,?,?,'2026-07-01T00:00:00.000Z')",
    );
    db.transaction(() => {
      for (let index = 0; index < count; index++) {
        currency.run(`Q${letter(Math.floor(index / 26))}${letter(index % 26)}`);
        const { realizedGain, realizedLoss, unrealizedGain, unrealizedLoss, effectiveFrom } =
          settings;
        revision.run(
          index + 1,
          realizedGain,
          realizedLoss,
          unrealizedGain,
          unrealizedLoss,
          effectiveFrom,
        );
      }
    })();
  } finally {
    db.close();
  }
}
