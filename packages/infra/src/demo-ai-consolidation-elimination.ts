import type { ConsolidationEliminationContext } from "@erp/core/application";
import {
  type ConsolidationEliminationAnswerClaims,
  consolidationEliminationAnswerClaims,
} from "@erp/core/contracts/consolidation-elimination";
import type { DemoLanguage } from "./demo-ai-scripts.ts";

type Script = Record<DemoLanguage, { text: string; principles: string }>;
type Figures = Extract<ConsolidationEliminationContext["result"], { status: "ok" }>;
/**
 * What the sentences need beyond the figures: which entries exist and whether there is a
 * non-controlling interest at all.
 */
interface Shape {
  readonly figures: Figures;
  readonly claims: ConsolidationEliminationAnswerClaims;
  readonly wholly: boolean;
  readonly zh: boolean;
}

/** The share of net assets against the cost; the non-controlling interest only when there is one. */
function acquisitionSentence({ figures: f, wholly, zh }: Shape) {
  if (zh)
    return `购买日母公司应享有子公司净资产份额 ${f.shareOfNetAssets} 元，商誉 ${f.goodwill} 元${wholly ? "" : `，少数股东权益 ${f.nciAtAcquisition} 元`}。`;
  return `Share of net assets ${f.shareOfNetAssets}, goodwill ${f.goodwill}${wholly ? "" : `, opening non-controlling interest (NCI) ${f.nciAtAcquisition}`}. `;
}

/** Cost method to equity method: the income share recognised, a loss swaps the first entry's sides. */
function incomeShareClause({ figures: f, zh }: Shape) {
  const loss = f.incomeShare.startsWith("-");
  const magnitude = loss ? f.incomeShare.slice(1) : f.incomeShare;
  if (zh)
    return loss
      ? `子公司亏损，第 1 笔借贷对调，借投资收益、贷长期股权投资 ${magnitude} 元`
      : `确认投资收益 ${magnitude} 元`;
  return loss
    ? `a loss swaps entry 1 (Dr investment income ${magnitude})`
    : `${magnitude} investment income`;
}

/**
 * Cost method to equity method, by the adjusting entries that exist (AUDIT-05, D1152, FA13-6):
 * a dividend is reversed only when one was declared, and with neither entry nothing is adjusted.
 */
function adjustmentSentence(shape: Shape) {
  const { figures: f, claims, zh } = shape;
  const dividendIncome =
    f.costMethodIncome === "0.00" ? "" : ` (${f.costMethodIncome} dividend income)`;
  const cost = zh
    ? `母公司个别报表用成本法，只确认股利收入 ${f.costMethodIncome} 元；`
    : `The parent's books use the cost method${dividendIncome}; `;
  const moves = zh
    ? "底稿先调为权益法，投资才能与子公司权益对上："
    : "the worksheet first moves to the equity method: ";
  const adjusted = zh
    ? `投资调整后为 ${f.adjustedInvestment} 元。`
    : `gives ${f.adjustedInvestment}. `;
  switch (claims.costToEquity) {
    case "both":
      return zh
        ? `${cost}${moves}${incomeShareClause(shape)}，冲回股利 ${f.dividendShare} 元，${adjusted}`
        : `${cost}${moves}${incomeShareClause(shape)}, less the ${f.dividendShare} dividend, ${adjusted}`;
    case "incomeOnly":
      return zh
        ? `${cost}${moves}${incomeShareClause(shape)}；本年未宣告股利，无需冲回，${adjusted}`
        : `${cost}${moves}${incomeShareClause(shape)} ${adjusted.trimEnd()} No dividend was declared, so none is reversed. `;
    case "dividendOnly":
      return zh
        ? `${cost}底稿先调为权益法：应享收益份额为 0，不确认投资收益，冲回股利 ${f.dividendShare} 元，${adjusted}`
        : `${cost}the equity method recognises no investment income on a 0 income share; reversing the ${f.dividendShare} dividend ${adjusted}`;
    case "none":
      return zh
        ? `${cost}成本法与权益法下投资相同，底稿无需调整分录。`
        : `${cost}the investment is the same under both methods, so the worksheet needs no adjusting entry. `;
  }
}

/** The income line the entry has: 投资收益 only when there is an `investmentIncome` line. */
function incomeName({ claims, zh }: Shape) {
  const [zhName, enName] =
    claims.incomeAccount === "investmentIncome"
      ? ["投资收益", "investment income"]
      : ["少数股东损益", "NCI income"];
  return zh ? zhName : enName;
}

/**
 * The income against the distributions, by the lines the entry has (FA13-3; #905 review): the
 * income named by its line, and a loss called a loss, whichever share it falls to.
 */
function incomeEliminationClause(shape: Shape) {
  const { figures: f, claims, zh } = shape;
  const income = incomeName(shape);
  const distributions =
    f.entries
      .find(({ step }) => step === "incomeElimination")
      ?.lines.find(({ account }) => account === "distributions")?.amount ?? "0.00";
  switch (claims.incomeElimination) {
    case "incomeAndDistributions":
      if (claims.incomeLoss)
        return zh
          ? "；子公司亏损与利润分配一并冲减未分配利润。"
          : "; the loss and distributions reduce retained earnings. ";
      return zh
        ? `；${income}与子公司利润分配互相抵销。`
        : `; ${income} offsets the distributions. `;
    case "incomeOnly":
      if (claims.incomeLoss)
        return zh
          ? "；子公司亏损冲减未分配利润，本年没有利润分配可抵销。"
          : "; the loss reduces retained earnings; no distributions to offset. ";
      return zh
        ? `；${income}转入子公司未分配利润，本年没有利润分配可抵销。`
        : `; ${income} goes to retained earnings; there are no distributions to offset. `;
    case "distributionsOnly":
      return zh
        ? `；本年没有投资收益，子公司利润分配 ${distributions} 元冲减未分配利润。`
        : `; with no investment income, the distributions of ${distributions} come out of retained earnings. `;
    case "none":
      return zh ? "。" : ". ";
  }
}

/** The investment against the equity, then the income elimination as it applies. */
function eliminationSentence(shape: Shape) {
  const { figures: f, wholly, zh } = shape;
  if (zh)
    return `再用投资 ${f.adjustedInvestment} 元抵销子公司期末权益 ${f.subsidiaryEndingEquity} 元${wholly ? "" : `，期末少数股东权益 ${f.nciEnding} 元，少数股东损益 ${f.nciIncome} 元`}${incomeEliminationClause(shape)}`;
  return `Eliminating it against ending equity of ${f.subsidiaryEndingEquity}${wholly ? "" : ` leaves NCI ${f.nciEnding} and NCI income ${f.nciIncome}`}${incomeEliminationClause(shape)}`;
}

/** Only when there was an intra-group sale; the unrealized profit only when some is left. */
function intraGroupSentence({ figures: f, zh }: Shape) {
  if (!f.entries.some(({ step }) => step === "intraSales")) return "";
  const unrealized = f.unrealizedProfit !== "0.00";
  if (zh)
    return `内部销售整笔抵销，因为对集团只是商品换了地方${unrealized ? `；子公司期末存货中的未实现利润 ${f.unrealizedProfit} 元是顺流交易，全部由母公司承担` : ""}。`;
  return `The intra-group sale is eliminated in full${unrealized ? `; the ${f.unrealizedProfit} unrealized profit in inventory is downstream, borne in full by the parent` : ""}. `;
}

function incomeSentence({ figures: f, wholly, zh }: Shape) {
  if (zh)
    return `合并净利润 ${f.consolidatedNetIncome} 元${wholly ? "，全部归属于母公司" : `，其中归属于母公司 ${f.attributableToParent} 元`}。`;
  return `Consolidated net income ${f.consolidatedNetIncome}${wholly ? ", all the parent's" : `, ${f.attributableToParent} attributable to the parent`}.`;
}

/** Control and the equity method where it differs; the non-controlling and intra-group parts as they apply. */
function principles({ figures: f, wholly, zh }: Shape) {
  const intra = f.entries.some(({ step }) => step === "intraSales");
  const unrealized = f.unrealizedProfit !== "0.00";
  if (zh)
    return `会计原理：母公司控制子公司，就要把它纳入合并范围。个别报表用成本法；与权益法有差异时，底稿上调为权益法（与 FA-12 相同），再与子公司权益抵销。${wholly ? "" : "少数股东权益是子公司净资产中不属于母公司的部分，少数股东损益是其净利润中的相应部分，都由总额减母公司份额得到。"}${intra ? "集团内部购销对集团不产生收入。" : ""}${unrealized ? "顺流交易的未实现利润在存货售出前不能确认。" : ""}多法人账簿上的合并不在本页。`;
  return `Accounting principles: control means consolidation. Where the cost and equity methods differ, the worksheet moves to the equity method (FA-12) and eliminates it against the subsidiary's equity.${wholly ? "" : " NCI is total less the parent's share."}${intra ? " Intra-group sales earn the group nothing." : ""}${unrealized ? " Downstream unrealized profit waits until the goods are sold." : ""} Multi-entity consolidation is not on this page.`;
}

/**
 * FAMA-31 (D1046): the demo interpretation of the consolidation worksheet, quoting the context's
 * own figures and stating only what they show. An invalid result is refused before the model; here
 * it gets the general text only.
 */
export function demoConsolidationElimination({
  inputs,
  result,
}: Pick<ConsolidationEliminationContext, "inputs" | "result">): Script {
  const figures = result.status === "ok" ? result : undefined;
  // By value: the schema accepts "100", "100.0" and "100.00" alike.
  const wholly = Number(inputs.ownershipPercent) === 100;
  const filled = (shape: Shape) =>
    acquisitionSentence(shape) +
    adjustmentSentence(shape) +
    eliminationSentence(shape) +
    intraGroupSentence(shape) +
    incomeSentence(shape);
  const claims = figures && consolidationEliminationAnswerClaims(figures);
  const zhShape = figures && claims && { figures, claims, wholly, zh: true };
  const enShape = figures && claims && { figures, claims, wholly, zh: false };
  return {
    zh: {
      text: `演示解读：这是演示模式的模板，只把这组数字填进来，不是真实分析。${zhShape ? filled(zhShape) : ""}`,
      principles: zhShape
        ? principles(zhShape)
        : "会计原理：合并工作底稿只抵销集团内部的投资与交易。",
    },
    en: {
      text: `Demo interpretation: a demo template with these numbers filled in, not a real analysis. ${enShape ? filled(enShape) : ""}`.trimEnd(),
      principles: enShape
        ? principles(enShape)
        : "Accounting principles: the worksheet eliminates only the group's internal investment and trade.",
    },
  };
}
