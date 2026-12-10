import type { ChartAccountContext } from "@erp/core/application";
import { describe, expect, it } from "vitest";
import { demoInterpretAnswer } from "../src/demo-ai-interpret.ts";
import { chartAccountContexts } from "./support/demo-answer-cases-chart-account.ts";

// AI-27 (D1104 ④) AC4: every claim follows from the row's data, and each counterexample input
// leaves out the matching sentence.
const c = chartAccountContexts;
const zh = (context: ChartAccountContext) => demoInterpretAnswer({ ...context, teaching: false });
const en = (context: ChartAccountContext) =>
  demoInterpretAnswer({ ...context, language: "en", teaching: false });

describe("demoChartAccount", () => {
  it("category and side → purpose and manual entry → contra links, in both languages", () => {
    const text = zh(c.parent);
    const order = ["属于资产类", "正常余额在借方", "允许手工记账", "1 个备抵科目"].map((part) =>
      text.indexOf(part),
    );
    expect(order.every((at) => at >= 0)).toBe(true);
    expect(order).toEqual([...order].sort((a, b) => a - b));
    expect(en(c.parent)).toMatch(
      /normal debit balance.*Manual entries are allowed.*1 contra account \(/su,
    );
  });

  it("a CREDIT general asset is 'opposite', never a category-wide claim", () => {
    expect(zh(c.general)).toContain("一致");
    expect(zh(c.opposite)).toContain("相反");
    expect(zh(c.opposite)).not.toMatch(/一致|资产类科目余额在借方/u);
    expect(en(c.opposite)).toContain("the opposite of its category's default side");
  });

  it("only a control account names its module; general without manual entry just says so", () => {
    expect(zh(c.control)).toContain("由 AR 模块过账，不能手工记账");
    for (const text of [zh(c.noManual), en(c.noManual)])
      expect(text).not.toMatch(/AR|控制|control/u);
    expect(zh(c.noManual)).toContain("不允许手工记账");
  });

  it("'manual entries allowed' never appears for a control account", () => {
    expect(zh(c.general)).toContain("允许手工记账");
    expect(zh(c.control)).not.toContain("允许手工记账");
    expect(en(c.control)).not.toContain("Manual entries are allowed");
  });

  it("clearing and suspense explain themselves only under their own purpose", () => {
    expect(zh(c.clearing)).toContain("清算科目");
    expect(zh(c.suspense)).toContain("暂记科目");
    for (const context of [c.general, c.control, c.contraChild])
      expect(zh(context)).not.toMatch(/清算|暂记/u);
  });

  it("contra parent and children appear only when present, counting the omitted ones", () => {
    expect(zh(c.contraChild)).toContain("它是 1200 应收账款 的备抵科目");
    expect(zh(c.general)).not.toContain("备抵");
    expect(zh(c.widest)).toContain("它有 45 个备抵科目");
    expect(en(c.widest)).toContain("It has 45 contra accounts");
  });

  it("inactive, not editable and the cash flow override appear only when true", () => {
    expect(zh(c.inactive)).toContain("已停用");
    expect(zh(c.general)).not.toContain("停用");
    expect(zh(c.locked)).toContain("不可编辑");
    expect(zh(c.builtinEditable)).not.toContain("不可编辑");
    expect(zh(c.override)).toContain("单独指定为投资活动");
    expect(zh(c.general)).not.toContain("单独指定");
    expect(en(c.general)).not.toContain("set separately");
  });
});
