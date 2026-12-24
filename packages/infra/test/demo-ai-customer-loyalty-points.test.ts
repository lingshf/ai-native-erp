import { customerLoyaltyPointsTeaching } from "@erp/core/application";
import { fa45Contrasts, fa45CustomerLoyaltyPoints, withFa45 } from "@erp/core/textbook";
import { describe, expect, it } from "vitest";
import { claimExpectations } from "./support/customer-loyalty-points-claim-patterns.ts";
import { answer, answered, everyAnswer } from "./support/customer-loyalty-points-demo.ts";
import {
  customerLoyaltyPointsResult,
  NEVER,
} from "./support/demo-answer-cases-customer-loyalty-points.ts";

// FAMA-92 (D1347) AC 4 and 6: the demo answer quotes the context's own figures in the task book's
// order (the facts, the points' stand-alone price, then the two claims), in both languages, word
// for word as recompute-fama92.out.txt prints the sample, t, c and h — Chinese joined with "",
// English with " ", the teaching paragraph after "\n\n"; each claim value's sentence appears only
// in its own cases, with and without teaching (S63 rule 31). The nine combinations and the D990
// bounds: demo-ai-customer-loyalty-points-bounds.test.ts.
const opening = {
  zh: "演示解读：这是演示模式的模板，只把这组数字填进来，不是真实分析。",
  en: "Demo interpretation: a template with these numbers filled in, not a real analysis.",
};
/** The task book's teaching table (中英教学段) as the answer closes with it. */
const principles = {
  zh: `\n\n会计原理：${customerLoyaltyPointsTeaching("zh").join("")}本页只计算，不记账。`,
  en: `\n\nAccounting principles: ${customerLoyaltyPointsTeaching("en").join(" ")} Nothing is posted.`,
};

/** The facts and method sentences; the printed cases differ only in P, R, E and Q. */
const facts = {
  zh: (p: string, r: string, e: string, q: string) =>
    `合同价款 ${p}；商品单独售价 100,000.00；授予积分 10,000 分，每分单独售价 1.00，预计兑换率 95.00%；截至期末已兑换 ${r} 分，预计兑换总数 ${e} 分；以前期间已确认积分收入 ${q}。积分的单独售价为 9,500.00。`,
  en: (p: string, r: string, e: string, q: string) =>
    `Contract price ${p}; goods stand-alone price 100,000.00; 10,000 points granted at 1.00 each, expected redemption 95.00%; ${r} redeemed of ${e} expected in total; points revenue recognised before ${q}. The points' stand-alone price is 9,500.00.`,
};
const DISCOUNTED = {
  zh: "合同价款 100,000.00 低于商品与积分的单独售价之和 109,500.00，折扣按单独售价比例分摊：商品分得 91,324.20，积分分得 8,675.80。",
  en: "The contract price 100,000.00 is below the total stand-alone price 109,500.00, so the discount is shared in proportion: goods get 91,324.20, points get 8,675.80.",
};

/** recompute-fama92.out.txt `== … 回答`: each sentence after the opening, and the lengths. */
const printed = [
  {
    name: "sample",
    input: fa45CustomerLoyaltyPoints.inputs,
    lengths: [462, 1081],
    zh: [
      facts.zh("100,000.00", "4,500", "9,500", "0.00"),
      DISCOUNTED.zh,
      "按已兑换 4,500 分占预计兑换总数 9,500 分的比例确认收入：累计 4,109.59，本期 4,109.59，合同负债余额 4,566.21。",
    ],
    en: [
      facts.en("100,000.00", "4,500", "9,500", "0.00"),
      DISCOUNTED.en,
      "Revenue follows 4,500 redeemed of 9,500 expected points: 4,109.59 to date, 4,109.59 this period, and a contract liability of 4,566.21.",
    ],
  },
  {
    name: "t",
    input: fa45Contrasts.t.inputs,
    lengths: [466, 1085],
    zh: [
      facts.zh("100,000.00", "8,500", "9,700", "4,109.59"),
      DISCOUNTED.zh,
      "按已兑换 8,500 分占预计兑换总数 9,700 分的比例确认收入：累计 7,602.50，本期 3,492.91，合同负债余额 1,073.29。",
    ],
    en: [
      facts.en("100,000.00", "8,500", "9,700", "4,109.59"),
      DISCOUNTED.en,
      "Revenue follows 8,500 redeemed of 9,700 expected points: 7,602.50 to date, 3,492.91 this period, and a contract liability of 1,073.29.",
    ],
  },
  {
    name: "c",
    input: fa45Contrasts.c.inputs,
    lengths: [459, 1074],
    zh: [
      facts.zh("109,500.00", "4,500", "9,500", "0.00"),
      "合同价款 109,500.00 等于商品与积分的单独售价之和 109,500.00：商品分得 100,000.00，积分分得 9,500.00，各为其单独售价。",
      "按已兑换 4,500 分占预计兑换总数 9,500 分的比例确认收入：累计 4,500.00，本期 4,500.00，合同负债余额 5,000.00。",
    ],
    en: [
      facts.en("109,500.00", "4,500", "9,500", "0.00"),
      "The contract price 109,500.00 equals the total stand-alone price 109,500.00: goods get 100,000.00 and points get 9,500.00, each its own stand-alone price.",
      "Revenue follows 4,500 redeemed of 9,500 expected points: 4,500.00 to date, 4,500.00 this period, and a contract liability of 5,000.00.",
    ],
  },
  {
    name: "h",
    input: fa45Contrasts.h.inputs,
    lengths: [452, 1099],
    zh: [
      facts.zh("120,000.00", "9,500", "9,500", "0.00"),
      "合同价款 120,000.00 高于商品与积分的单独售价之和 109,500.00，溢价按单独售价比例分摊：商品分得 109,589.04，积分分得 10,410.96。",
      "预计兑换的积分已全部兑换：分摊至积分的 10,410.96 全部确认为收入，本期 10,410.96，合同负债余额 0.00。",
    ],
    en: [
      facts.en("120,000.00", "9,500", "9,500", "0.00"),
      "The contract price 120,000.00 exceeds the total stand-alone price 109,500.00, so the premium is shared in proportion: goods get 109,589.04, points get 10,410.96.",
      "All expected points have been redeemed: the 10,410.96 allocated to the points is all revenue, 10,410.96 this period, and the contract liability is 0.00.",
    ],
  },
];

describe("demoCustomerLoyaltyPoints", () => {
  it.each(printed)("$name: word for word as the recompute prints it", (example) => {
    const [zhLength, enLength] = example.lengths;
    const zh = answer("zh", example.input);
    expect(zh).toBe(`${opening.zh}${example.zh.join("")}${principles.zh}`);
    expect(zh).toHaveLength(zhLength ?? 0);
    const en = answer("en", example.input);
    expect(en).toBe(`${[opening.en, ...example.en].join(" ")}${principles.en}`);
    expect(en).toHaveLength(enLength ?? 0);
  });

  it("adds the teaching paragraph only when teaching", () => {
    const sample = fa45CustomerLoyaltyPoints.inputs;
    expect(answer("zh", sample, false)).toBe(`${opening.zh}${printed[0]?.zh.join("")}`);
    expect(answer("en", sample, false)).toBe([opening.en, ...(printed[0]?.en ?? [])].join(" "));
  });

  it("the inputs are quoted normalised: 0100000.5 as 100,000.50, 010000 points as 10,000", () => {
    const text = answer(
      "zh",
      withFa45({ contractPrice: " 0100000.5 ", pointsGranted: " 010000 " }),
    );
    expect(text).toContain("合同价款 100,000.50；商品单独售价 100,000.00；授予积分 10,000 分，");
  });

  it("w quotes the widest values grouped, never signed", () => {
    const text = answer("zh", fa45Contrasts.w.inputs);
    expect(text).toContain(
      "合同价款 999,999,999.99；商品单独售价 999,999,999.99；授予积分 9,999,999 分，每分单独售价 99.99，预计兑换率 100.00%；",
    );
    expect(text).toContain("单独售价之和 1,999,899,900.00，");
    for (const text of everyAnswer(fa45Contrasts.w.inputs)) expect(text).not.toMatch(/-\d/u);
  });

  it.each(answered)("%s says only its own claims' words", (_, input, claims) => {
    const result = customerLoyaltyPointsResult(input);
    expect([result.claims.allocation, result.claims.redemption]).toEqual(claims);
    const { said, unsaid } = claimExpectations(result);
    for (const text of everyAnswer(input)) {
      for (const pattern of said) expect(text).toMatch(pattern);
      for (const pattern of unsaid) expect(text).not.toMatch(pattern);
      expect(text).not.toMatch(NEVER);
    }
  });
});
