// AI-27 (D1104 ③): the `chartAccount` scope's disclosure, matching its whitelist field for field;
// loaded with the lazy panel only. Opening the panel sends nothing; sending does.
export const chartAccountInterpretLabels = {
  zh: {
    summary:
      "打开面板不发送；提交时发送给 AI：科目的代码、名称、类别、报表分组、余额方向与类别默认方向、用途、控制模块、能否手工记账、启用、内置、能否在此编辑、现金流量分类，以及备抵母科目与至多 20 个备抵子科目",
    detail: "你的追问、教学模式与界面语言。版次、余额、分录、公司名称与月结方式不发送。",
  },
  en: {
    summary:
      "Opening the panel sends nothing; Send shares with AI: the account's code, name, category, report group, normal and default side, purpose, control module, whether manual entries are allowed, active, built-in, editable here, cash flow class, its contra parent and up to 20 contra children",
    detail:
      "Your question, the teaching flag and language. The revision, balances, entries, company name and close mode are not sent.",
  },
} as const;
