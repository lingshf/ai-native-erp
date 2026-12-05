import { interpretInstruction } from "@erp/core/application";
import { ma7ActivityCosting as ma7 } from "@erp/core/textbook";
import { afterEach, expect, it } from "vitest";
import { DemoAiAdapter } from "../../src/demo-ai.ts";
import { aiHttpFixture } from "../support/ai-http.ts";
import { copilotPort, recordingPort, type AiCall } from "../support/ai-intent.ts";
import { askInterpret } from "../support/ai-interpret.ts";
import { expectNoWritesTo, trackSqliteConnections } from "../support/company-db-snapshot.ts";

// S40 `activityCosting` (FAMA-15, D923): only both tables' inputs are sent; the server recomputes
// the result, refuses 11–20 rows as too large and whole-table problems as invalid without AI.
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
type Inputs = typeof ma7.inputs;
const body = (inputs: object = ma7.inputs, overrides: object = {}, scope: object = {}) => ({
  company: "AI",
  month: "2026-02",
  scope: { kind: "activityCosting", inputs, ...scope },
  teaching: true,
  language: "zh",
  ...overrides,
});
const product = (at: number) => ({ ...ma7.inputs.products[0]!, name: `P${at}` });
/** `products` products and `activities` activities, each activity used once by every product. */
const sized = (products: number, activities: number): Inputs => ({
  products: Array.from({ length: products }, (_item, at) => product(at)),
  activities: Array.from({ length: activities }, (_item, at) => ({
    name: `X${at}`,
    cost: "100",
    driver: "D",
    usage: Array.from({ length: products }, () => "1"),
  })),
});
const withProduct = (fields: object) => ({
  ...ma7.inputs,
  products: [{ ...ma7.inputs.products[0]!, ...fields }, ma7.inputs.products[1]!],
});
const withActivity = (fields: object) => ({
  ...ma7.inputs,
  activities: [{ ...ma7.inputs.activities[0]!, ...fields }, ...ma7.inputs.activities.slice(1)],
});
const tooLarge = { status: "invalid", issues: [{ path: [], code: "scope_too_large" }] };
/** Ten distinct names of 40 astral characters: 80 UTF-16 units, the longest a name can be. */
const longName = (at: number) => "𝔸".repeat(39) + String.fromCodePoint(0x1d7ce + at);
const longest = (): Inputs => ({
  products: Array.from({ length: 10 }, (_item, at) => ({
    name: longName(at),
    units: "0.000001",
    unitDirectCost: "1000000000000",
    laborHours: at === 0 ? "1000000000" : "0.000001",
  })),
  activities: Array.from({ length: 10 }, (_item, at) => ({
    name: longName(at),
    cost: "1000000000000",
    driver: longName(at),
    usage: Array.from({ length: 10 }, (_use, of) => (of === at ? "1000000000" : "0.000001")),
  })),
});

/** §2.1 `activityCosting` row: both tables' inputs and MA-7's hand-calculated result, nothing else. */
const expected = (prompt: string): AiCall => ({
  mode: "interpret",
  prompt,
  instruction: interpretInstruction(true, "activityCosting"),
  context: {
    scope: "activityCosting",
    teaching: true,
    language: "zh",
    inputs: ma7.inputs,
    result: ma7.expected,
  },
});

for (const mode of ["demo", "copilot"] as const)
  it(`${mode}: activityCosting sends the inputs and the server's result, without writing`, async () => {
    const { target, adapter } = await start(mode);
    await expectNoWritesTo(target.filename, async () => {
      const result = await askInterpret(target, body(undefined, { question: "哪个产品被低估？" }));
      expect(result).toMatchObject({ status: "answer" });
      if (mode === "demo" && result.status === "answer") {
        expect(result.text).toMatch(/^演示解读/u);
        for (const figure of ["128.00", "360.00", "传统法低估 B"])
          expect(result.text).toContain(figure);
        expect(result.text).toContain("管理会计原理");
      }
    });
    expect(adapter.calls).toEqual([expected("哪个产品被低估？")]);
    expect(adapter.sent()).toEqual(expected("哪个产品被低估？"));
  }, 60_000);

it("activityCosting answers in English without the teaching section", async () => {
  const { target } = await start();
  const result = await askInterpret(target, body(undefined, { teaching: false, language: "en" }));
  expect(result.status === "answer" && result.text).toMatch(/^Demo interpretation/u);
  for (const figure of ["128.00", "360.00", "undercosts B"])
    expect(result.status === "answer" && result.text).toContain(figure);
  expect(result.status === "answer" && result.text).not.toContain("principles");
});

it("activityCosting answers 10 rows, refuses 11 and 20 as too large and 21 with a 400 (D912)", async () => {
  const { target, adapter } = await start();
  for (const [products, activities] of [
    [10, 1],
    [1, 10],
  ] as const)
    expect(await askInterpret(target, body(sized(products, activities)))).toMatchObject({
      status: "answer",
    });
  for (const [products, activities] of [
    [11, 1],
    [1, 11],
    [20, 1],
    [1, 20],
  ] as const)
    expect(await askInterpret(target, body(sized(products, activities)))).toEqual(tooLarge);
  for (const [products, activities] of [
    [21, 1],
    [1, 21],
  ] as const)
    expect((await target.send("interpret", body(sized(products, activities)))).status).toBe(400);
  expect(adapter.calls).toHaveLength(2);
});

it("activityCosting's demo answer stays within 1,200 characters for 10 rows of longest names (D933 ⑦)", async () => {
  const { target } = await start();
  for (const language of ["zh", "en"])
    for (const teaching of [true, false]) {
      const result = await askInterpret(target, body(longest(), { language, teaching }));
      expect(result.status).toBe("answer");
      if (result.status === "answer") expect(result.text.length).toBeLessThanOrEqual(1200);
    }
});

it("activityCosting's demo names the exact extremes when all differences show 0.00 (D933 ⑧)", async () => {
  const { target } = await start();
  const activities = [{ ...sized(3, 1).activities[0]!, cost: "1" }];
  const products = ["1", "0", "2"].map((laborHours, at) => ({ ...product(at), laborHours }));
  const result = await askInterpret(target, body({ products, activities }));
  expect(result.status === "answer" && result.text).toMatch(/传统法低估 P1.*传统法高估 P2/u);
});

it("activityCosting refuses an empty table as invalid on the server, without AI (D933 ⑦)", async () => {
  const { target, adapter } = await start();
  for (const [table, code] of [
    ["products", "products_out_of_range"],
    ["activities", "activities_out_of_range"],
  ] as const)
    expect(await askInterpret(target, body({ ...ma7.inputs, [table]: [] }))).toEqual({
      status: "invalid",
      issues: [{ path: [table], code }],
    });
  expect(adapter.calls).toEqual([]);
});

it("activityCosting refuses whole-table problems as invalid on the server, without AI (D933 ③)", async () => {
  const { target, adapter } = await start();
  const twin = { ...ma7.inputs, products: [ma7.inputs.products[0]!, ma7.inputs.products[0]!] };
  expect(await askInterpret(target, body(twin))).toEqual({
    status: "invalid",
    issues: [{ path: ["products", "2"], code: "duplicate_name" }],
  });
  expect(await askInterpret(target, body(withActivity({ usage: ["0", "0"] })))).toEqual({
    status: "invalid",
    issues: [{ path: ["activities", "1"], code: "zero_driver_total" }],
  });
  expect(await askInterpret(target, body(withActivity({ usage: ["1"] })))).toEqual({
    status: "invalid",
    issues: [{ path: ["activities", "1"], code: "usage_mismatch" }],
  });
  const allTwins = sized(3, 3);
  const named = {
    products: allTwins.products.map((item) => ({ ...item, name: "P" })),
    activities: allTwins.activities.map((item) => ({ ...item, name: "X" })),
  };
  expect(await askInterpret(target, body(named))).toEqual({
    status: "invalid",
    issues: [
      { path: ["products", "2"], code: "duplicate_name" },
      { path: ["activities", "2"], code: "duplicate_name" },
    ],
  });
  expect(adapter.calls).toEqual([]);
});

it("activityCosting rejects a sent result and extra fields with a 400, without AI", async () => {
  const { target, adapter } = await start();
  const bodies = [
    body(ma7.inputs, {}, { result: ma7.expected }),
    body({ ...ma7.inputs, result: ma7.expected }),
    body(withProduct({ extra: "1" })),
    body(withActivity({ rate: "1000.00" })),
    body({ products: ma7.inputs.products }),
  ];
  for (const sent of bodies) expect((await target.send("interpret", sent)).status).toBe(400);
  expect(adapter.calls).toEqual([]);
});

it.each([
  ["units", { units: "1000000000" }, { units: "1000000000.000001" }],
  ["units > 0", { units: "0.000001" }, { units: "0" }],
  ["six places", { laborHours: "1.000001" }, { laborHours: "1.0000001" }],
  ["direct cost", { unitDirectCost: "1000000000000" }, { unitDirectCost: "1000000000000.01" }],
  ["hours ≥ 0", { laborHours: "0" }, { laborHours: "-1" }],
  ["name", { name: "名".repeat(40) }, { name: "名".repeat(41) }],
  [
    "name as typed",
    { name: ` ${"名".repeat(39)} `.padEnd(80) },
    { name: ` ${"名".repeat(39)}`.padEnd(81) },
  ],
])("activityCosting product %s: N answers, N+1 is a 400 (D900)", async (_name, at, past) => {
  const { target, adapter } = await start();
  expect(await askInterpret(target, body(withProduct(at)))).toMatchObject({ status: "answer" });
  expect((await target.send("interpret", body(withProduct(past)))).status).toBe(400);
  expect(adapter.calls).toHaveLength(1);
});

it.each([
  ["cost", { cost: "1000000000000" }, { cost: "1000000000000.01" }],
  ["cost places", { cost: "0.01" }, { cost: "0.001" }],
  ["usage", { usage: ["1000000000", "1"] }, { usage: ["1000000000.000001", "1"] }],
  ["driver", { driver: "动".repeat(40) }, { driver: "动".repeat(41) }],
])("activityCosting activity %s: N answers, N+1 is a 400 (D900)", async (_name, at, past) => {
  const { target, adapter } = await start();
  expect(await askInterpret(target, body(withActivity(at)))).toMatchObject({ status: "answer" });
  expect((await target.send("interpret", body(withActivity(past)))).status).toBe(400);
  expect(adapter.calls).toHaveLength(1);
});
