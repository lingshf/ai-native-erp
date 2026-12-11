import { interpretInstruction } from "@erp/core/application";
import { fa8Contrasts, fa8InventoryCosting as fa8, fa8OverIssue } from "@erp/core/textbook";
import { afterEach, expect, it } from "vitest";
import { DemoAiAdapter } from "../../src/demo-ai.ts";
import { aiHttpFixture } from "../support/ai-http.ts";
import { copilotPort, recordingPort, type AiCall } from "../support/ai-intent.ts";
import { askInterpret } from "../support/ai-interpret.ts";
import { expectNoWritesTo, trackSqliteConnections } from "../support/company-db-snapshot.ts";

// S43 `inventoryCosting` (FAMA-20, D958): only the opening, the movements and the revenue are
// sent; the server recomputes the three methods, refuses 0 rows as invalid and 21..40 as too large
// without AI, and 41 rows, a field's N+1 or any extra key is a 400.
let fixture: Awaited<ReturnType<typeof aiHttpFixture>> | undefined;
let tracking: { stop(): void } | undefined;
afterEach(async () => {
  await fixture?.close();
  tracking?.stop();
  fixture = tracking = undefined;
});

const modes = {
  demo() {
    const recorded = recordingPort(new DemoAiAdapter());
    return { ...recorded, provider: "demo" as const, sent: () => recorded.calls.at(-1) };
  },
  copilot() {
    const copilot = copilotPort("Synthetic interpretation.");
    const recorded = recordingPort(copilot.port);
    return { ...recorded, provider: "copilot" as const, sent: copilot.payload };
  },
};
async function start(mode: keyof typeof modes = "demo") {
  tracking = trackSqliteConnections();
  const adapter = modes[mode]();
  fixture = await aiHttpFixture(adapter.port, adapter.provider);
  return { target: fixture, adapter };
}
const body = (inputs: object = fa8.inputs, overrides: object = {}, scope: object = {}) => ({
  company: "AI",
  month: "2026-03",
  scope: { kind: "inventoryCosting", inputs, ...scope },
  teaching: true,
  language: "zh",
  ...overrides,
});
const [firstPurchase, , , lastIssue] = fa8.inputs.movements;
const withRows = (count: number) =>
  body({ ...fa8.inputs, movements: Array.from({ length: count }, () => firstPurchase) });
const tooLarge = { status: "invalid", issues: [{ path: [], code: "scope_too_large" }] };

/** The claims the sample allows (D1145): FIFO lowest, weighted average highest. */
const sampleClaims =
  "Claims allowed for this result: The lowest cost of goods sold is fifo; the highest is weightedAverage.";

/** §2.1 `inventoryCosting` row: the inputs and FA-8's hand-calculated result, nothing else. */
const expected = (prompt: string): AiCall => ({
  mode: "interpret",
  prompt,
  instruction: `${interpretInstruction(true, "inventoryCosting")} ${sampleClaims}`,
  context: {
    scope: "inventoryCosting",
    teaching: true,
    language: "zh",
    inputs: fa8.inputs,
    result: fa8.expected,
  },
});

for (const mode of ["demo", "copilot"] as const)
  it(`${mode}: inventoryCosting sends the inputs and the server's result, without writing`, async () => {
    const { target, adapter } = await start(mode);
    await expectNoWritesTo(target.filename, async () => {
      const result = await askInterpret(
        target,
        body(undefined, { question: "哪种方法利润最高？" }),
      );
      expect(result).toMatchObject({ status: "answer" });
      if (mode === "demo" && result.status === "answer") {
        expect(result.text).toMatch(/^演示解读/u);
        for (const quoted of ["39350.00", "39795.92", "39500.69", "52000.00", "会计原理"])
          expect(result.text).toContain(quoted);
      }
    });
    expect(adapter.calls).toEqual([expected("哪种方法利润最高？")]);
    expect(adapter.sent()).toEqual(expected("哪种方法利润最高？"));
    const sent = adapter.calls[0]?.context;
    expect(JSON.stringify(sent && "result" in sent ? sent.result : null)).toBe(
      JSON.stringify(fa8.expected),
    );
  }, 60_000);

it("inventoryCosting answers falling prices in English and refuses an over-issue as invalid", async () => {
  const { target, adapter } = await start();
  const english = await askInterpret(
    target,
    body(fa8Contrasts.fallingPrices.inputs, { teaching: false, language: "en" }),
  );
  const text = english.status === "answer" ? english.text : "";
  expect(text).toMatch(/^Demo interpretation/u);
  expect(text).toContain("37600.00");
  expect(text).toContain("the order reverses");
  expect(text).not.toContain("principles");
  const over = await target.send("interpret", body(fa8OverIssue));
  expect(over.status).toBe(200);
  expect(await over.json()).toMatchObject({
    status: "invalid",
    issues: [{ code: "insufficient_stock" }],
  });
  expect(adapter.calls).toHaveLength(1);
});

it("inventoryCosting refuses 0 rows as invalid and 21 or 40 as too large, without AI", async () => {
  const { target, adapter } = await start();
  const none = await target.send("interpret", withRows(0));
  expect(none.status).toBe(200);
  expect(await none.json()).toEqual({
    status: "invalid",
    issues: [{ path: ["movements"], code: "movements_out_of_range" }],
  });
  for (const count of [21, 40]) {
    const response = await target.send("interpret", withRows(count));
    expect(response.status).toBe(200);
    expect(await response.json()).toEqual(tooLarge);
  }
  expect(adapter.calls).toEqual([]);
  expect(await askInterpret(target, withRows(20))).toMatchObject({ status: "answer" });
});

it("inventoryCosting rejects 41 rows, a sent result and extra or missing fields with a 400", async () => {
  const { target, adapter } = await start();
  const { salesRevenue: _left, ...missing } = fa8.inputs;
  const bodies = [
    withRows(41),
    body(fa8.inputs, {}, { result: fa8.expected }),
    body({ ...fa8.inputs, result: fa8.expected }),
    body({ ...fa8.inputs, note: "x" }),
    body({ ...fa8.inputs, movements: [{ ...firstPurchase, note: "x" }] }),
    body(missing),
  ];
  for (const sent of bodies) expect((await target.send("interpret", sent)).status).toBe(400);
  expect(adapter.calls).toEqual([]);
});

/** FA-8 with one movement's field replaced; row 1 is a purchase, row 4 the last issue. */
const inRow = (row: 1 | 4, field: string, value: string) => {
  const movements = [...fa8.inputs.movements];
  movements[row - 1] = { ...(row === 1 ? firstPurchase : lastIssue), [field]: value } as never;
  return body({ ...fa8.inputs, movements });
};
const opening = (field: string, value: string) => body({ ...fa8.inputs, [field]: value });

it.each([
  // 21 UTF-16 units in 20 code points: the bound counts units.
  ["label", inRow(1, "label", `${"天".repeat(18)}😀`), inRow(1, "label", `${"天".repeat(19)}😀`)],
  ["blank label", inRow(1, "label", "天".repeat(20)), inRow(1, "label", " ")],
  ["kind", inRow(1, "kind", "purchase"), inRow(1, "kind", "return")],
  ["quantity", inRow(1, "quantity", "1000000000"), inRow(1, "quantity", "1000000001")],
  ["quantity ≥ 1", inRow(4, "quantity", "1"), inRow(4, "quantity", "0")],
  ["whole quantity", inRow(4, "quantity", "2"), inRow(4, "quantity", "0.5")],
  ["unit cost", inRow(1, "unitCost", "1000000000000.00"), inRow(1, "unitCost", "1000000000000.01")],
  ["unit cost places", inRow(1, "unitCost", "52.25"), inRow(1, "unitCost", "52.255")],
  ["unit cost ≥ 0", inRow(1, "unitCost", "0"), inRow(1, "unitCost", "-0.01")],
  ["issue unit cost", inRow(4, "unitCost", ""), inRow(4, "unitCost", "55.00")],
  ["purchase unit cost", inRow(1, "unitCost", "52"), inRow(1, "unitCost", "")],
  [
    "opening quantity",
    opening("openingQuantity", "1000000000"),
    opening("openingQuantity", "1000000001"),
  ],
  [
    "opening unit cost",
    opening("openingUnitCost", "1000000000000.00"),
    opening("openingUnitCost", "1000000000000.01"),
  ],
  [
    "revenue",
    opening("salesRevenue", "1000000000000.00"),
    opening("salesRevenue", "1000000000000.01"),
  ],
  ["revenue ≥ 0", opening("salesRevenue", "0"), opening("salesRevenue", "-0.01")],
])("inventoryCosting %s: N answers, N+1 is a 400 (D900)", async (_name, at, past) => {
  const { target, adapter } = await start();
  expect(await askInterpret(target, at)).toMatchObject({ status: "answer" });
  expect((await target.send("interpret", past)).status).toBe(400);
  expect(adapter.calls).toHaveLength(1);
});
