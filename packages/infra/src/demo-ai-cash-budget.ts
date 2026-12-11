import {
  type CashBudgetClaims,
  type CashBudgetContext,
  cashBudgetClaims,
} from "@erp/core/application";
import type { DemoLanguage } from "./demo-ai-scripts.ts";

type Script = Record<DemoLanguage, { text: string; principles: string }>;
type Context = Pick<CashBudgetContext, "input" | "result">;
type Quarter = CashBudgetContext["result"]["quarters"][number];

/** The quarter numbered `n` (1 to 4). */
const quarterOf = ({ result }: Context, n: number) => result.quarters[n - 1] as Quarter;

/** The quarters that borrow, each with its balance before financing and its loan. */
function borrowedSentence(
  language: DemoLanguage,
  context: Context,
  { borrowedIn }: CashBudgetClaims,
) {
  if (borrowedIn.length === 0) return "";
  const zh = language === "zh";
  const each = borrowedIn.map((n) => {
    const { beforeFinancing, borrowed } = quarterOf(context, n);
    return zh
      ? `第 ${n} 季（${beforeFinancing} 元）季初借入 ${borrowed} 元`
      : `Q${n} (${beforeFinancing}) borrows ${borrowed} at the start`;
  });
  const minimum = context.input.minimumCash;
  return zh
    ? `融资前余额低于最低现金余额 ${minimum} 元：${each.join("；")}。`
    : `Below the minimum of ${minimum} before financing: ${each.join("; ")}. `;
}

/** The quarters that repay: principal and interest, and the loans when there are several. */
function repaidSentence(language: DemoLanguage, context: Context, claims: CashBudgetClaims) {
  if (claims.repaidIn.length === 0) return "";
  const zh = language === "zh";
  const each = claims.repaidIn.map((n) => {
    const { repaid, interest, repayments } = quarterOf(context, n);
    const loans = repayments
      .map(({ borrowedIn }) => (zh ? borrowedIn : `Q${borrowedIn}`))
      .join(zh ? "、" : ", ");
    const across = claims.acrossLoans.includes(n);
    if (zh)
      return `第 ${n} 季还本 ${repaid} 元、付息 ${interest} 元${across ? `（来自第 ${loans} 季的多笔借款）` : ""}`;
    return `Q${n} ${repaid} principal + ${interest} interest${across ? ` (from more than one loan: ${loans})` : ""}`;
  });
  return zh
    ? `季末先还最早的借款，利息从借入季算到还款季、首尾都计：${each.join("；")}。`
    : `Repaid at quarter end, earliest loans first, interest counted from the quarter borrowed to the quarter repaid, both included: ${each.join("; ")}. `;
}

/** Year-end cash, then whether the loans are repaid or still owed, from the gate only. */
function yearEndSentence(language: DemoLanguage, { result }: Context, claims: CashBudgetClaims) {
  const zh = language === "zh";
  const none = claims.noBorrowing
    ? zh
      ? "全年无需借款。"
      : "Nothing needs to be borrowed this year. "
    : "";
  const cash = zh
    ? `年末现金 ${result.endingCash} 元。`
    : `Year-end cash is ${result.endingCash}. `;
  const repaid = claims.allRepaid
    ? zh
      ? "借款已全部还清。"
      : "Every loan is repaid by year end. "
    : "";
  if (!claims.owedAtYearEnd) return none + cash + repaid;
  const owed = result.outstanding.map(({ borrowedIn, principal, accruedInterest }) =>
    zh
      ? `第 ${borrowedIn} 季借款 ${principal} 元（利息 ${accruedInterest} 元）`
      : `Q${borrowedIn} loan ${principal} (interest ${accruedInterest})`,
  );
  return (
    none +
    cash +
    (zh
      ? `年末仍有未还本金，应计利息尚未支付、未计入现金：${owed.join("；")}。`
      : `Still owed at year end, its accrued interest not yet paid and not in cash: ${owed.join("; ")}. `)
  );
}

const principles = {
  zh: {
    budget:
      "会计原理：融资前余额 = 期初现金 + 收现 − 付现。低于最低余额时，季初按借款单位的最小整数倍借款；高于时，季末先还最早的借款，取还本付息后仍不低于最低余额的最大整数倍。赊销、赊购按比例当季收付，其余下季结清。",
    accrued: "未还借款的应计利息是负债，还款时才付现。",
    posting: "本页只计算，不记账。",
  },
  en: {
    budget:
      "Accounting principles: balance before financing = opening cash + collections − disbursements. Below the minimum, the smallest multiple of the unit is borrowed at the start; above it, the earliest loans are repaid at the end by the largest multiple that leaves the minimum after interest. Credit sales and purchases are settled partly in the quarter, the rest in the next. ",
    accrued: "Accrued interest on a loan still owed is a liability, paid on repayment. ",
    posting: "Nothing is posted.",
  },
};

/**
 * FAMA-47 (D1136 ⑤): the demo interpretation of MA-19, quoting only the context's own figures and
 * saying each claim only when `cashBudgetClaims` allows it (S60 rule 23), in the S60 order:
 * borrowing, then repayment, then year end.
 */
export function demoCashBudget(context: Context): Script {
  const claims = cashBudgetClaims(context.result);
  const filled = (language: DemoLanguage) =>
    borrowedSentence(language, context, claims) +
    repaidSentence(language, context, claims) +
    yearEndSentence(language, context, claims);
  const principlesFor = (language: DemoLanguage) => {
    const { budget, accrued, posting } = principles[language];
    return budget + (claims.owedAtYearEnd ? accrued : "") + posting;
  };
  return {
    zh: {
      text: `演示解读：这是演示模式的模板，只把这组数字填进来，不是真实分析。${filled("zh")}`,
      principles: principlesFor("zh"),
    },
    en: {
      text: `Demo interpretation: a demo template with these numbers filled in, not a real analysis. ${filled("en")}`,
      principles: principlesFor("en"),
    },
  };
}
