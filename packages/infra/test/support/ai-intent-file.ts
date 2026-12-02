// AI-02 (D851): a migrated database file whose DEFAULT company has the template accounts and the
// fictional trade masters of trade-ledger.ts with January 2026 open; shared by the AC10 bench and
// the command bar GUI test.
import { MasterDataService, TradeMasterService } from "@erp/core/application";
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
  } finally {
    await store.close();
  }
}
