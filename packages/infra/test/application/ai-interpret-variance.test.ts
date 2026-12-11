import { interpretInstruction } from "@erp/core/application";
import { ma2Rounding, ma2StandardCost as sample } from "@erp/core/textbook";
import { afterEach, expect, it } from "vitest";
import { DemoAiAdapter } from "../../src/demo-ai.ts";
import { aiHttpFixture } from "../support/ai-http.ts";
import { copilotPort, recordingPort, type AiCall } from "../support/ai-intent.ts";
import { askInterpret } from "../support/ai-interpret.ts";
import { expectNoWritesTo, trackSqliteConnections } from "../support/company-db-snapshot.ts";

// FAMA-07 (AI epic §2.1 FAMA-07 row, D863): only the card, the actuals and the four recomputed
// variances leave; no account, company name or other ledger data.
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
async function start(mode: keyof typeof modes) {
  tracking = trackSqliteConnections();
  const adapter = modes[mode]();
  fixture = await aiHttpFixture(adapter.port, adapter.provider);
  return { target: fixture, adapter };
}
const body = (overrides: object = {}) => ({
  company: "AI",
  month: "2026-01",
  scope: { kind: "variance", inputs: sample.inputs },
  teaching: true,
  language: "zh",
  ...overrides,
});

/** Hand-written from the §2.1 FAMA-07 row and MA-2's constants (FAMA §4). Nothing else is sent. */
const expected = (prompt: string, teaching = true, language = "zh"): AiCall => ({
  mode: "interpret",
  prompt,
  instruction: interpretInstruction(teaching, "variance"),
  context: {
    scope: "variance",
    teaching,
    language,
    units: "1000",
    card: { standardQuantity: "2", standardPrice: "15", standardHours: "0.5", standardRate: "40" },
    actual: { actualQuantity: "2100", actualPrice: "14.5", actualHours: "520", actualRate: "41" },
    variances: [
      { kind: "materialsPrice", amount: "-1050.00", verdict: "favourable", roundingNote: false },
      {
        kind: "materialsQuantity",
        amount: "1500.00",
        verdict: "unfavourable",
        roundingNote: false,
      },
      { kind: "labourRate", amount: "520.00", verdict: "unfavourable", roundingNote: false },
      { kind: "labourEfficiency", amount: "800.00", verdict: "unfavourable", roundingNote: false },
    ],
  },
});

const zhPhrases = [
  "材料价格差异 −1,050.00（有利）",
  "材料数量差异 1,500.00（不利）",
  "人工工资率差异 520.00（不利）",
  "人工效率差异 800.00（不利）",
];
const enPhrases = [
  "materials price variance −1,050.00 (favourable)",
  "materials quantity variance 1,500.00 (unfavourable)",
  "labour rate variance 520.00 (unfavourable)",
  "labour efficiency variance 800.00 (unfavourable)",
];

for (const mode of ["demo", "copilot"] as const)
  it(`${mode}: sends exactly the card, the actuals and the four variances, without writing`, async () => {
    const { target, adapter } = await start(mode);
    await expectNoWritesTo(target.filename, async () => {
      const result = await askInterpret(target, body({ question: " 哪项差异最该追查？ " }));
      expect(result).toMatchObject({ status: "answer" });
    });
    expect(adapter.calls).toEqual([expected("哪项差异最该追查？")]);
    expect(adapter.sent()).toEqual(expected("哪项差异最该追查？"));
    expect(JSON.stringify(adapter.calls)).not.toMatch(/Synthetic|"account"|"company"/u);
  }, 60_000);

it("demo: fills the four variances into the zh and en template; principles only when teaching", async () => {
  const { target } = await start("demo");
  const answer = async (language: string, teaching: boolean) => {
    const result = await askInterpret(target, body({ language, teaching }));
    if (result.status !== "answer") throw new Error(`expected an answer, got ${result.status}`);
    return result.text;
  };
  const zh = await answer("zh", true);
  for (const phrase of zhPhrases) expect(zh).toContain(phrase);
  expect(zh).toContain("演示模式的固定文字");
  expect(zh).toContain("管理会计原理");
  expect(await answer("zh", false)).not.toContain("管理会计原理");
  const en = await answer("en", true);
  for (const phrase of enPhrases) expect(en).toContain(phrase);
  expect(en).toContain("fixed demo text");
  expect(en).toContain("Management accounting principles");
  expect(await answer("en", false)).not.toContain("principles");
});

it("demo: judges on the unrounded variance and notes a shown amount rounding hides (D1157)", async () => {
  const { target } = await start("demo");
  const answer = async (language: string) => {
    const scope = { kind: "variance", inputs: ma2Rounding.inputs };
    const result = await askInterpret(target, body({ language, scope }));
    if (result.status !== "answer") throw new Error(`expected an answer, got ${result.status}`);
    return result.text;
  };
  const zh = await answer("zh");
  expect(zh).toContain("材料价格差异 −0.01（持平，按未舍入差异判定）");
  expect(zh).toContain("材料数量差异 0.01（不利）");
  expect(zh).toContain("实际高于标准是不利差异，低于标准是有利差异，按未舍入的差异判定。");
  expect(zh).not.toContain("正数是不利差异");
  const en = await answer("en");
  expect(en).toContain("materials price variance −0.01 (even, judged before rounding)");
  expect(en).toContain(
    "Actual above standard is unfavourable and below standard favourable, judged on the unrounded variance.",
  );
});

it("tells the model to trace causes only for uneven variances and to mention rounding (D1157)", () => {
  const instruction = interpretInstruction(true, "variance");
  expect(instruction).toContain("only when it is not even, give its likely causes");
  expect(instruction).toContain("When `verdict` is even, say there is no variance to trace.");
  expect(instruction).toContain("`verdict` is judged on the unrounded variance");
  expect(instruction).toContain(
    "when `roundingNote` is true, say the shown amount is affected by rounding",
  );
  expect(instruction).not.toContain("a positive variance is unfavourable");
});

it("rejects extra, missing, non-numeric and out-of-range inputs without calling AI", async () => {
  const { target, adapter } = await start("demo");
  const { actualRate: _, ...eight } = sample.inputs;
  for (const inputs of [
    { ...sample.inputs, account: "5401" },
    eight,
    { ...sample.inputs, actualPrice: "14.5O" },
    { ...sample.inputs, standardPrice: "-1" },
    { ...sample.inputs, units: "0" },
  ])
    expect(
      (await target.send("interpret", body({ scope: { kind: "variance", inputs } }))).status,
    ).toBe(400);
  expect(adapter.calls).toEqual([]);
});
