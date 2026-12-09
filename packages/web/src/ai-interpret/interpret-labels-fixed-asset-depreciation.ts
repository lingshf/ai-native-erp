// FAMA-38 (D1086): the `fixedAssetDepreciation` scope's disclosure, matching its whitelist field for field.
export const fixedAssetDepreciationInterpretLabels = {
  zh: {
    summary:
      "发送给 AI：发送你填的四项输入、应计折旧额、三种方法的第 1 年折旧、选中方法逐年表第 1、2 行与末行、首年分录",
    detail:
      "你的追问、教学模式与界面语言；你填的四项输入原文（原值、预计净残值、使用年限与选中方法）；服务端用同一函数重算的结果：选中方法、应计折旧额、三种方法的第 1 年折旧、逐年表行数、选中方法逐年表第 1、2 行与末行、转换年、取到净残值的年份、各年折旧是否全部相等，以及首年分录。不发送完整逐年表，也不发公司名称、科目余额、凭证、台账数据与样例编号。",
  },
  en: {
    summary:
      "Sent to AI: the four inputs you typed, the depreciable amount, each method's year 1, the selected method's rows 1, 2 and the last year, and the first-year entry",
    detail:
      "Your question, the teaching flag and language; the four inputs exactly as typed (cost, residual value, useful life and the selected method); recomputed on the server with the page's own function: the selected method, the depreciable amount, each method's year 1 depreciation, the schedule row count, the selected method's rows 1, 2 and the last year, the switch year, the year the residual value is reached, whether every year's depreciation is equal, and the first-year entry. Not the full schedules, and no company name, ledger balances, journals, register data or sample id.",
  },
} as const;
