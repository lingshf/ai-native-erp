import type { FairValueInvestmentContext } from "@erp/core/application";
import { fairValueInvestmentAnswerClaims } from "@erp/core/contracts/fair-value-investment";
import type { DemoLanguage } from "./demo-ai-scripts.ts";

type Script = Record<DemoLanguage, { text: string; principles: string }>;
type Result = FairValueInvestmentContext["result"];

const negative = (amount: string) => amount.startsWith("-");
/** A validated decimal worth zero in any accepted spelling: "0", "0.0", "-0", "0.00". */
const isZero = (amount: string) => /^-?0(?:\.0{1,2})?$/u.test(amount);
/** "a + b", or "a − |b|" when b is negative, so no sum reads "+ -". */
const plus = (a: string, b: string) => (negative(b) ? `${a} − ${b.slice(1)}` : `${a} + ${b}`);

/**
 * Transaction costs: an expense in FVTPL, part of cost in FVOCI equity. With none
 * (`fairValueInvestmentAnswerClaims`, FA17-1) both columns start at the same amount.
 */
function costSentence(language: DemoLanguage, result: Result) {
  const { fvtpl, fvoci } = result;
  const costs = fvtpl.transactionCostExpense;
  if (!fairValueInvestmentAnswerClaims(result).transactionCostsIncurred)
    return language === "zh"
      ? `本例没有交易费用，交易性金融资产不确认费用，两列初始金额相同，都是 ${fvoci.initialAmount} 元。`
      : `There are no transaction costs, so FVTPL expenses nothing and both columns start at ${fvoci.initialAmount}. `;
  if (language === "zh")
    return `交易费用 ${costs} 元：交易性金融资产冲减投资收益，FVOCI 权益计入成本，初始金额 ${fvoci.initialAmount} 元。`;
  return `Transaction costs of ${costs}: FVTPL expenses them in investment income; FVOCI equity adds them to cost, ${fvoci.initialAmount}. `;
}

/** Fair-value changes: profit or loss against OCI; a sale in the period of purchase has none. */
function fairValueSentence(language: DemoLanguage, { fairValueRows, fvtpl, fvoci }: Result) {
  const zh = language === "zh";
  if (fairValueRows === 0 && fvtpl.disposalGain === fvoci.disposalDifference)
    return zh
      ? `买入当期即卖出，没有期末公允价值；没有交易费用，两列成本相同，处置差额也相同：${fvtpl.disposalGain} 元，交易性金融资产计入投资收益，FVOCI 权益计入留存收益。`
      : `Sold in the period of purchase, so no fair value is measured; with no transaction costs both columns have the same cost and the same disposal difference, ${fvtpl.disposalGain}: investment income at FVTPL, retained earnings at FVOCI. `;
  if (fairValueRows === 0)
    return zh
      ? `买入当期即卖出，没有期末公允价值；两列处置差额不同，因为成本不同：交易性金融资产 ${fvtpl.disposalGain} 元按买价算，FVOCI 权益 ${fvoci.disposalDifference} 元按含交易费用的成本算。`
      : `Sold in the period of purchase, so no fair value is measured; the disposal differences differ because cost differs: FVTPL ${fvtpl.disposalGain} against the price paid, FVOCI ${fvoci.disposalDifference} against cost including transaction costs. `;
  const fell = negative(fvtpl.fairValueChangeTotal);
  if (zh)
    return `公允价值${fell ? "下跌" : "变动"}：交易性金融资产累计 ${fvtpl.fairValueChangeTotal} 元${fell ? "减少" : "计入"}当期损益，FVOCI 权益累计 ${fvoci.ociTotal} 元${fell ? "减少" : "计入"}其他综合收益。`;
  return `Fair value ${fell ? "fell" : "changed"}: FVTPL books ${fvtpl.fairValueChangeTotal} in profit or loss, FVOCI equity ${fvoci.ociTotal} in OCI. `;
}

/**
 * Dividends, the disposal and each column's profit or loss. With no dividends
 * (`fairValueInvestmentAnswerClaims`, FA17-4) FVOCI's profit or loss has nothing in it.
 */
function totalSentence(language: DemoLanguage, result: Result) {
  const { fvtpl, fvoci, profitOrLossDifference } = result;
  const none = fairValueInvestmentAnswerClaims(result).dividends === "none";
  if (language === "zh")
    return none
      ? `本期没有现金股利。交易性金融资产处置收益 ${fvtpl.disposalGain} 元计入投资收益，损益合计 ${fvtpl.profitOrLoss} 元；FVOCI 权益没有计入损益的项目，损益合计 ${fvoci.profitOrLoss} 元；两列损益相差 ${profitOrLossDifference} 元。`
      : `现金股利 ${fvtpl.dividendIncome} 元两列都计入投资收益。交易性金融资产处置收益 ${fvtpl.disposalGain} 元计入投资收益，损益合计 ${fvtpl.profitOrLoss} 元；FVOCI 权益损益合计 ${fvoci.profitOrLoss} 元，只有股利；两列损益相差 ${profitOrLossDifference} 元。`;
  return none
    ? `There are no cash dividends. FVTPL's disposal gain ${fvtpl.disposalGain} is investment income, profit or loss ${fvtpl.profitOrLoss} in total; FVOCI equity has nothing in profit or loss (${fvoci.profitOrLoss}); the difference is ${profitOrLossDifference}. `
    : `Dividends of ${fvtpl.dividendIncome} are investment income in both columns. FVTPL's disposal gain ${fvtpl.disposalGain} is investment income, profit or loss ${fvtpl.profitOrLoss} in total; FVOCI equity's profit or loss is ${fvoci.profitOrLoss}, dividends only; the difference is ${profitOrLossDifference}. `;
}

/** The difference is FVOCI's retained-earnings net, split from its own two fields (D1068). */
function retainedSentence(language: DemoLanguage, { fvoci }: Result) {
  const { retainedEarnings: net, disposalDifference: difference, ociTransferred: oci } = fvoci;
  const zh = language === "zh";
  const split = `${net} = ${plus(difference, oci)}`;
  if (isZero(difference))
    return zh
      ? `出售价款等于账面价值，处置差额为 ${difference} 元，计入留存收益合计 ${net} 元全部来自其他综合收益转入 ${oci} 元，不进损益。`
      : `The price equals the carrying amount, so the disposal difference is ${difference}; the retained earnings total ${net} is all OCI transferred ${oci}, never profit or loss.`;
  return zh
    ? `这个差额就是 FVOCI 计入留存收益的净额：${split}，即处置差额 ${difference} 元加其他综合收益转入 ${oci} 元，永远不进损益。`
    : `That difference is FVOCI's net in retained earnings: ${split}, the disposal difference ${difference} plus OCI transferred ${oci}, never profit or loss.`;
}

/** A price of zero: neither disposal entry has a bank line. */
function priceSentence(language: DemoLanguage, price: string) {
  if (!isZero(price)) return "";
  return language === "zh"
    ? `出售价款为 ${price} 元，两列处置分录都没有银行存款行。`
    : ` The price is ${price}, so neither disposal entry has a bank line.`;
}

const principles = {
  zh: "会计原理：FVOCI 权益是初始确认时不可撤销的指定；权益工具不计提减值；与 FIN-2 债务工具相反：债务工具的累计额转入投资收益，权益工具的累计额转入留存收益。留存收益不拆盈余公积与未分配利润（教学简化），本页不记账。",
  en: "Accounting principles: FVOCI equity is an irrevocable designation at initial recognition; equity instruments are not impaired; unlike FIN-2's debt instruments, whose accumulated amount is reclassified to investment income, an equity instrument's goes to retained earnings. Retained earnings are not split into reserves (a teaching simplification), and nothing is posted.",
};

/**
 * FAMA-35 (D1068): the demo interpretation of one equity investment at FVTPL and at FVOCI,
 * quoting the context's own figures. A valid set always calculates, so nothing is refused.
 */
export function demoFairValueInvestment({
  inputs,
  result,
}: Pick<FairValueInvestmentContext, "inputs" | "result">): Script {
  const filled = (language: DemoLanguage) =>
    costSentence(language, result) +
    fairValueSentence(language, result) +
    totalSentence(language, result) +
    retainedSentence(language, result) +
    priceSentence(language, inputs.disposalPrice);
  return {
    zh: {
      text: `演示解读：这是演示模式的模板，只把这组数字填进来，不是真实分析。${filled("zh")}`,
      principles: principles.zh,
    },
    en: {
      text: `Demo interpretation: a demo template with these numbers filled in, not a real analysis. ${filled("en")}`,
      principles: principles.en,
    },
  };
}
