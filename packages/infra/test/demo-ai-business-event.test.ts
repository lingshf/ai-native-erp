import { describe, expect, it } from "vitest";
import { demoInterpretAnswer } from "../src/demo-ai-interpret.ts";
import { businessEventContexts } from "./support/demo-answer-cases-business-event.ts";

// AI-26 (D1092 §4, S56 rule 7): rule revision and account, then why, then the entries; every
// claim holds only when its row's data says so, and each counterexample input omits the sentence.
// Teaching is off so the general principles paragraph cannot mask an absent claim.
const { posted, general, statistics, clearing } = businessEventContexts;
const answer = (context: (typeof businessEventContexts)[keyof typeof businessEventContexts]) => ({
  zh: demoInterpretAnswer({ ...context, teaching: false }),
  en: demoInterpretAnswer({ ...context, teaching: false, language: "en" }),
});

function inOrder(text: string, parts: readonly string[]) {
  const at = parts.map((part) => {
    const index = text.indexOf(part);
    expect(index, part).toBeGreaterThanOrEqual(0);
    return index;
  });
  expect(at).toEqual([...at].sort((a, b) => a - b));
}

describe("demoBusinessEvent", () => {
  it("states the chosen revision and account, why it won, then the posted entries", () => {
    const { zh, en } = answer(posted);
    inOrder(zh, [
      "2026年1月15日的收付款事件，收款 1000.00 CNY",
      "现金方用规则第 2 版，记入 1000 现金",
      "共 2 组候选，选中的规则在对象与往来方两个维度上都比其他候选更具体或相同",
      "按对象精确匹配，往来方也参与了匹配",
      "对方用规则第 1 版，记入 4000 服务收入；这是唯一命中的规则，按对象所属组匹配。",
      "计划了 1 张分录，已生成 1 张总账凭证",
      "业务分录借方 1000.00、贷方 1000.00，计划分录借贷相等",
    ]);
    inOrder(en, [
      "Jan 15, 2026, a receipt of 1000.00 CNY",
      "cash side uses rule revision 2, account 1000 现金",
      "of 2 candidates it is at least as specific as every other in object and party scope",
      "an exact object match; the party was matched too",
      "it is the only matching rule, an object group match.",
      "1 entry planned, 1 posted to the general ledger",
      "balanced in the plan",
    ]);
    for (const text of [zh, en]) expect(text).not.toMatch(/冲回|reversal/u);
  });

  it("a single general candidate is only the matching rule: no specificity, exact or party claim", () => {
    const { zh, en } = answer(general);
    expect(zh).toContain("这是唯一命中的规则，通用规则，不限对象。");
    expect(en).toContain("it is the only matching rule, a general rule for any object.");
    for (const absent of ["更具体", "精确匹配", "往来方也参与"]) expect(zh).not.toContain(absent);
    for (const absent of ["as specific", "exact", "party was matched"])
      expect(en).not.toContain(absent);
  });

  it("unequal plan totals do not claim debits equal credits", () => {
    const [journal] = posted.journals;
    const { zh, en } = answer({ ...posted, journals: [{ ...journal, credit: "999.00" }] });
    expect(zh).not.toContain("借贷相等");
    expect(en).not.toContain("balanced");
  });

  for (const [status, zhState, enState] of [
    ["pending", "尚未过账", "not posted yet"],
    ["failed", "转账失败", "transfer failed"],
    ["withdrawn", "已撤回", "withdrawn"],
  ] as const)
    it(`${status}: planned entries with no journal ids are never called posted or reversed`, () => {
      const { zh, en } = answer(businessEventContexts[status]);
      expect(zh).toContain(`计划了 2 张分录，${zhState}。`);
      expect(en).toContain(`2 entries planned, ${enState}.`);
      expect(zh).toContain("计划中有冲回分录");
      expect(en).toContain("The plan includes a reversal entry.");
      for (const absent of ["已生成", "已冲回", "只记数量", "规则"])
        expect(zh).not.toContain(absent);
      for (const absent of ["posted to the general ledger", "reversed", "quantity only", "rule"])
        expect(en).not.toContain(absent);
    });

  it("statistics without a plan records the exact quantity only and talks of no rule", () => {
    const { zh, en } = answer(statistics);
    expect(zh).toContain("统计数量 1.250000：只记数量、不生成总账分录。");
    expect(en).toContain("Quantity 1.250000: it records a quantity only");
    for (const text of [zh, en]) expect(text).not.toMatch(/规则|rule|已生成|posted/u);
  });

  it("a clearing match without a plan does not use the quantity-only sentence", () => {
    const { zh, en } = answer(clearing);
    expect(zh).toContain("核销 2 行未清项，没有新的计划分录。");
    expect(en).toContain("It clears 2 open lines and plans no new entry.");
    expect(zh).not.toContain("只记数量");
    expect(en).not.toContain("quantity only");
  });

  it("a cancelled event says so; teaching appends the principles", () => {
    const { zh, en } = answer({ ...posted, status: "cancelled" });
    expect(zh).toContain("该事件后来已被取消。");
    expect(en).toContain("The event was later cancelled.");
    expect(zh).not.toContain("会计原理");
    expect(demoInterpretAnswer(posted)).toContain("会计原理：");
  });

  it("teaching states the unique-winner condition, not an unconditional most-specific rule", () => {
    const zh = demoInterpretAnswer(posted);
    const en = demoInterpretAnswer({ ...posted, language: "en" });
    expect(zh).toContain("只有恰好一条在服务、往来两个方向都不低于其他各条");
    expect(zh).toContain("若一条服务更具体、另一条往来更具体，或最具体的不止一条，预览报规则冲突");
    expect(en).toContain(
      "only if it alone is at least as specific as every rival on both service and party",
    );
    expect(en).toContain("else preview reports a conflict");
    expect(zh).not.toContain("取最具体的一条");
    expect(en).not.toContain("the most specific wins");
  });
});
