import { afterEach, expect, it } from "vitest";
import { aiDemoExamples, errorSchema } from "@erp/core/contracts";
import { aiIntentDemoExamples } from "@erp/core/contracts/ai-intent";
import { DemoAiAdapter } from "../../src/demo-ai.ts";
import { aiHttpFixture } from "../support/ai-http.ts";

// AI-02 AC9 (D850): draft, explain and intent share the adapter's single call slot.
let fixture: Awaited<ReturnType<typeof aiHttpFixture>> | undefined;
afterEach(async () => {
  await fixture?.close();
  fixture = undefined;
});

/** A demo adapter that holds the next call open until `release()`. */
function holdable() {
  let hold = false;
  let release = () => {};
  let started = () => {};
  const adapter = new DemoAiAdapter({
    pause: () =>
      hold
        ? new Promise<void>((resolve) => {
            release = resolve;
            started();
          })
        : Promise.resolve(),
  });
  return {
    adapter,
    /** Holds the next call; resolves once it is in the slot. */
    holdNext() {
      hold = true;
      return new Promise<void>((resolve) => (started = resolve));
    },
    release() {
      hold = false;
      release();
    },
  };
}
const body = (prompt: string) => ({ company: "AI", month: "2026-01", prompt });
const draft = body(aiDemoExamples.en[0]);
const intent = body(aiIntentDemoExamples.en[0]);

async function expectBusy(response: Response) {
  expect(response.status).toBe(409);
  expect(errorSchema.parse(await response.json()).messageKey).toBe("api.error.ai.busy");
}

it("returns 409 for intent while a draft runs and for explain while an intent runs", async () => {
  const slot = holdable();
  const demo = await aiHttpFixture(slot.adapter, "demo");
  fixture = demo;

  let running = slot.holdNext();
  const heldDraft = demo.send("draft", draft);
  await running;
  await expectBusy(await demo.send("intent", intent));
  slot.release();
  expect((await heldDraft).status).toBe(200);

  running = slot.holdNext();
  const heldIntent = demo.send("intent", intent);
  await running;
  await expectBusy(await demo.send("explain", draft));
  slot.release();
  expect((await heldIntent).status).toBe(200);

  for (const [mode, input] of [
    ["draft", draft],
    ["explain", draft],
    ["intent", intent],
  ] as const)
    expect((await demo.send(mode, input)).status, `${mode} after release`).toBe(200);
});
