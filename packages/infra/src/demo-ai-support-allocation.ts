import type { SupportAllocationContext } from "@erp/core/application";
import type { DemoLanguage } from "./demo-ai-scripts.ts";

type Script = Record<DemoLanguage, { text: string; principles: string }>;
type Result = SupportAllocationContext["result"];

/** Two-decimal amounts compared exactly, as cents. */
const cents = (amount: string) => BigInt(amount.replace(".", ""));
const percent = (bp: number) => (bp / 100).toFixed(2);
const support = (index: number) => `S${index + 1}`;
const production = (index: number) => `P${index + 1}`;

/** Each method's production totals, then the identity every method keeps. */
function totalsSentence(language: DemoLanguage, result: Result) {
  const zh = language === "zh";
  const list = (totals: readonly string[]) =>
    totals.map((t, k) => (zh ? `${production(k)} ${t} 元` : `${production(k)} ${t}`)).join(zh ? "，" : ", ");
  return zh
    ? `直接分配法：${list(result.direct)}；顺序分配法：${list(result.stepDown.totals)}；交互分配法：${list(result.reciprocal.totals)}。每种方法分给基本生产部门的合计都等于辅助生产费用合计 ${result.costTotal} 元。`
    : `Direct: ${list(result.direct)}. Step-down: ${list(result.stepDown.totals)}. Reciprocal: ${list(result.reciprocal.totals)}. Each method gives production the support costs' total, ${result.costTotal}. `;
}

/** Sameness only from `same`: all three, or each pair that is equal. */
function sameSentence(language: DemoLanguage, { same }: Result) {
  const zh = language === "zh";
  if (same.directStep && same.stepReciprocal)
    return zh ? "三种方法结果相同。" : "All three methods give the same result. ";
  const pairs = [
    [same.directStep, "直接分配法与顺序分配法", "Direct and step-down"],
    [same.stepReciprocal, "顺序分配法与交互分配法", "Step-down and reciprocal"],
    [same.directReciprocal, "直接分配法与交互分配法", "Direct and reciprocal"],
  ] as const;
  return pairs
    .filter(([equal]) => equal)
    .map(([, pairZh, pairEn]) => (zh ? `${pairZh}结果相同。` : `${pairEn} give the same result. `))
    .join("");
}

/** The services each method leaves out: direct only when some exist, step-down by `ignoredBp`. */
function ignoredSentence(language: DemoLanguage, result: Result) {
  const zh = language === "zh";
  const direct = !result.mutualServices
    ? ""
    : zh
      ? "直接分配法忽略了辅助部门之间相互提供的服务。"
      : "The direct method ignores services between support departments. ";
  const stepDown = result.stepDown.ignoredBp
    .map((bp, i) =>
      bp <= 0
        ? ""
        : zh
          ? `顺序分配法中 ${support(i)} 向已分配部门提供的 ${percent(bp)}% 被忽略。`
          : `In the step-down method, ${support(i)}'s ${percent(bp)}% to departments already allocated is ignored. `,
    )
    .join("");
  return direct + stepDown;
}

/** A reciprocal total cost above its cost only as shown, never on the exact value alone. */
function totalCostSentence(language: DemoLanguage, result: Result) {
  const zh = language === "zh";
  return result.reciprocal.totalCosts
    .map((total, i) => {
      const cost = result.services[i]?.cost;
      if (cost === undefined || cents(total) <= cents(cost)) return "";
      return zh
        ? `${support(i)} 的交互后总成本 ${total} 元高于其原始费用 ${cost} 元。`
        : `${support(i)}'s reciprocal total cost ${total} is above its cost ${cost}. `;
    })
    .join("");
}

/** The production departments whose three totals differ most, ties listed, only above 0. */
function spreadSentence(language: DemoLanguage, result: Result) {
  const spreads = result.direct.map((amount, k) => {
    const three = [amount, result.stepDown.totals[k], result.reciprocal.totals[k]].map((t) =>
      cents(t ?? amount),
    );
    const max = three.reduce((a, b) => (b > a ? b : a));
    const min = three.reduce((a, b) => (b < a ? b : a));
    return max - min;
  });
  const widest = spreads.reduce((a, b) => (b > a ? b : a), 0n);
  if (widest <= 0n) return "";
  const names = spreads.flatMap((spread, k) => (spread === widest ? [production(k)] : []));
  const gap = `${widest / 100n}.${String(widest % 100n).padStart(2, "0")}`;
  return language === "zh"
    ? `三种方法差异最大的是 ${names.join("、")}，相差 ${gap} 元。`
    : `The three methods differ most for ${names.join(", ")}, by ${gap}.`;
}

const principles = {
  zh: "会计原理：辅助生产费用要分到基本生产部门。直接分配法只按各辅助部门向基本生产部门的比例分配；顺序分配法按输入的顺序逐个分配，每个部门的待分配额是本身费用加上前面部门分来的金额，它向已分配部门提供的服务不再计入；交互分配法把辅助部门之间的相互服务全部解出来，交互后总成本只供显示，不相加。每次分配都用最大余额法，各方法分给基本生产部门的合计都等于辅助生产费用合计。本页只计算，不记账。",
  en: "Accounting principles: support costs go to production departments. Direct splits each support cost over production only; step-down goes in the input order, each pool being its cost plus what earlier departments gave it, and leaves out its services to departments already allocated; reciprocal solves every service between support departments, its total costs shown but not added. Every split uses the largest remainder, so each method gives production the support costs' total. Nothing is posted.",
};

/**
 * FAMA-42 (D1120): the demo interpretation of MA-17's three methods, quoting only the context's
 * own figures; each sentence of the claim list on its own condition (S58 rule 7).
 */
export function demoSupportAllocation({
  result,
}: Pick<SupportAllocationContext, "result">): Script {
  const filled = (language: DemoLanguage) =>
    totalsSentence(language, result) +
    sameSentence(language, result) +
    ignoredSentence(language, result) +
    totalCostSentence(language, result) +
    spreadSentence(language, result);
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
