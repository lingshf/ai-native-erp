// AI-29 (D1121 ③): the `dimensionConfig` scope's disclosure, matching its whitelist field for field;
// loaded with the lazy panel only. Opening the panel sends nothing; sending does.
export const dimensionConfigInterpretLabels = {
  zh: {
    summary:
      "打开面板不发送；提交时发送给 AI：这一行配置的类别、编码、启用与生效区间，以及它自己的规则（名称、母维度、科目结构、默认值、派生条件与方式、平衡维度，组合与条件规则各至多 20 条）和至多一个关联科目的代码、名称、类别、用途与启用",
    detail: "你的追问、教学模式与界面语言。版次、余额、凭证与公司名称不发送。",
  },
  en: {
    summary:
      "Opening the panel sends nothing; Send shares with AI: this configuration row's kind, code, active flag and date range, its own rule (name, parent dimension, account structure, defaults, derivation condition and mode, balancing dimension, up to 20 combinations and 20 conditional rules) and at most one related account's code, name, category, purpose and active flag",
    detail:
      "Your question, the teaching flag and language. The revision, balances, vouchers and company name are not sent.",
  },
} as const;
