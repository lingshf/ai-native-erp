// AI-28 (D1105 §3): the `fxRate` scope's disclosure, matching its whitelist field for field;
// loaded with the lazy panel only. Opening the panel sends nothing; sending does.
export const fxRateInterpretLabels = {
  zh: {
    summary:
      "打开面板不发送；提交时发送给 AI：汇率类型与币种，本币与两种币种的小数位，本行的生效日、版本、汇率与报价单位，每单位汇率，同一生效日更正它的版本（如有）及其汇率与报价单位，上一生效日的版本、汇率与报价单位，涨跌方向，以及 1,000 外币的折合示例",
    detail: "你的追问、教学模式与界面语言。备注、记录时间、其他生效日的版本与公司名称不发送。",
  },
  en: {
    summary:
      "Opening the panel sends nothing; Send shares with AI: the rate type and currency; the accounting currency and both currencies' decimal places; this row's day, version, rate and quotation unit; the rate per unit; the same day's correcting version, if any, with its rate and unit; the previous day's version, rate and unit; the direction of change; and 1,000 units converted as an example",
    detail:
      "Your question, the teaching flag and language. Notes, recorded times, other days' versions and the company's name are not sent.",
  },
} as const;
