import type { DimensionConfigContext } from "@erp/core/application";
import { describe, expect, it } from "vitest";
import { demoInterpretAnswer } from "../src/demo-ai-interpret.ts";
import { dimensionConfigContexts } from "./support/demo-answer-cases-dimension-config.ts";

// AI-29 (D1121 ④) AC4: every claim follows from the row's data, and each counterexample input
// leaves out the matching sentence.
const c = dimensionConfigContexts;
const zh = (context: DimensionConfigContext) =>
  demoInterpretAnswer({ ...context, teaching: false });
const en = (context: DimensionConfigContext) =>
  demoInterpretAnswer({ ...context, language: "en", teaching: false });

describe("demoDimensionConfig: structure", () => {
  it("what the row is → what it does when posting → its date range", () => {
    const text = zh(c.structure);
    const order = ["科目 1300 的维度结构", "必须带维度 DEPT", "生效区间"].map((part) =>
      text.indexOf(part),
    );
    expect(order.every((at) => at >= 0)).toBe(true);
    expect(order).toEqual([...order].sort((a, b) => a - b));
  });

  it("required, conditional, forbidden and allowed only from their own lists", () => {
    const text = zh(c.structure);
    expect(text).toContain("过账到科目 1300 时必须带维度 DEPT");
    expect(text).toContain("当 DEPT=D01 时还必须带 PROJ（共 1 条条件规则）");
    expect(text).toContain("不得带维度 PROJ");
    expect(text).toContain("只允许列出的 2 种组合");
    const plain = zh(c.plainStructure);
    expect(plain).toContain("维度 DEPT 可选");
    expect(plain).not.toMatch(/必须带|当 |不得带|组合/u);
    expect(en(c.plainStructure)).not.toMatch(/must carry|When |must not|combination/u);
  });

  it("a fixed value conflicts only with the line's own value, never the header's", () => {
    const text = zh(c.structure);
    expect(text).toContain("固定为 SITE=HQ：默认值、主数据、凭证头与派生给出的值都会被固定值覆盖");
    expect(text).toContain("凭证行上手填了别的值（包括明确填空）会报冲突");
    for (const never of [
      "凭证头上的不同值会报冲突",
      "任何来源的不同值都会报冲突",
      "固定值会覆盖行上手填的值",
    ])
      expect(text).not.toContain(never);
    const english = en(c.structure);
    expect(english).toContain(
      "a different value typed on the line itself (even empty) is a conflict",
    );
    expect(english).not.toMatch(/header[^;]*conflict|any (?:source|value)[^.]*conflict/u);
    expect(english).not.toMatch(/overrides? the line's own value/u);
    expect(zh(c.plainStructure)).not.toContain("固定为");
  });

  it("a missing account says so; an existing one does not", () => {
    expect(zh(c.orphanStructure)).toContain("科目 1300 不存在");
    expect(zh(c.structure)).not.toContain("不存在");
  });

  it("posting claims hold only within the range of an active row", () => {
    expect(zh(c.structure)).toContain("这是科目 1300 的维度结构。生效期内：过账到科目 1300 时");
    expect(en(c.structure)).toContain(
      "account 1300. Within its date range: Posting to account 1300",
    );
  });

  it("the widest lists name codes up to a width, then count the rest", () => {
    const text = zh(c.widest);
    const first = c.widest.configKind === "structure" ? c.widest.required[0] : "";
    expect(text).toContain(`必须带维度 ${first} 等 8 个`);
    expect(text).toContain("共 45 条条件规则");
    expect(text).toContain("只允许列出的 45 种组合");
    expect(en(c.widest)).toContain(`${first} and 8 more`);
  });
});

describe("demoDimensionConfig: defaults and derivations", () => {
  it("ledger defaults can be overridden; account defaults name their account", () => {
    expect(zh(c.ledgerDefaults)).toContain(
      "这是账簿级默认值 DEPT=D01。生效期内：凭证行先取这些值，科目默认及之后的来源可以覆盖它们。",
    );
    expect(zh(c.accountDefaults)).toContain("这是科目 1300 的默认值 DEPT=空");
    expect(zh(c.accountDefaults)).not.toContain("账簿级");
    expect(zh(c.orphanDefaults)).toContain("科目 1300 不存在");
    expect(zh(c.accountDefaults)).not.toContain("不存在");
  });

  it("fill keeps a present key, even an empty one; only replace overwrites", () => {
    const fill = zh(c.fill);
    expect(fill).toContain("这是派生规则 R1。生效期内：当 DEPT=D01 时设定 SITE=HQ");
    expect(fill).toContain("只填尚未出现的维度；已出现的（即使明确为空）不改");
    expect(fill).not.toMatch(/只填空值|值为空时也会填|覆盖已有值/u);
    expect(zh(c.replace)).toContain("覆盖已有值");
    expect(zh(c.replace)).not.toContain("只填尚未出现");
    expect(zh(c.always)).toContain("当 任何凭证行 时设定 SITE=HQ");
  });
});

describe("demoDimensionConfig: balance rules", () => {
  it("an active rule balances only nonzero values and names its clearing account", () => {
    const text = zh(c.balance);
    expect(text).toContain(
      "规则启用且过账日在 2026年1月1日 至 2026年12月31日 之间时，按维度 DEPT 的每个值汇总净额，只对净额不为零的值生成到清算科目 1900 的平衡行；每行都须带 DEPT",
    );
    expect(text).not.toMatch(/每个值都生成|引用错误|不存在/u);
  });

  it("an active rule with a general, inactive or missing account will fail", () => {
    for (const context of [c.balanceGeneral, c.balanceStopped])
      expect(zh(context)).toContain("科目 1900 不是启用的清算科目，规则适用时过账会报引用错误");
    expect(zh(c.balanceMissing)).toContain("清算科目不存在。规则适用时过账会报引用错误");
    expect(en(c.balanceMissing)).toContain("will fail with a reference error");
  });

  it("an inactive rule only says it generates nothing, never an error", () => {
    for (const context of [c.balanceOff, c.balanceOffMissing]) {
      expect(zh(context)).toContain("已停用，不生成平衡行");
      expect(zh(context)).not.toMatch(/错误|过账日在|平衡行；/u);
      expect(en(context)).not.toMatch(/error|fail/u);
    }
    expect(zh(c.balanceOffMissing)).toContain("清算科目不存在");
  });
});

describe("demoDimensionConfig: every kind", () => {
  it("dimensions and values say what they are; a missing parent says so", () => {
    expect(zh(c.dimension)).toContain("这是维度 DEPT 部门");
    expect(zh(c.value)).toContain("这是维度 DEPT 部门 下的值 D01 销售部");
    expect(zh(c.orphanValue)).toContain("所属维度不存在");
  });

  it("only an inactive row says it is inactive", () => {
    expect(zh(c.inactive)).toContain("已停用。");
    expect(en(c.inactive)).toContain("It is inactive.");
    expect(zh(c.dimension)).not.toContain("已停用");
  });

  it("an inactive structure, default or derivation claims no posting effect", () => {
    for (const context of [c.structureOff, c.ledgerDefaultsOff, c.fillOff]) {
      const [chinese, english] = [zh(context), en(context)];
      expect(chinese).toContain("已停用，过账时不应用这一行。");
      expect(chinese).not.toMatch(/必须带|不得带|固定为|冲突|覆盖|设定|只填|组合|生效期内/u);
      expect(chinese.match(/已停用/gu)).toHaveLength(1);
      expect(english).toContain("It is inactive, so posting does not apply this row.");
      expect(english).not.toMatch(/must|conflict|overrid|sets|fills|combination|Within/u);
    }
    expect(zh(c.structureOff)).toContain("这是科目 1300 的维度结构。科目 1300 不存在。已停用");
    expect(zh(c.ledgerDefaultsOff)).toContain("这是账簿级默认值 DEPT=D01。已停用");
    expect(zh(c.fillOff)).toContain("这是派生规则 R1。已停用");
  });

  it("never claims the row is in effect now, only its date range", () => {
    for (const context of Object.values(c)) {
      expect(zh(context)).toContain("生效区间 2026年1月1日 至 2026年12月31日");
      expect(zh(context)).not.toMatch(/目前生效|已失效/u);
      expect(en(context)).not.toMatch(/currently in effect|has expired|is expired/u);
    }
  });
});
