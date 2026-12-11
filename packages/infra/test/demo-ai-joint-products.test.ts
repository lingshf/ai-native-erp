import {
  type AiInterpretContext,
  aiInterpretLimits,
  type JointProductsInput,
} from "@erp/core/application";
import { ma18Contrasts as cases, ma18JointProducts as ma18 } from "@erp/core/textbook";
import { describe, expect, it } from "vitest";
import { demoInterpretAnswer } from "../src/demo-ai-interpret.ts";
import { jointProductsResult, threeDecisions } from "./support/demo-answer-cases-joint-products.ts";

// FAMA-44 (D1130) AC 4: the demo answer quotes the context's own figures in both languages and
// says each sentence of the claim list only on its own condition; every counterexample input is
// checked in both languages, with and without the principles (S59 rule 19).
const answer = (language: "zh" | "en", input: JointProductsInput, teaching = false) =>
  demoInterpretAnswer({
    scope: "jointProducts",
    teaching,
    language,
    input,
    result: jointProductsResult(input),
  } satisfies AiInterpretContext);
const everyAnswer = (input: JointProductsInput) =>
  (["zh", "en"] as const).flatMap((language) =>
    [true, false].map((teaching) => answer(language, input, teaching)),
  );
const neverIn = (input: JointProductsInput, claim: RegExp) => {
  for (const text of everyAnswer(input)) expect(text).not.toMatch(claim);
};
const alwaysIn = (input: JointProductsInput, claim: RegExp) => {
  for (const text of everyAnswer(input)) expect(text).toMatch(claim);
};

const ALL_SAME = /三种方法结果相同|All three methods give the same/u;
const PAIR_SAME = /法结果相同|value give the same result/u;
const PRICES_DIFFER = /单价不同|unit prices differ/u;
const PROCESSING_CHANGES = /改变了产品的价值|changes the products' value/u;
const PROCESS = (j: string) =>
  new RegExp(`${j} 进一步加工可多得|Processing ${j} further earns`, "u");
const SELL = /应在分离点出售|should be sold at split-off/u;
const INDIFFERENT = /无差别|makes no difference/u;
// Any wording of "the joint cost does not affect the processing decision", text or principles.
const IRRELEVANT = /无关|irrelevant|never on the joint cost/iu;
const BEST = /最合理|最准确|最精确|most reasonable|most accurate|most precise/iu;
const CHANGES_DECISION = /(改变|影响)(了)?(加工)?决策|changes? (the|a) (processing )?decision/iu;
const DROP = /停产|drop(ped)?\b|discontinue/iu;
const BY_PRODUCT = /副产品|by-?product/iu;
const EVEN = /平均|均分|evenly|equally/iu;
const everyInput = [ma18.inputs, ...Object.values(cases).map(({ inputs }) => inputs)];

describe("demoJointProducts", () => {
  it("D990: three decisions at once keep every condition within the answer limit", () => {
    for (const claim of [PROCESS("J1"), SELL, INDIFFERENT, IRRELEVANT])
      alwaysIn(threeDecisions, claim);
    for (const text of everyAnswer(threeDecisions))
      expect(text.length).toBeLessThanOrEqual(aiInterpretLimits.answer);
  });

  it("case 1 (sample): three methods, both causes, J1 processed, joint cost irrelevant", () => {
    const zh = answer("zh", ma18.inputs);
    expect(zh).toMatch(/^演示解读/u);
    expect(zh).toContain("实物数量法：J1 72000.00 元，J2 48000.00 元");
    expect(zh).toContain("分离点售价法：J1 80000.00 元，J2 40000.00 元");
    expect(zh).toContain("可变现净值法：J1 83636.36 元，J2 36363.64 元");
    expect(zh).toContain("合计都等于联合成本 120000.00 元");
    expect(zh).toContain("J1 进一步加工可多得 18000.00 元");
    expect(answer("en", ma18.inputs)).toContain("Net realisable value: J1 83636.36, J2 36363.64");
    for (const claim of [PRICES_DIFFER, PROCESSING_CHANGES, IRRELEVANT, PROCESS("J1")])
      alwaysIn(ma18.inputs, claim);
    for (const claim of [ALL_SAME, PAIR_SAME, SELL, INDIFFERENT]) neverIn(ma18.inputs, claim);
  });

  it("case 2: J2 loses 4,000.00 by processing, so only J1 is processed", () => {
    expect(answer("zh", cases.bothProcessed.inputs)).toContain(
      "J2 应在分离点出售，进一步加工会少得 4000.00 元",
    );
    expect(answer("en", cases.bothProcessed.inputs)).toContain(
      "processing would earn 4000.00 less",
    );
    neverIn(cases.bothProcessed.inputs, PROCESS("J2"));
    neverIn(cases.bothProcessed.inputs, INDIFFERENT);
  });

  it("case 3: twice the joint cost keeps the decision word for word", () => {
    expect(answer("zh", cases.doubledJointCost.inputs)).toContain(
      "J1 进一步加工可多得 18000.00 元",
    );
    expect(answer("zh", cases.doubledJointCost.inputs)).toContain("J1 167272.73 元");
  });

  it("case 4: equal unit prices, no processing: all three same, no cause and no decision", () => {
    alwaysIn(cases.allSame.inputs, ALL_SAME);
    for (const claim of [PRICES_DIFFER, PROCESSING_CHANGES, IRRELEVANT])
      neverIn(cases.allSame.inputs, claim);
  });

  it("case 5: rounded once, never an even split and no decision", () => {
    expect(answer("zh", cases.rounding.inputs)).toContain("J1 0.01 元，J2 0.01 元，J3 0.00 元");
    neverIn(cases.rounding.inputs, IRRELEVANT);
  });

  it("case 6: an increment of 0: indifferent, sales value same as NRV, no processing cause", () => {
    expect(answer("zh", cases.indifferent.inputs)).toContain("J1 加工与否无差别，增量为 0.00 元");
    alwaysIn(
      cases.indifferent.inputs,
      /分离点售价法与可变现净值法结果相同|Sales value and net realisable value give the same/u,
    );
    for (const claim of [ALL_SAME, PROCESSING_CHANGES, PROCESS("J1"), SELL])
      neverIn(cases.indifferent.inputs, claim);
  });

  it("case 7: amounts past 2⁵³ quoted exactly, no decision", () => {
    expect(answer("zh", cases.large.inputs)).toContain(
      "实物数量法：J1 499999997.50 元，J2 499999997.49 元，J3 5.00 元",
    );
    neverIn(cases.large.inputs, IRRELEVANT);
  });

  it("case 8: three products, two processed, J2 has no decision", () => {
    const zh = answer("zh", cases.threeProducts.inputs);
    expect(zh).toContain("J1 进一步加工可多得 10000.00 元");
    expect(zh).toContain("J3 进一步加工可多得 2000.00 元");
    neverIn(
      cases.threeProducts.inputs,
      /J2 (进一步|应在|加工与否)|J2 should|Processing J2|For J2/u,
    );
  });

  it("never ranks the methods, ties a decision to an allocation, drops a product or splits evenly", () => {
    for (const input of everyInput)
      for (const claim of [BEST, CHANGES_DECISION, DROP, BY_PRODUCT, EVEN]) neverIn(input, claim);
  });

  // AUDIT-09 (D1155) MA18-4: the irrelevance sentence holds for a joint cost of 0.00 too.
  it.each([
    ["a joint cost above 0 (sample)", ma18.inputs],
    ["a joint cost of 0.00 (zeroWithFurther)", { ...ma18.inputs, jointCost: "0.00" }],
  ] as const)("says processing does not change the joint cost on %s", (_, input) => {
    const zh = answer("zh", input);
    const en = answer("en", input);
    expect(zh).toContain("加工与否都不改变联合成本，所以联合成本与加工决策无关。");
    expect(zh).not.toContain("在分离点之前已经发生");
    expect(en).toContain(
      "Processing or not does not change the joint cost, so it is irrelevant to the processing decision.",
    );
    expect(en).not.toContain("incurred before split-off whatever");
  });

  it("adds the principles only when teaching", () => {
    expect(answer("zh", ma18.inputs, true)).toContain("会计原理");
    expect(answer("zh", ma18.inputs, false)).not.toContain("会计原理");
  });
});
