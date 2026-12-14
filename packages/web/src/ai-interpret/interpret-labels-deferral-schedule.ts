// FG32-A (§10): the `deferralSchedule` scope's disclosure, matching its whitelist field for field;
// loaded with the lazy panel only. Opening the panel sends nothing; sending does.
export const deferralScheduleInterpretLabels = {
  zh: {
    summary:
      "打开面板不发送；提交时发送给 AI：计划类型与方法、起止日、期数与已过账/曾冲销/无需过账期数、下一待过账期间，以及总额、已过账、剩余、首期与末期金额",
    detail:
      "你的追问、教学模式与界面语言。计划名称、科目代码与名称、报表分组、来源凭证、计划与凭证编号、公司和来源状态不发送。",
  },
  en: {
    summary:
      "Opening the panel sends nothing; Send shares with AI: the schedule's kind and method, its dates, the period count with posted, reversed and nothing-to-post counts, the next period to post, and the total, posted, remaining, first and last period amounts",
    detail:
      "Your question, the teaching flag and language. The schedule's name, account codes and names, report groups, the source journal, schedule and journal ids, the company and the source status are not sent.",
  },
} as const;
