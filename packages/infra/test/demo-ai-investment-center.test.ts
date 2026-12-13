import type { AiInterpretContext } from "@erp/core/application";
import { calculateInvestmentCenter } from "@erp/core/application";
import { ma13Contrasts, ma13InvestmentCenter as ma13 } from "@erp/core/textbook";
import { describe, expect, it } from "vitest";
import { demoInterpretAnswer } from "../src/demo-ai-interpret.ts";
import { demoInvestmentCenter } from "../src/demo-ai-investment-center.ts";
import {
  investmentCenterBreaksEven,
  investmentCenterRoundsToZero,
} from "../../core/test/support/audit-08-inputs.ts";

// FAMA-26 (D1007) AC 5: the demo answer quotes the context's own figures in both languages.
const answer = (inputs: typeof ma13.inputs) =>
  demoInvestmentCenter({ inputs, result: calculateInvestmentCenter(inputs) });
const context = (teaching: boolean, language: "zh" | "en" = "zh"): AiInterpretContext => ({
  scope: "investmentCenter",
  teaching,
  language,
  inputs: ma13.inputs,
  result: calculateInvestmentCenter(ma13.inputs),
});

describe("demoInvestmentCenter", () => {
  it("quotes 20.00, 50000.00, 9000.00 and 19.54 in order and names the goal conflict", () => {
    const { zh, en } = answer(ma13.inputs);
    for (const { text } of [zh, en]) {
      const at = ["20.00", "50000.00", "9000.00", "19.54"].map((figure) => text.indexOf(figure));
      expect(at.every((index) => index >= 0)).toBe(true);
      expect(at).toEqual([...at].sort((a, b) => a - b));
    }
    expect(zh.text).toMatch(/^演示解读/u);
    expect(zh.text).toContain("按投资报酬率：拒绝；按剩余收益：接受");
    expect(zh.text).toContain("会拒绝它，这就是目标不一致");
    expect(en.text).toContain("By ROI: reject; by residual income: accept");
    expect(en.text).toContain("goal incongruence");
  });

  it("explains case 6's reverse conflict: a low-ROI centre accepts a project below 15.00%", () => {
    const { zh, en } = answer(ma13Contrasts.reverseConflict.inputs);
    expect(zh.text).toContain("低于公司要求的 15.00%");
    expect(zh.text).toContain("会接受一个对公司不利的项目");
    expect(en.text).toContain("would accept a project that is bad for the company");
    expect(zh.text).not.toContain("目标不一致");
  });

  it("states only the centre now without a project, and no conflict when both accept", () => {
    const none = answer(ma13Contrasts.lossNoProject.inputs).zh.text;
    expect(none).toContain("-5.00%");
    expect(none).not.toContain("项目");
    expect(answer(ma13Contrasts.bothAccept.inputs).zh.text).not.toContain("相反的决定");
  });

  it("adds the principles only in teaching mode, with FA-5's DuPont analysis", () => {
    expect(demoInterpretAnswer(context(true))).toContain("FA-5 的杜邦分解");
    expect(demoInterpretAnswer(context(true, "en"))).toContain("DuPont");
    expect(demoInterpretAnswer(context(false))).not.toContain("会计原理");
  });

  it("says a project at exactly the required rate leaves residual income unchanged", () => {
    const { zh, en } = answer(ma13.inputs);
    expect(zh.principles).toContain("高于公司要求时增加、恰好等于时不变");
    expect(en.principles).toContain("unchanged by one earning exactly that rate");
    expect(`${zh.principles}${en.principles}`).not.toMatch(/不低于公司要求就会增加|at least the/u);
  });

  it("keeps only the general text for a half-filled project", () => {
    const { zh } = answer(ma13Contrasts.projectIncomplete.inputs);
    expect(zh.text).toMatch(/^演示解读/u);
    expect(zh.text).not.toContain("20.00");
  });
});

// AUDIT-08 (D1158 ⑥): the forward conflict by the project's exact residual income, only that sentence.
describe("demoInvestmentCenter forward conflict (AUDIT-08)", () => {
  const incongruence = { zh: "这就是目标不一致", en: "turn it down: goal incongruence" };

  it("says rejecting a project that breaks even exactly is no goal incongruence", () => {
    const { zh, en } = answer(investmentCenterBreaksEven);
    expect(zh.text).toContain("剩余收益为 0，接受它不改变剩余收益");
    expect(zh.text).toContain("不是目标不一致");
    expect(en.text).toContain(
      "The two measures disagree: the project earns exactly the company's required 15.00%, so its residual income is 0 and accepting it leaves residual income unchanged; a manager judged by ROI would turn it down at no cost in residual income, so it is not goal incongruence.",
    );
    expect(zh.text).not.toContain(incongruence.zh);
    expect(en.text).not.toContain(incongruence.en);
  });

  it("keeps goal incongruence for a real gain, even one that shows 0.00", () => {
    for (const inputs of [ma13.inputs, investmentCenterRoundsToZero]) {
      const { zh, en } = answer(inputs);
      expect(zh.text).toContain(incongruence.zh);
      expect(en.text).toContain(incongruence.en);
    }
  });
});
