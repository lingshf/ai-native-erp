// WORKER-READY-01: the writer's schema check before `ready` (D930). It loads only the storage
// module graph, not the application barrel, so the writer reports `ready` before it compiles
// the services; `worker-module-graph.test.ts` keeps this module graph free of the barrel.
import { createSqliteStorage } from "../storage/index.ts";

export async function verifySchema(filename: string): Promise<void> {
  const storage = createSqliteStorage({ filename });
  try {
    await storage.verifySchema();
  } finally {
    await storage.close();
  }
}
