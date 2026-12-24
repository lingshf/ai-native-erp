import { DemoAiAdapter } from "../../src/demo-ai.ts";
import { aiHttpFixture } from "./ai-http.ts";
import { copilotPort, recordingPort } from "./ai-intent.ts";
import { trackSqliteConnections } from "./company-db-snapshot.ts";

// The HTTP fixture a calculator's interpret tests share (FA-44, FA-45): a demo or a recording
// Copilot adapter behind the HTTP server, with every SQLite connection tracked until stopped.
let fixture: Awaited<ReturnType<typeof aiHttpFixture>> | undefined;
let tracking: { stop(): void } | undefined;
export async function stopInterpretFixture() {
  await fixture?.close();
  tracking?.stop();
  fixture = tracking = undefined;
}

const modes = {
  demo() {
    return { ...recordingPort(new DemoAiAdapter()), provider: "demo" as const };
  },
  copilot() {
    const copilot = copilotPort("Synthetic interpretation.");
    const recorded = recordingPort(copilot.port);
    return { ...recorded, provider: "copilot" as const, sent: copilot.payload };
  },
};
export type InterpretFixtureMode = keyof typeof modes;
export async function startInterpretFixture(mode: InterpretFixtureMode = "demo") {
  tracking = trackSqliteConnections();
  const adapter = modes[mode]();
  fixture = await aiHttpFixture(adapter.port, adapter.provider);
  return { target: fixture, adapter };
}
