import type { AiInterpretContext } from "@erp/core/application";
import {
  fa17Contrasts as cases,
  fa17FairValueInvestment as fa17,
  fa17Limits,
} from "@erp/core/textbook";
import { describe, expect, it } from "vitest";
import { demoInterpretAnswer } from "../src/demo-ai-interpret.ts";
import { fairValueInvestmentResult } from "./support/demo-answer-cases-fair-value-investment.ts";

// FAMA-35 (D1068) AC 5: the demo answer quotes the context's own figures in both languages and
// never calls the retained-earnings net the OCI transferred.
type Inputs = Parameters<typeof fairValueInvestmentResult>[0];
const answer = (language: "zh" | "en", inputs: Inputs = fa17.inputs, teaching = false) =>
  demoInterpretAnswer({
    scope: "fairValueInvestment",
    teaching,
    language,
    inputs,
    result: fairValueInvestmentResult(inputs),
  } satisfies AiInterpretContext);
const SAMPLE_FIGURES = ["2000.00", "70000.00", "12000.00", "58000.00", "45000.00", "13000.00"];

describe("demoFairValueInvestment", () => {
  // AUDIT-11 (D1160) FA17-1: no transaction costs, so neither column expenses or capitalises any.
  it.each([
    ["noCostsNoDividends", cases.noCostsNoDividends.inputs],
    ["soldAtOnce, no costs", { ...cases.soldAtOnce.inputs, transactionCosts: "0.00" }],
  ] as const)(
    "%s: says there are no transaction costs and both columns start alike",
    (_, inputs) => {
      const { fvtpl, fvoci } = fairValueInvestmentResult(inputs);
      expect(fvtpl.initialAmount).toBe(fvoci.initialAmount);
      const zh = answer("zh", inputs);
      expect(zh).toContain(
        `本例没有交易费用，交易性金融资产不确认费用，两列初始金额相同，都是 ${fvoci.initialAmount} 元。`,
      );
      expect(zh).not.toMatch(/交易费用 \S+ 元：|冲减投资收益|计入成本/u);
      const en = answer("en", inputs);
      expect(en).toContain(
        `There are no transaction costs, so FVTPL expenses nothing and both columns start at ${fvoci.initialAmount}.`,
      );
      expect(en).not.toMatch(/Transaction costs of|adds them to cost/u);
    },
  );

  it("soldAtOnce with no costs: the cost sentence agrees with the same-cost disposal", () => {
    const zh = answer("zh", { ...cases.soldAtOnce.inputs, transactionCosts: "0.00" });
    expect(zh).toContain("没有交易费用，两列成本相同，处置差额也相同");
    expect(zh).not.toContain("因为成本不同");
  });

  it("sample: keeps the transaction-cost sentence", () => {
    expect(answer("zh")).toContain("交易费用 2000.00 元：交易性金融资产冲减投资收益");
    expect(answer("en")).toContain("Transaction costs of 2000.00: FVTPL expenses them");
    expect(answer("zh")).not.toContain("没有交易费用");
  });

  // AUDIT-06 (D1154) FA17-4: no dividends, so FVOCI's profit or loss is not "dividends only".
  it.each([
    ["noCostsNoDividends", cases.noCostsNoDividends.inputs],
    ["soldAtOnce", cases.soldAtOnce.inputs],
  ] as const)(
    "%s: says there are no dividends and FVOCI has nothing in profit or loss",
    (_, inputs) => {
      const { fvtpl, profitOrLossDifference: d } = fairValueInvestmentResult(inputs);
      const zh = answer("zh", inputs);
      expect(zh).toContain(
        `本期没有现金股利。交易性金融资产处置收益 ${fvtpl.disposalGain} 元计入投资收益，损益合计 ${fvtpl.profitOrLoss} 元；FVOCI 权益没有计入损益的项目，损益合计 0.00 元；两列损益相差 ${d} 元。`,
      );
      expect(zh).not.toMatch(/两列都计入投资收益|只有股利/u);
      const en = answer("en", inputs);
      expect(en).toContain(
        `There are no cash dividends. FVTPL's disposal gain ${fvtpl.disposalGain} is investment income, profit or loss ${fvtpl.profitOrLoss} in total; FVOCI equity has nothing in profit or loss (0.00); the difference is ${d}.`,
      );
      expect(en).not.toContain("dividends only");
    },
  );
  it("quotes 2000.00, 70000.00, 12000.00, 58000.00, 45000.00 and 13000.00 in both languages", () => {
    for (const text of [answer("zh"), answer("en")]) {
      for (const figure of SAMPLE_FIGURES) expect(text).toContain(figure);
      expect(text).toContain("58000.00 = 45000.00 + 13000.00");
    }
    expect(answer("zh")).toMatch(/^演示解读/u);
  });

  it("the amount right after “OCI transferred” is 13000.00, never 58000.00", () => {
    const zh = [...answer("zh").matchAll(/其他综合收益转入 (\S+) 元/gu)].map((m) => m[1]);
    const en = [...answer("en").matchAll(/OCI transferred (\d\S*\d)/gu)].map((m) => m[1]);
    expect(zh).toEqual(["13000.00"]);
    expect(en).toEqual(["13000.00"]);
  });

  it("case 4: a disposal difference of 0.00 and all 13000.00 transferred from OCI", () => {
    const zh = answer("zh", cases.atCarryingAmount.inputs);
    expect(zh).toContain("处置差额为 0.00 元");
    expect(zh).toContain("其他综合收益转入 13000.00 元");
    const en = answer("en", cases.atCarryingAmount.inputs);
    expect(en).toContain("disposal difference is 0.00");
    expect(en).toContain("OCI transferred 13000.00");
  });

  it("case 1 falls; case 2 explains the different disposal differences; case 5 has no bank line", () => {
    expect(answer("zh", cases.falling.inputs)).toContain("公允价值下跌");
    expect(answer("en", cases.falling.inputs)).toContain("Fair value fell");
    expect(answer("zh")).not.toContain("下跌");
    expect(answer("zh", cases.soldAtOnce.inputs)).toContain("两列处置差额不同，因为成本不同");
    expect(answer("en", cases.soldAtOnce.inputs)).toContain("differ because cost differs");
    expect(answer("zh", fa17Limits.worthless.inputs)).toContain("没有银行存款行");
    expect(answer("en", fa17Limits.worthless.inputs)).toContain(
      "neither disposal entry has a bank line",
    );
    expect(answer("zh")).not.toContain("银行存款行");
  });

  it("sold at once with no transaction costs: the two disposal differences are the same", () => {
    const inputs = { ...cases.soldAtOnce.inputs, transactionCosts: "0.00" };
    const zh = answer("zh", inputs);
    expect(zh).toContain("两列成本相同，处置差额也相同：10000.00 元");
    expect(zh).not.toContain("处置差额不同");
    const en = answer("en", inputs);
    expect(en).toContain("the same disposal difference, 10000.00");
    expect(en).not.toContain("differ because");
  });

  it.each(["0", "0.0", "-0", "-0.00"])("a price of %s has no bank line, like 0.00", (price) => {
    const inputs = { ...fa17Limits.worthless.inputs, disposalPrice: price };
    expect(answer("zh", inputs)).toContain(`出售价款为 ${price} 元，两列处置分录都没有银行存款行`);
    expect(answer("en", inputs)).toContain("neither disposal entry has a bank line");
  });

  it("a negative OCI transfer never reads “+ -”", () => {
    const zh = answer("zh", cases.falling.inputs);
    expect(zh).toContain("-37000.00 = -5000.00 − 32000.00");
    expect(zh).not.toContain("+ -");
  });

  it("adds the principles only in teaching mode", () => {
    const zh = answer("zh", fa17.inputs, true);
    for (const term of [
      "FVOCI 权益是初始确认时不可撤销的指定",
      "权益工具不计提减值",
      "与 FIN-2 债务工具相反：债务工具的累计额转入投资收益",
    ])
      expect(zh).toContain(term);
    expect(answer("en", fa17.inputs, true)).toContain("Accounting principles");
    expect(answer("zh")).not.toContain("会计原理");
    expect(answer("en")).not.toContain("Accounting principles");
  });
});
