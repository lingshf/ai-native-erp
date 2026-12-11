import type { RevenueRecognitionContext } from "@erp/core/application";
import { revenueRecognitionClaims } from "@erp/core/contracts/revenue-recognition";
import type { DemoLanguage } from "./demo-ai-scripts.ts";

type Script = Record<DemoLanguage, { text: string; principles: string }>;
type Result = RevenueRecognitionContext["result"];
type Obligation = Result["obligations"][number];

const isPositive = (amount: string) => /[1-9]/u.test(amount) && !amount.startsWith("-");
const magnitude = (amount: string) => amount.replace(/^-/u, "");
const percent = (bp: number) => (bp / 100).toFixed(2);

/** Assumption S, quoted whenever a balance is named (D1103 ④). */
const assumption = {
  zh: "假设截至期末没有已到期但未收的对价，即客户的无条件付款义务都已付清。",
  en: "Assuming no consideration is due but unpaid at the period end, ",
};

/** Step 4: the allocation, and the discount or the premium only on its own sign. */
function allocationSentence(language: DemoLanguage, result: Result) {
  const zh = language === "zh";
  const shares = result.obligations
    .map(({ index, allocated }) =>
      zh ? `第 ${index} 项 ${allocated} 元` : `#${index} ${allocated}`,
    )
    .join(zh ? "，" : ", ");
  const lead = zh
    ? `交易价格 ${result.transactionPrice} 元按单独售价（合计 ${result.sspTotal} 元）的比例分摊：${shares}。`
    : `Price ${result.transactionPrice} allocated by stand-alone prices (total ${result.sspTotal}): ${shares}. `;
  const gap = magnitude(result.discount);
  const { pricing } = revenueRecognitionClaims(result);
  if (pricing === "discount")
    return `${lead}${zh ? `单独售价合计高出 ${gap} 元，这一折扣按单独售价比例分摊到各项。` : `The ${gap} discount is shared pro rata. `}`;
  if (pricing === "premium")
    return `${lead}${zh ? `交易价格高于单独售价合计 ${gap} 元，同样按单独售价比例分摊。` : `The price exceeds their total by ${gap}, shared pro rata. `}`;
  return lead;
}

/** Step 5 for one obligation: progress is quoted as progress, never as a share of revenue. */
function obligationSentence(language: DemoLanguage, row: Obligation) {
  const zh = language === "zh";
  const full = isPositive(row.recognised) && row.recognised === row.allocated;
  const done = zh ? "，分摊额已全部确认" : ", all of its allocation";
  const tail = full ? done : "";
  if (row.method === "over")
    return zh
      ? `第 ${row.index} 项在某一时段内履约，进度 ${percent(row.progressBp)}%，确认 ${row.recognised} 元${tail}。`
      : `#${row.index} over time, ${percent(row.progressBp)}% done: ${row.recognised}${tail}. `;
  if (!row.satisfied)
    return zh
      ? `第 ${row.index} 项在某一时点履约，尚未履约，确认 0.00 元。`
      : `#${row.index} at a point, not yet satisfied: 0.00. `;
  return zh
    ? `第 ${row.index} 项在某一时点已履约，确认 ${row.recognised} 元${tail}。`
    : `#${row.index} at a point, satisfied: ${row.recognised}${tail}. `;
}

/** The gap, named a balance only under assumption S and only by `gapSide` (D1103 ④). */
function gapSentence(language: DemoLanguage, result: Result) {
  const zh = language === "zh";
  const size = magnitude(result.gap);
  const lead = zh
    ? `累计确认收入 ${result.recognisedTotal} 元，已收对价 ${result.received} 元，差额 ${result.gap} 元。`
    : `Recognised ${result.recognisedTotal}, received ${result.received}, difference ${result.gap}. `;
  if (result.gapSide === "equal")
    return `${lead}${zh ? "已收对价与已确认收入相等。" : "Received and recognised are equal."}`;
  if (result.gapSide === "receivedExceeds")
    return `${lead}${assumption[language]}${zh ? `这 ${size} 元为合同负债。` : `the ${size} is a contract liability.`}`;
  return `${lead}${assumption[language]}${
    zh
      ? `收入超过已收对价 ${size} 元，差额为合同资产或应收账款，取决于收款权是否只随时间流逝而成为无条件。`
      : `the ${size} excess is a contract asset or a receivable, depending on whether the right to consideration is unconditional but for time.`
  }`;
}

const principles = {
  zh: "会计原理：收入确认分五步——识别合同、识别履约义务、确定交易价格、把交易价格按单独售价比例分摊到各项履约义务、在履约时（某一时点，或在某一时段内按进度）确认收入。分摊用最大余额法，各项之和等于交易价格；按进度确认的收入只舍入一次。已收对价与已确认收入的差额只在没有已到期未收的对价时才是合同余额；已到期未收的对价不在本页范围。本页只计算，不记账。",
  en: "Accounting principles: five steps: contract, obligations, price, allocation by stand-alone prices (largest remainder, summing to the price), revenue when satisfied, at a point or over time by progress (rounded once). The difference is a contract balance only if nothing due is unpaid; consideration due but unpaid is out of scope. Nothing is posted.",
};

/**
 * FAMA-41 (D1103): the demo interpretation of FA-21's five steps, quoting only the context's own
 * figures; each sentence of the claim list on its own condition (S57 rule 7).
 */
export function demoRevenueRecognition({
  result,
}: Pick<RevenueRecognitionContext, "result">): Script {
  const filled = (language: DemoLanguage) =>
    allocationSentence(language, result) +
    result.obligations.map((row) => obligationSentence(language, row)).join("") +
    gapSentence(language, result);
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
