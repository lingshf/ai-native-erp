// WALK-SPLIT-01: the setup shared by the FA and MA walkthrough slow tests
// (textbook-walkthrough-fa-gui, textbook-walkthrough-ma-gui and textbook-walkthrough-ma-gui-2).
// Each file gets its own Vite build, Chrome, database and demo-AI server, with every textbook
// sample generated once.
import { join } from "node:path";
import { afterAll, beforeAll, onTestFinished, vi } from "vitest";
import { MasterDataService } from "@erp/core/application";
import type { Language } from "../../../web/src/ui/index.ts";
import { createMasterDataStore } from "../../src/storage/master-data.ts";
import type { Phase, Theme } from "./business-events-gui.ts";
import { migrateFile } from "./textbook-http.ts";
import { generateSamples, guardWrites, type Hosts } from "./textbook-walkthrough.ts";
import { diagnostics, guiPhase } from "./trade-gui/diagnostics.ts";
import { type Server, closeAll, guiHarness, serveFile } from "./trade-gui/harness.ts";

export const MONTH = "2026-01";

/**
 * Registers the file's hooks. `suite` names its phases, diagnostics and the sample-generating
 * case, so the two files never share an artifact. `address` and `hosts` are set in beforeAll.
 */
export function walkthroughSuite(suite: string) {
  const phase: Phase = (name, started) => guiPhase(suite, name, started);
  const log = diagnostics(suite);
  const harness = guiHarness(phase, log);
  const servers: Server[] = [];
  let filename = "";

  const options = (name: string, language: Language, theme: Theme) =>
    ({ launching: harness.launching, phase, log, name, language, theme }) as const;
  const walkthrough = {
    address: "",
    hosts: undefined as unknown as Hosts,
    /** The served database, for callers that guard writes themselves. */
    get filename() {
      return filename;
    },
    options,
    /** A write guard closed when the test ends. */
    guard() {
      const writes = guardWrites(filename);
      onTestFinished(writes.close);
      return writes;
    },
  };

  beforeAll(async () => {
    const started = performance.now();
    filename = join(harness.directory, "walkthrough.sqlite");
    await migrateFile(filename);
    const store = createMasterDataStore({ filename });
    try {
      await new MasterDataService(store).initialize(2026);
    } finally {
      await store.close();
    }
    vi.stubEnv("AI_PROVIDER", "demo");
    walkthrough.address = await (await serveFile(harness.webRoot, servers, filename)).listen();
    const generating = options(`${suite}-generate`, "zh", "red");
    walkthrough.hosts = await generateSamples(generating, walkthrough.address, filename);
    phase("database", started);
  }, 60_000);
  afterAll(async () => {
    vi.unstubAllEnvs();
    await closeAll(undefined, servers);
  });
  return walkthrough;
}
