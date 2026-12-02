import { randomUUID } from "node:crypto";
import { parseAiProvider, parseRuntimeConfiguration, RuntimeConfigurationError } from "./index.ts";
import type { SqliteExecutor } from "./workers/executor.ts";
import type { MigrationReader } from "./workers/migration-reader.ts";

let executor: SqliteExecutor | undefined;
let migration: MigrationReader | undefined;
try {
  const environment = {
    ...(process.env.ERP_PROFILE !== undefined ? { ERP_PROFILE: process.env.ERP_PROFILE } : {}),
    ...(process.env.ERP_HOST !== undefined ? { ERP_HOST: process.env.ERP_HOST } : {}),
    ...(process.env.ERP_PORT !== undefined ? { ERP_PORT: process.env.ERP_PORT } : {}),
  };
  parseRuntimeConfiguration(environment);
  const aiProvider = parseAiProvider(process.env.AI_PROVIDER);
  await import("./workers/main-thread-guard.ts");
  const [{ createApi }, { defaultErrorLogger }, { SqliteExecutor }] = await Promise.all([
    import("./http/index.ts"),
    import("./http/errors.ts"),
    import("./workers/executor.ts"),
  ]);
  if (process.env.ERP_SQLITE_FILE !== undefined) {
    const { MigrationReader } = await import("./workers/migration-reader.ts");
    migration = new MigrationReader(process.env.ERP_SQLITE_FILE);
    const { run } = await migration.latest();
    const readers = process.env.ERP_SQLITE_READERS;
    if (readers !== undefined && !/^(?:[2-9]|[12][0-9]|3[0-2])$/u.test(readers))
      throw new RuntimeConfigurationError();
    if (!run || run.status === "reconciled") {
      executor = await SqliteExecutor.create({
        filename: process.env.ERP_SQLITE_FILE,
        ...(readers !== undefined ? { readers: Number(readers) } : {}),
      });
      await executor.execute("masterData", "initialize", [new Date().getFullYear()]);
    }
  }
  const services = executor?.services();
  const { composeAiAssistant, executorAiReads } = await import("./ai-composition.ts");
  const ai = await composeAiAssistant(
    { provider: aiProvider, model: process.env.AI_MODEL, timeout: process.env.AI_TIMEOUT_MS },
    services && executorAiReads(services),
  );
  const api = await createApi({
    environment,
    ...(migration ? { migration } : {}),
    ...(services ? services : {}),
    ...ai,
  });
  await api.listen();
  const close = () => {
    api
      .close()
      .finally(async () => {
        await executor?.close();
        await migration?.close();
      })
      .catch(() => {
        defaultErrorLogger({ requestId: randomUUID(), errorType: "InternalError" });
        process.exitCode = 1;
      });
  };
  process.once("SIGINT", close);
  process.once("SIGTERM", close);
} catch (error) {
  await migration?.close();
  await executor?.close().catch(() => {
    console.error(JSON.stringify({ requestId: randomUUID(), errorType: "InternalError" }));
  });
  const kind =
    error !== null && typeof error === "object" && "code" in error && error.code === "EADDRINUSE"
      ? "AddressInUse"
      : error instanceof Error && error.name === "RuntimeConfigurationError"
        ? "RuntimeConfigurationError"
        : "StartupError";
  const diagnostic = error instanceof RuntimeConfigurationError ? error.diagnostic : undefined;
  console.error(JSON.stringify({ requestId: randomUUID(), errorType: kind, ...diagnostic }));
  process.exitCode = 1;
}
