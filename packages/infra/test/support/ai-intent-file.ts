// AI-02 (D851): a migrated database file whose DEFAULT company has the template accounts and the
// fictional trade masters of trade-ledger.ts with January 2026 open; shared by the AC10 bench and
// the command bar GUI test. A second, empty company B lets the GUI test switch scope.
import { FxService, MasterDataService, TradeMasterService } from "@erp/core/application";
import { createSqliteStorage } from "../../src/storage/index.ts";
import { createMasterDataStore } from "../../src/storage/master-data.ts";
import { seedTradeMasters } from "./trade-ledger.ts";

export async function seedIntentFile(filename: string) {
  const storage = createSqliteStorage({ filename });
  try {
    await storage.migrate();
  } finally {
    await storage.close();
  }
  const store = createMasterDataStore({ filename });
  try {
    const master = new MasterDataService(store);
    await master.initialize(2026);
    await seedTradeMasters(master, new TradeMasterService(store), "DEFAULT", 1);
    await master.createCompany({
      code: "B",
      name: "Second",
      currency: "CNY",
      scale: 2,
      year: 2026,
      closeMode: "annual",
    });
  } finally {
    await store.close();
  }
}

/** AI-03 (D853): enables USD in DEFAULT with a January 2026 spot rate for the foreign invoice fill. */
export async function seedIntentUsd(filename: string) {
  const store = createMasterDataStore({ filename });
  try {
    const fx = new FxService(store);
    await fx.registerCurrency("DEFAULT", { code: "USD", scale: 2 });
    await fx.addRate("DEFAULT", {
      type: "spot",
      currency: "USD",
      validFrom: "2026-01-01",
      rate: "7.1",
      factor: 1,
    });
  } finally {
    await store.close();
  }
}
