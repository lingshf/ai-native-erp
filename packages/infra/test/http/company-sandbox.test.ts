// FAMA-02a (D842): a company is created as a sandbox or a real one, the flag is returned read-only
// on every company, defaults to real and can never change through the API.
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import Database from "better-sqlite3";
import { MasterDataService } from "@erp/core/application";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { createApi } from "../../src/http/index.ts";
import { createSqliteStorage } from "../../src/storage/index.ts";
import { createMasterDataStore } from "../../src/storage/master-data.ts";

const company = {
  code: "DEMO",
  name: "Demo Co",
  currency: "CNY",
  scale: 2,
  year: 2026,
  closeMode: "annual",
} as const;

describe("company sandbox flag over HTTP and real SQLite", () => {
  let directory: string;
  let store: ReturnType<typeof createMasterDataStore>;
  let api: Awaited<ReturnType<typeof createApi>>;
  let host: string;
  beforeEach(async () => {
    directory = await mkdtemp(join(tmpdir(), "erp-sandbox-company-"));
    const config = { filename: join(directory, "target.sqlite") };
    const storage = createSqliteStorage(config);
    try {
      await storage.migrate();
    } finally {
      await storage.close();
    }
    store = createMasterDataStore(config);
    const service = new MasterDataService(store, () => "2026-01-01T00:00:00.000Z");
    await service.initialize(2026);
    api = await createApi({
      environment: { ERP_PORT: "0" },
      allowPortZero: true,
      masterData: service,
      logError: () => undefined,
    });
    host = new URL(await api.listen()).host;
  });
  afterEach(async () => {
    await api?.close();
    await store?.close();
    if (directory) await rm(directory, { recursive: true, force: true });
  });
  const post = (url: string, payload: object) =>
    api.app.inject({ method: "POST", url, headers: { host }, payload });
  const companies = async () =>
    (await api.app.inject({ url: "/api/v1/companies", headers: { host } })).json().items as {
      code: string;
      sandbox: boolean;
    }[];
  const stored = () => {
    const raw = new Database(join(directory, "target.sqlite"), { readonly: true });
    try {
      return raw.prepare("SELECT company_id, sandbox FROM ledger_companies ORDER BY 1").all();
    } finally {
      raw.close();
    }
  };

  it("creates sandbox and real companies, returning the flag on create and list", async () => {
    const sandbox = await post("/api/v1/companies", { ...company, sandbox: true });
    expect(sandbox.statusCode).toBe(201);
    expect(sandbox.json()).toMatchObject({ code: "DEMO", sandbox: true, revision: 1 });
    const real = await post("/api/v1/companies", { ...company, code: "REAL" });
    expect(real.json()).toMatchObject({ code: "REAL", sandbox: false });
    const explicit = await post("/api/v1/companies", { ...company, code: "REAL2", sandbox: false });
    expect(explicit.json()).toMatchObject({ code: "REAL2", sandbox: false });
    expect((await companies()).map(({ code, sandbox }) => ({ code, sandbox }))).toEqual([
      { code: "DEFAULT", sandbox: false },
      { code: "DEMO", sandbox: true },
      { code: "REAL", sandbox: false },
      { code: "REAL2", sandbox: false },
    ]);
    expect(stored()).toEqual([
      { company_id: "DEFAULT", sandbox: 0 },
      { company_id: "DEMO", sandbox: 1 },
      { company_id: "REAL", sandbox: 0 },
      { company_id: "REAL2", sandbox: 0 },
    ]);
  });

  it("never flips the flag: a re-create conflicts and other commands reject the field as invalid", async () => {
    await post("/api/v1/companies", { ...company, sandbox: true });
    const flip = await post("/api/v1/companies", { ...company, sandbox: false });
    expect(flip.statusCode).toBe(409);
    expect(flip.json()).toMatchObject({ code: "CONFLICT" });
    const promote = await post("/api/v1/companies", { ...company, code: "DEFAULT", sandbox: true });
    expect(promote.statusCode).toBe(409);
    const account = await post("/api/v1/accounts", {
      company: "DEMO",
      code: "1500",
      name: "Equipment",
      category: "ASSET",
      reportGroup: "fixedAssets",
      normalSide: "DEBIT",
      purpose: "general",
      controlModule: null,
      contraOf: null,
      manualAllowed: true,
      active: true,
      revision: 0,
      sandbox: false,
    });
    expect(account.statusCode).toBe(400);
    expect(account.json()).toMatchObject({ code: "INVALID_REQUEST" });
    expect((await post("/api/v1/companies", { ...company, sandbox: "yes" })).statusCode).toBe(400);
    expect(stored()).toEqual([
      { company_id: "DEFAULT", sandbox: 0 },
      { company_id: "DEMO", sandbox: 1 },
    ]);
  });
});
