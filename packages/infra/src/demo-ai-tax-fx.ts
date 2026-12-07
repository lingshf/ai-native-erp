import type {
  AiInterpretContext,
  FxRevaluationContext,
  TaxStatementContext,
} from "@erp/core/application";
import type { DemoLanguage } from "./demo-ai-scripts.ts";
import { demoFitted } from "./demo-ai-list.ts";

type Text = Record<DemoLanguage, string>;

const lead: Text = {
  zh: "演示解读（由本次发送的数据计算）：",
  en: "Demo interpretation (computed from the data sent): ",
};

function taxText(context: TaxStatementContext): string {
  const { month, currency, outputTax, inputTax, amount, creditOffset, payableAfter } = context;
  const previous = context.previousStatement;
  if (context.language === "zh") {
    const before = previous ? `上一张结算单 ${previous.taxPeriod} 为 ${previous.amount}。` : "";
    return (
      `${lead.zh}${month} 销项税 ${outputTax} 减进项税 ${inputTax}，本期结算额 ${amount} ${currency}；` +
      `抵用以前留抵 ${creditOffset}，抵后应缴 ${payableAfter}。${before}`
    );
  }
  const before = previous
    ? ` The previous statement, ${previous.taxPeriod}, was ${previous.amount}.`
    : "";
  return (
    `${lead.en}for ${month}, output tax ${outputTax} minus input tax ${inputTax} gives ` +
    `${amount} ${currency}; earlier credits of ${creditOffset} are offset, leaving ${payableAfter} ` +
    `payable.${before}`
  );
}

/** `rateE8` is the rate × 10^8 per `factor` units; at least two decimals, e.g. 720000000 → "7.20". */
export function demoRate(rateE8: number): string {
  const whole = Math.trunc(rateE8 / 1e8);
  const fraction = String(rateE8 % 1e8)
    .padStart(8, "0")
    .replace(/0+$/u, "")
    .padEnd(2, "0");
  return `${whole}.${fraction}`;
}

/** The answer limit less the rest of the longest answer, principles included (D990). */
const currenciesRoom: Record<DemoLanguage, number> = { zh: 980, en: 670 };

function currencyLine(context: FxRevaluationContext): string {
  const { language } = context;
  const zh = language === "zh";
  const lines = context.currencies.map(({ currency, factor, rateE8, gain, loss }) => {
    const per = factor === 1 ? "" : ` / ${factor}`;
    return zh
      ? `${currency} 汇率 ${demoRate(rateE8)}${per}，收益 ${gain}，损失 ${loss}`
      : `${currency} at ${demoRate(rateE8)}${per}: gain ${gain}, loss ${loss}`;
  });
  return demoFitted(lines, currenciesRoom[language], zh ? "；" : "; ", language);
}

function fxText(context: FxRevaluationContext): string {
  const { run, objectCount, gain, loss, currency } = context;
  const lines = currencyLine(context);
  if (context.language === "zh") {
    const reversal = run.reversal ? `这是冲销运行，撤销 ${run.reverses} 的重估。` : "";
    return (
      `${lead.zh}${reversal}${run.revaluationDate} 重估 ${objectCount} 个对象，` +
      `收益 ${gain}、损失 ${loss} ${currency}。${lines}。`
    );
  }
  const reversal = run.reversal
    ? `This is a reversal run that cancels the revaluation of ${run.reverses}. `
    : "";
  return (
    `${lead.en}${reversal}The ${run.revaluationDate} revaluation covers ${objectCount} object${objectCount === 1 ? "" : "s"}: ` +
    `gain ${gain}, loss ${loss} ${currency}. ${lines}.`
  );
}

const taxPrinciples: Text = {
  zh: "会计原理：增值税是价外税——销项税减进项税得到应纳税额，进项大于销项时形成留抵，在以后期间抵减应纳税额；税额由税率规则确定，结算只是把当期税额转入应交税费。",
  en: "Accounting principles: VAT is charged on top of the price — output tax minus input tax is the tax due, and an input surplus becomes a credit carried forward to offset later periods; the amounts follow the tax rules, and the settlement only moves the period's tax into tax payable.",
};
const fxPrinciples: Text = {
  zh: "会计原理：外币货币性项目在期末按收盘汇率折算，差额计入汇兑损益；重估差额由汇率和余额确定，冲销运行以相反金额撤销原运行。",
  en: "Accounting principles: foreign-currency monetary items are translated at the closing rate at period end and the difference goes to exchange gains or losses; the difference follows from the rates and balances, and a reversal run undoes the original with opposite amounts.",
};

/** AI-12 (D893, D894): the demo answers for `taxStatement` and `fxRevaluation`; undefined otherwise. */
export function demoTaxFxAnswer(context: AiInterpretContext) {
  if (context.scope === "taxStatement")
    return { text: taxText(context), principles: taxPrinciples[context.language] };
  if (context.scope === "fxRevaluation")
    return { text: fxText(context), principles: fxPrinciples[context.language] };
  return undefined;
}
