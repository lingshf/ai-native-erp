// FAMA-38 (D1086): the `fixedAssetDepreciation` scope's disclosure, matching its whitelist field for field;
// FAMA-40 (D1091): units of production adds its three units and the period's figures.
export const fixedAssetDepreciationInterpretLabels = {
  zh: {
    summary:
      "发送给 AI：发送你填的四项输入（工作量法另加三项工作量）、应计折旧额、三种方法的第 1 年折旧、选中方法逐年表第 1、2 行与末行或工作量法本期数、首年或本期分录",
    detail:
      "你的追问、教学模式与界面语言；你填的四项输入原文（原值、预计净残值、使用年限与选中方法，工作量法另加预计总工作量、以前各期累计工作量与本期工作量）；服务端同一函数重算的：应计折旧额、三种方法的第 1 年折旧、逐年表行数、选中方法逐年表第 1、2 行与末行、转换年、取到净残值的年份、各年是否等额、首年分录；工作量法改发单位工作量折旧额、截至上期与本期累计、本期折旧、期末净值、剩余可折旧额与本期分录。不发送完整逐年表，也不发公司名称、科目余额、凭证、台账与样例编号。",
  },
  en: {
    summary:
      "Sent to AI: the four inputs you typed (plus three units for units of production), the depreciable amount, each method's year 1, the selected method's rows 1, 2 and last (or the period's figures), and the first-year or period entry",
    detail:
      "Your question, teaching flag and language; the four inputs as typed (cost, residual value, useful life, method; plus total, prior and period units for units of production); recomputed on the server: the depreciable amount, each method's year 1, the row count, the selected method's rows 1, 2 and last, the switch year, the year residual value is reached, whether all years are equal, the first-year entry; for units of production instead the rate per unit, accumulated to the prior and this period, the period's depreciation, closing carrying amount, amount still to depreciate and period entry. Not the full schedules, and no company name, balances, journals, register data or sample id.",
  },
} as const;
