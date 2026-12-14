import { bankStatementState } from "@erp/core/application";
import type { BankStatementInterpretContext } from "@erp/core/application";
import type { DemoLanguage } from "./demo-ai-scripts.ts";

type Script = Record<DemoLanguage, { text: string; principles: string }>;
type Context = BankStatementInterpretContext;

const words = {
  zh: {
    intro: "演示解读：这是演示模式的模板，只把这组数字填进来，不是真实分析。",
    status: { open: "未完成", completed: "已完成", voided: "已作废" },
    invalidated: (n: number) => `，其中 ${n} 行的匹配已失效`,
    head: (c: Context, status: string, invalid: string) =>
      `对账单状态为${status}${invalid}。共 ${c.counts.lines} 行，未匹配 ${c.counts.unmatched} 行，多个候选 ${c.counts.ambiguous} 行，争用 ${c.counts.contended} 行。`,
    balances: ({ figures: f }: Context) =>
      `期初余额 ${f.opening}，期末余额 ${f.closing}；存入合计 ${f.deposits}，支出合计 ${f.withdrawals}。`,
    identity: ({ figures: f }: Context) =>
      `调节：账面银行余额 ${f.bEnd}，减去未达的账面项目 ${f.tOut}，加上尚未入账的对账单行 ${f.tAhead}，与期末余额相比，差额为 ${f.difference}。`,
    state: {
      balanced: "差额为零，所有行都已匹配：本对账单已调平。",
      unmatched: (n: number) => `差额为零，但仍有 ${n} 行未匹配。`,
      difference: (d: string) => `差额为 ${d}，不为零：本对账单尚未调平。`,
    },
    principles:
      "会计原理：银行余额调节表解释银行记录与账面记录之间的时间差（B_end − T_out + T_ahead = 期末余额）；扣除时间差后仍有差额，就必须查明并更正。本解读不指出原因，也不记账。",
  },
  en: {
    intro:
      "Demo interpretation: a demo template with these numbers filled in, not a real analysis. ",
    status: { open: "open", completed: "completed", voided: "voided" },
    invalidated: (n: number) => `, and ${n} line(s) have lost their match`,
    head: (c: Context, status: string, invalid: string) =>
      `The statement is ${status}${invalid}. It has ${c.counts.lines} line(s): ${c.counts.unmatched} unmatched, ${c.counts.ambiguous} with several candidates, ${c.counts.contended} contended. `,
    balances: ({ figures: f }: Context) =>
      `Opening balance ${f.opening}, closing balance ${f.closing}; deposits ${f.deposits}, withdrawals ${f.withdrawals}. `,
    identity: ({ figures: f }: Context) =>
      `Reconciliation: the ledger bank balance ${f.bEnd}, minus outstanding ledger items ${f.tOut}, plus statement lines not yet booked ${f.tAhead}, against the closing balance leaves a difference of ${f.difference}. `,
    state: {
      balanced: "The difference is zero and every line is matched: the statement is reconciled.",
      unmatched: (n: number) => `The difference is zero, but ${n} line(s) are still unmatched.`,
      difference: (d: string) =>
        `The difference is ${d}, not zero: the statement does not reconcile yet.`,
    },
    principles:
      "Accounting principles: a bank reconciliation explains the timing differences between the bank's record and the ledger (B_end − T_out + T_ahead = closing balance); a difference left after them must be found and corrected. This interpretation names no cause and posts nothing.",
  },
};

function stateText(context: Context, w: (typeof words)[DemoLanguage]): string {
  const state = bankStatementState(context);
  if (state === "balanced") return w.state.balanced;
  if (state === "unmatched") return w.state.unmatched(context.counts.unmatched);
  return w.state.difference(context.figures.difference);
}

function script(context: Context, w: (typeof words)[DemoLanguage]) {
  const invalid = context.hasInvalidated ? w.invalidated(context.counts.invalidated) : "";
  const text = [
    w.intro,
    w.head(context, w.status[context.status], invalid),
    w.balances(context),
    w.identity(context),
    stateText(context, w),
  ];
  return { text: text.join("").trim(), principles: w.principles };
}

/**
 * FG26-C (§10): the demo interpretation of a bank statement in the task's order — status and lost
 * matches, counts, balances and totals, the reconciliation identity, then the state — quoting only
 * the context's figures and never naming a cause.
 */
export function demoBankStatement(context: Context): Script {
  return { zh: script(context, words.zh), en: script(context, words.en) };
}
