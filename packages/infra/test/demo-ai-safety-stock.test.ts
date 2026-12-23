import { ma43Contrasts as cases, ma43SafetyStock as ma43, withMa43 } from "@erp/core/textbook";
import { describe, expect, it } from "vitest";
import { NEVER, safetyStockContext } from "./support/demo-answer-cases-safety-stock.ts";
import { answer, everyAnswer, named } from "./support/safety-stock-answers.ts";
import { claimExpectations } from "./support/safety-stock-claim-patterns.ts";

// FAMA-93 (D1348) AC 4 and 6: the demo answer quotes the context's own figures in the task book's
// order — the inputs, the method sentence, the safety stock and stockout claims — in both
// languages, word for word as recompute-fama93.py prints the sample, a, b and c; each claim
// value's sentence appears only in that value's cases, with and without the teaching paragraph
// (S63 rule 31). The Copilot instruction's side is in http/ai-interpret-ma-s85-safety-stock.test.ts,
// the D990 bounds in demo-ai-safety-stock-bounds.test.ts.
const opening = {
  zh: "演示解读：这是演示模式的模板，只把这组数字填进来，不是真实分析。",
  en: "Demo interpretation: a template with these numbers filled in, not a real analysis.",
};
/** The task book's teaching table (中英教学段) as the answer closes with it. */
const principles = {
  zh: "\n\n管理会计原理：交货期内需求不确定时，再订货点 = 交货期平均需求 + 保险储备。年缺货成本 = 单位缺货成本 × 每次期望缺货量 × 年订货次数，保险储备的储存成本 = 保险储备 × 单位年储存变动成本。以平均需求及高于它的各需求量依次作再订货点，取两项成本合计最低者。本页只计算，不记账。",
  en: "\n\nManagement accounting principles: With uncertain lead-time demand, reorder point = mean lead-time demand + safety stock. Annual stockout cost = stockout cost per unit × expected shortage per order × orders per year; carrying cost = safety stock × carrying cost per unit. The mean and each higher demand level are tried as the reorder point, and the lowest total of the two costs is taken. Nothing is posted.",
};

/** The facts sentence with the sample's orders and carrying cost and demand levels. */
const facts = {
  zh: (cost: string, percents: string) =>
    `年订货 12.00 次，单位缺货成本 ${cost}，单位年储存变动成本 3.00；交货期内需求量 80、90、100、110、120 的概率依次为 ${percents.replaceAll(", ", "、")}。`,
  en: (cost: string, percents: string) =>
    `Orders per year 12.00, stockout cost per unit ${cost}, annual carrying cost per unit 3.00; lead-time demand 80, 90, 100, 110, 120 with probabilities ${percents}.`,
};
const method = {
  zh: (point: string, stockout: string, carrying: string, total: string) =>
    `交货期平均需求 100.00，再订货点 ${point}；年缺货成本 ${stockout}，保险储备年储存成本 ${carrying}，合计 ${total}。`,
  en: (point: string, stockout: string, carrying: string, total: string) =>
    `Mean lead-time demand is 100.00 and the reorder point ${point}; annual stockout cost ${stockout}, safety stock carrying cost ${carrying}, total ${total}.`,
};
const positive = {
  zh: (stock: string) => `保险储备 ${stock} 时总成本最低：它的年储存成本低于它减少的年缺货成本。`,
  en: (stock: string) =>
    `Total cost is lowest with ${stock} of safety stock: its carrying cost is below the stockout cost it saves.`,
};
const noStock = {
  zh: "不设保险储备时总成本最低，再订货点就是交货期平均需求。",
  en: "Total cost is lowest with no safety stock, so the reorder point is the mean lead-time demand.",
};
const remaining = {
  zh: (shortage: string) => `此时仍可能缺货，每次期望缺货量 ${shortage}。`,
  en: (shortage: string) =>
    `Shortages are still possible: expected shortage per order is ${shortage}.`,
};
const noStockout = {
  zh: "此时交货期需求超过再订货点的概率为 0，每次期望缺货量为 0。",
  en: "Demand then exceeds the reorder point with probability 0, so expected shortage is 0.",
};

const spread = "5.00%, 20.00%, 50.00%, 20.00%, 5.00%";
type Printed = {
  name: string;
  input: typeof ma43.inputs;
  lengths: [number, number];
  sentences: (language: "zh" | "en") => string[];
};
/** recompute-fama93.py: the sample, a, b and c, each sentence after the opening, with lengths. */
const printed: Printed[] = [
  {
    name: "sample",
    input: ma43.inputs,
    lengths: [406, 983],
    sentences: (l) => [
      facts[l]("4.00", spread),
      method[l]("110.00", "24.00", "30.00", "54.00"),
      positive[l]("10.00"),
      remaining[l]("0.50"),
    ],
  },
  {
    name: "a",
    input: cases.certain.inputs,
    lengths: [402, 987],
    sentences: (l) => [
      facts[l]("4.00", "0.00%, 0.00%, 100.00%, 0.00%, 0.00%"),
      method[l]("100.00", "0.00", "0.00", "0.00"),
      noStock[l],
      noStockout[l],
    ],
  },
  {
    name: "b",
    input: cases.costlyStockout.inputs,
    lengths: [416, 1001],
    sentences: (l) => [
      facts[l]("40.00", spread),
      method[l]("120.00", "0.00", "60.00", "60.00"),
      positive[l]("20.00"),
      noStockout[l],
    ],
  },
  {
    name: "c",
    input: cases.cheapStockout.inputs,
    lengths: [395, 972],
    sentences: (l) => [
      facts[l]("0.50", spread),
      method[l]("100.00", "18.00", "0.00", "18.00"),
      noStock[l],
      remaining[l]("3.00"),
    ],
  },
];

describe("demoSafetyStock", () => {
  it.each(printed)("$name: word for word as the recompute prints it", (example) => {
    const [zhLength, enLength] = example.lengths;
    const zh = answer("zh", example.input);
    expect(zh).toBe(`${opening.zh}${example.sentences("zh").join("")}${principles.zh}`);
    expect(zh).toHaveLength(zhLength);
    const en = answer("en", example.input);
    expect(en).toBe(`${[opening.en, ...example.sentences("en")].join(" ")}${principles.en}`);
    expect(en).toHaveLength(enLength);
  });

  it("the inputs are quoted normalised: 012 as 12.00, 4.0 as 4.00, 080 as 80", () => {
    const spelled = withMa43({ ordersPerYear: "012", stockoutCostPerUnit: "4.0", demand1: "080" });
    expect(everyAnswer(spelled)).toEqual(everyAnswer(ma43.inputs));
  });

  it.each(named)("%s says only its own claims' sentences", (_, input) => {
    const { said, unsaid } = claimExpectations(safetyStockContext(input).result.claims);
    for (const text of everyAnswer(input)) {
      for (const pattern of said) expect(text).toMatch(pattern);
      for (const pattern of unsaid) expect(text).not.toMatch(pattern);
      expect(text).not.toMatch(NEVER);
    }
  });
});

describe("demoSafetyStock teaching", () => {
  it("adds the teaching paragraph only when teaching", () => {
    expect(answer("zh", ma43.inputs, false)).toBe(
      `${opening.zh}${printed[0]?.sentences("zh").join("")}`,
    );
    expect(answer("en", cases.certain.inputs, false)).not.toContain("principles: ");
  });
});
