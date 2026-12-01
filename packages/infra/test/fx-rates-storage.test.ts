// FX-02 acceptance 1 and 3–7a (FX-AC-2, 3, 5, 9, 10): the currency register, rate versions,
// foreign-currency accounts and FX settings through FxService on a really posted ledger.
import { copyFile, mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import Database from "better-sqlite3";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import {
  FxService,
  MasterDataService,
  type FxRateInput,
  type MasterDataStore,
} from "@erp/core/application";
import { createMasterDataStore } from "../src/storage/master-data.ts";
import { accountsByUse, fxBaselineLedger, fxSettingsInput } from "./support/fx-fixture.ts";

const company = "DEFAULT";
const usdSpot = { type: "spot", currency: "USD" } as const;
const july1: FxRateInput = { ...usdSpot, validFrom: "2026-07-01", rate: "0.91234567", factor: 1 };
const fxError = (reason: string) => ({ issue: { scope: "fx" }, reason });
const firstPage = { limit: 500 };
const currencyCodes = async (owner: string) =>
  (await fx.currencies(owner, firstPage)).items.map(({ code, scale, active }) => ({
    code,
    scale,
    active,
  }));
const revisions = async () =>
  (await fx.settings(company, firstPage)).items.map(({ revision }) => revision);

let directory: string, template: string, filename: string;
let store: MasterDataStore & { close(): Promise<void> };
let fx: FxService;
beforeAll(async () => {
  directory = await mkdtemp(join(tmpdir(), "erp-fx02-storage-"));
  template = join(directory, "template.sqlite");
  await fxBaselineLedger(template);
});
afterAll(async () => {
  if (directory) await rm(directory, { recursive: true, force: true });
});
beforeEach(async (context) => {
  filename = join(directory, `${context.task.id}.sqlite`);
  await copyFile(template, filename);
  store = createMasterDataStore({ filename });
  fx = new FxService(store);
  context.onTestFinished(() => store.close());
});

function raw<T>(work: (db: Database.Database) => T): T {
  const db = new Database(filename);
  try {
    return work(db);
  } finally {
    db.close();
  }
}

describe("the currency register", () => {
  const createCompany = (code: string, currency: string, scale: number) =>
    new MasterDataService(store).createCompany({
      code,
      name: `Fictional ${code}`,
      currency,
      scale,
      year: 2026,
      closeMode: "annual",
    });

  it("holds the accounting currency of every company, new companies included", async () => {
    await createCompany("JP", "JPY", 0);
    expect(await currencyCodes(company)).toEqual([{ code: "CNY", scale: 2, active: true }]);
    expect(await currencyCodes("JP")).toEqual([{ code: "JPY", scale: 0, active: true }]);
  });

  it("never lets one company's foreign currency constrain another company (D777)", async () => {
    await fx.registerCurrency(company, { code: "EUR", scale: 3 });
    await createCompany("EU", "EUR", 2);
    await createCompany("US", "USD", 2);
    await fx.registerCurrency("US", { code: "EUR", scale: 4 });
    expect(await currencyCodes("EU")).toEqual([{ code: "EUR", scale: 2, active: true }]);
    await expect(createCompany("E2", "EUR", 3)).rejects.toMatchObject({ code: "CONFLICT" });
  });

  it("rejects rates in unknown or deactivated currencies and never deactivates the accounting one", async () => {
    await expect(fx.addRate(company, july1)).rejects.toMatchObject(fxError("FX_CURRENCY_UNKNOWN"));
    await fx.registerCurrency(company, { code: "USD", scale: 2 });
    expect(await fx.deactivateCurrency(company, "USD")).toMatchObject({ active: false });
    await expect(fx.addRate(company, july1)).rejects.toMatchObject(fxError("FX_CURRENCY_UNKNOWN"));
    await expect(fx.deactivateCurrency(company, "CNY")).rejects.toMatchObject({ code: "CONFLICT" });
  });
});

describe("rate versions (§4.4)", () => {
  beforeEach(() => fx.registerCurrency(company, { code: "USD", scale: 2 }).then(() => undefined));
  const effective = (date: string) => fx.effectiveRate(company, { ...usdSpot, date });

  it("takes version 1 before the correction and version 2 after it, none before July 1", async () => {
    await fx.addRate(company, july1);
    expect(await effective("2026-07-03")).toMatchObject({ version: 1, rate: "0.91234567" });
    await fx.addRate(company, { ...july1, rate: "0.91" });
    expect(await effective("2026-07-06")).toMatchObject({ version: 2, rate: "0.91000000" });
    await expect(effective("2026-06-30")).rejects.toMatchObject(fxError("FX_RATE_MISSING"));
    const page = await fx.rates(company, { ...usdSpot, limit: 10 });
    expect(page.items.map(({ version, rate }) => ({ version, rate }))).toEqual([
      { version: 1, rate: "0.91234567" },
      { version: 2, rate: "0.91000000" },
    ]);
  });

  it("rejects every UPDATE and DELETE on the four tables except deactivating a currency", async () => {
    await fx.addRate(company, july1);
    await fx.registerAccountCurrency(company, {
      account: accountsByUse(filename).unused[0],
      currency: "USD",
    });
    await fx.saveSettings(company, fxSettingsInput(filename, "2026-07-01"));
    const statements = [
      "UPDATE currencies SET scale=3 WHERE code='USD'",
      "UPDATE currencies SET active=0 WHERE code='CNY'",
      "DELETE FROM currencies WHERE code='USD'",
      "UPDATE fx_rates SET rate_e8=1",
      "DELETE FROM fx_rates",
      "UPDATE account_currencies SET recorded_at='x'",
      "DELETE FROM account_currencies",
      "UPDATE fx_settings SET effective_from='2026-01-01'",
      "DELETE FROM fx_settings",
    ];
    for (const sql of statements) expect(() => raw((db) => db.exec(sql)), sql).toThrow();
    raw((db) => db.exec("UPDATE currencies SET active=0 WHERE code='USD'"));
    expect((await currencyCodes(company)).find(({ code }) => code === "USD")?.active).toBe(false);
  });
});

describe("foreign-currency accounts", () => {
  beforeEach(() => fx.registerCurrency(company, { code: "USD", scale: 2 }).then(() => undefined));
  const register = (account: string) =>
    fx.registerAccountCurrency(company, { account, currency: "USD" });

  it("accept only unused non-control accounts", async () => {
    const { used, unused } = accountsByUse(filename);
    await expect(register(used[0])).rejects.toMatchObject(fxError("FX_ACCOUNT_IN_USE"));
    await expect(register("2100")).rejects.toMatchObject({
      code: "INVALID_INPUT",
      issue: { scope: "fx", rule: "controlAccount" },
    });
    expect(await register(unused[0])).toMatchObject({ account: unused[0], currency: "USD" });
  });
});

describe("FX settings (D771)", () => {
  it("are missing until saved, then keep every revision", async () => {
    await expect(fx.settings(company, firstPage)).rejects.toMatchObject(
      fxError("FX_POLICY_MISSING"),
    );
    await fx.saveSettings(company, fxSettingsInput(filename, "2026-07-01"));
    expect(await fx.saveSettings(company, fxSettingsInput(filename, "2026-07-01"))).toMatchObject({
      revision: 2,
    });
    expect(await revisions()).toEqual([1, 2]);
  });

  it("accept only ordinary P&L accounts with distinct unrealized gain and loss, writing nothing else", async () => {
    await fx.saveSettings(company, fxSettingsInput(filename, "2026-07-01"));
    const valid = fxSettingsInput(filename, "2026-07-02");
    const rejected = [
      [{ ...valid, realizedGain: "1000" }, "realizedGain", "profitAndLossAccount"],
      [{ ...valid, realizedLoss: "2000" }, "realizedLoss", "profitAndLossAccount"],
      [{ ...valid, unrealizedGain: "2100" }, "unrealizedGain", "controlAccount"],
      [{ ...valid, unrealizedLoss: valid.unrealizedGain }, "unrealizedLoss", "distinctAccounts"],
    ] as const;
    for (const [input, path, rule] of rejected)
      await expect(fx.saveSettings(company, input), rule).rejects.toMatchObject({
        code: "INVALID_INPUT",
        issue: { scope: "fx", path, rule },
      });
    expect(await revisions()).toEqual([1]);
  });

  it("select by effective day and reject backdated revisions without writing", async () => {
    for (const day of ["2026-07-01", "2026-08-15", "2026-08-15"])
      await fx.saveSettings(company, fxSettingsInput(filename, day));
    const revisionOn = async (date: string) => (await fx.effectiveSettings(company, date)).revision;
    expect(await revisionOn("2026-07-31")).toBe(1);
    expect(await revisionOn("2026-08-15")).toBe(3);
    expect(await revisionOn("2026-08-31")).toBe(3);
    await expect(
      fx.saveSettings(company, fxSettingsInput(filename, "2026-08-01")),
    ).rejects.toMatchObject(fxError("FX_SETTINGS_BACKDATED"));
    expect(await revisions()).toEqual([1, 2, 3]);
  });

  it("reject a revision on or before the latest day already posted under the settings", async () => {
    const used: MasterDataStore = {
      read: (work) => store.read(work),
      write: (work) =>
        store.write((repo) => work({ ...repo, latestFxSettingsUse: async () => "2026-08-20" })),
    };
    const injected = new FxService(used);
    await expect(
      injected.saveSettings(company, fxSettingsInput(filename, "2026-08-20")),
    ).rejects.toMatchObject(fxError("FX_SETTINGS_BACKDATED"));
    expect(
      await injected.saveSettings(company, fxSettingsInput(filename, "2026-08-21")),
    ).toMatchObject({
      revision: 1,
    });
  });
});
