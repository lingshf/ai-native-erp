import { deferralScheduleState } from "@erp/core/application";
import type {
  DeferralScheduleFacts,
  DeferralScheduleInterpretContext,
} from "@erp/core/application";
import { formatMinor } from "@erp/core/domain";
import type { DemoLanguage } from "./demo-ai-scripts.ts";

type Script = Record<DemoLanguage, { text: string; principles: string }>;
type Facts = DeferralScheduleFacts;
const money = (minor: number) => formatMinor(minor, 2);

const words = {
  zh: {
    intro: "演示解读：这是演示模式的模板，只把这组数字填进来，不是真实分析。",
    kind: {
      prepaid: "预付费用摊销（从预付款项转入费用）",
      deferred: "递延收入确认（从递延收入转入收入）",
    },
    method: { monthly: "按月均摊", daily: "按日摊" },
    head: (s: Facts, kind: string, method: string) =>
      `本计划为${kind}，方法为${method}，期间 ${s.startDate} 至 ${s.endDate}，共 ${s.periodCount} 期。`,
    counts: (s: Facts) =>
      `已过账 ${s.postedCount} 期，曾冲销 ${s.reversedCount} 期，无需过账 ${s.zeroCount} 期。`,
    amounts: (s: Facts) =>
      `总额 ${money(s.totalMinor)}，已过账 ${money(s.postedMinor)}，剩余 ${money(s.remainingMinor)}；首期金额 ${money(s.firstAmountMinor)}，末期金额 ${money(s.lastAmountMinor)}。`,
    state: {
      notStarted: (next: string) => `尚无期间过账，第一个待过账期间为 ${next}。`,
      inProgress: (next: string) => `摊销进行中，下一个待过账期间为 ${next}。`,
      done: "所有期间都已过账：本计划已摊完。",
    },
    principles: {
      monthly:
        "会计原理：配比原则把一笔支付分摊到它所服务的各期。本计划按月均摊，每月金额相同，尾差按最大余数法分配；若改按日摊，各月金额会随当月天数而不同，天数多的月份分得更多。本解读不记账。",
      daily:
        "会计原理：配比原则把一笔支付分摊到它所服务的各期。本计划按日摊，各月金额与当月天数成正比，尾差按最大余数法分配；若改按月均摊，每月金额相同，不随天数变化。本解读不记账。",
    },
  },
  en: {
    intro:
      "Demo interpretation: a demo template with these numbers filled in, not a real analysis. ",
    kind: {
      prepaid: "a prepaid expense amortization (from the prepayment to expense)",
      deferred: "a deferred revenue recognition (from the liability to revenue)",
    },
    method: { monthly: "monthly-even", daily: "daily" },
    head: (s: Facts, kind: string, method: string) =>
      `This schedule is ${kind}, method ${method}, from ${s.startDate} to ${s.endDate} over ${s.periodCount} period(s). `,
    counts: (s: Facts) =>
      `${s.postedCount} period(s) posted, ${s.reversedCount} reversed at least once, ${s.zeroCount} with nothing to post. `,
    amounts: (s: Facts) =>
      `Total ${money(s.totalMinor)}, posted ${money(s.postedMinor)}, remaining ${money(s.remainingMinor)}; first period ${money(s.firstAmountMinor)}, last period ${money(s.lastAmountMinor)}. `,
    state: {
      notStarted: (next: string) => `No period is posted yet; the first to post is ${next}.`,
      inProgress: (next: string) =>
        `Amortization is under way; the next period to post is ${next}.`,
      done: "Every period is posted: the schedule is fully amortized.",
    },
    principles: {
      monthly:
        "Accounting principles: the matching principle spreads one payment over the periods it serves. This schedule is monthly-even: every month gets the same amount, the remainder going by largest remainder; split daily instead, each month would follow its number of days, longer months taking more. This interpretation posts nothing.",
      daily:
        "Accounting principles: the matching principle spreads one payment over the periods it serves. This schedule is daily: each month's amount follows its number of days, the remainder going by largest remainder; split monthly-even instead, every month would take the same amount whatever its length. This interpretation posts nothing.",
    },
  },
};
type Words = (typeof words)[DemoLanguage];

function stateText(schedule: Facts, w: Words): string {
  const state = deferralScheduleState(schedule);
  if (state === "done") return w.state.done;
  return w.state[state](schedule.nextPeriod ?? "");
}

function script(schedule: Facts, w: Words) {
  const text = [
    w.intro,
    w.head(schedule, w.kind[schedule.kind], w.method[schedule.method]),
    w.counts(schedule),
    w.amounts(schedule),
    stateText(schedule, w),
  ];
  return { text: text.join("").trim(), principles: w.principles[schedule.method] };
}

/**
 * FG32-A (§10): the demo interpretation of a schedule in the task's order — kind, method and
 * dates, the period counts, the amounts, then the progress — quoting only the context's figures.
 * An unknown schedule is refused before any model, so it has no answer of its own.
 */
export function demoDeferralSchedule({ schedule }: DeferralScheduleInterpretContext): Script {
  if (!schedule) throw new TypeError("an unknown schedule never reaches the model");
  return { zh: script(schedule, words.zh), en: script(schedule, words.en) };
}
