import { expect, it } from "vitest";
import { AiFailure } from "@erp/core/application";
import { aiDemoExamples } from "@erp/core/contracts";
import { DemoAiAdapter, demoAnswer } from "../src/demo-ai.ts";
import { fa1ServiceCycle } from "@erp/core/textbook";

const context = {
  company: { code: "AI", currency: "CNY", scale: 2, closeMode: "annual" as const },
  period: { month: "2026-03", status: "open" as const, revision: 1 },
  snapshot: { watermark: 1, accountRevision: 1 },
  accounts: [],
  dimensions: [],
};
const live = () => new AbortController().signal;
const ask = (prompt: string, mode: "draft" | "explain" = "draft") =>
  new DemoAiAdapter().complete({ mode, prompt, context }, live());

it("scripts the rent example as a balanced candidate dated in the requested month, byte for byte", async () => {
  const first = await ask(aiDemoExamples.zh[0]);
  expect(await ask(aiDemoExamples.zh[0])).toBe(first);
  expect(JSON.parse(first)).toEqual({
    date: "2026-03-01",
    memo: "演示：现金支付本月房租",
    kind: "normal",
    rationale: expect.stringContaining("演示脚本"),
    lines: [
      { account: "5000", debit: "3000", credit: "0" },
      { account: "1000", debit: "0", credit: "3000" },
    ],
  });
  expect(JSON.parse(await ask(aiDemoExamples.en[1]))).toMatchObject({
    memo: "Demo: cash service revenue",
    lines: [
      { account: "1000", debit: "5000" },
      { account: "4000", credit: "5000" },
    ],
  });
});

it("FAMA-01 (D848): drafts FA-1 step 5 from its touchpoint prompt with the sample's lines", async () => {
  const { aiTouchpoint, steps } = fa1ServiceCycle;
  const step = steps.find(({ id }) => id === aiTouchpoint.step);
  const answer = JSON.parse(await ask(aiTouchpoint.prompt));
  expect(
    answer.lines.map(({ account, debit, credit }: Record<string, string>) => ({
      account,
      debit: debit === "0" ? "" : `${debit}.00`,
      credit: credit === "0" ? "" : `${credit}.00`,
    })),
  ).toEqual(step?.lines);
});

it("answers explain with fixed text and lists the supported examples for any other prompt", async () => {
  expect(await ask(aiDemoExamples.en[0], "explain")).toMatch(/^Demo explanation: paying rent/);
  expect(await ask(aiDemoExamples.zh[1], "explain")).toMatch(/^演示讲解：现金收入/);
  expect(JSON.parse(await ask("帮我做工资分录"))).toEqual({
    rationale: `演示模式只支持以下示例：${aiDemoExamples.zh.join("；")}`,
  });
  expect(await ask("Book payroll", "explain")).toBe(
    `Demo mode only supports these examples: ${aiDemoExamples.en.join("; ")}`,
  );
  expect(JSON.parse(demoAnswer({ mode: "draft", prompt: "rental car", context }))).toEqual({
    rationale: `Demo mode only supports these examples: ${aiDemoExamples.en.join("; ")}`,
  });
});

it("serves one call at a time and honours cancellation", async () => {
  let release = () => {};
  const adapter = new DemoAiAdapter({
    pause: () => new Promise<void>((resolve) => (release = resolve)),
  });
  const request = { mode: "draft" as const, prompt: aiDemoExamples.en[0], context };
  const first = adapter.complete(request, live());
  await expect(adapter.complete(request, live())).rejects.toEqual(new AiFailure("busy"));
  release();
  expect(await first).toContain('"account":"5000"');
  const controller = new AbortController();
  controller.abort();
  await expect(adapter.complete(request, controller.signal)).rejects.toEqual(
    new AiFailure("cancelled"),
  );
  const late = new AbortController();
  const pending = adapter.complete(request, late.signal);
  late.abort();
  release();
  await expect(pending).rejects.toMatchObject({ reason: "cancelled" });
  expect(await new DemoAiAdapter().complete(request, live())).toContain("3000");
});
