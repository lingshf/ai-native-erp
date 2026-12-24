// FAMA-95 (D1353): the `gradualSupply` scope's disclosure, matching its whitelist field for field.
// The page's privacy text repeats `summary` and the last sentence of `detail` word for word.
export const gradualSupplyInterpretLabels = {
  zh: {
    summary:
      "发送给 AI：发送年需要量、每日耗用量、储存变动成本率，自制的生产准备成本、单位成本与日产量，外购的订货成本与单价，以及本页计算结果",
    detail:
      "你的追问、教学模式与界面语言；所填 8 项输入原文；服务端重算的结果：自制与外购各自的单位储存变动成本、经济批量、最高库存、平均库存、年批次、存货相关总成本、购置成本与总成本，自制的每批送货天数，以及本页可说的结论。不发公司名称、科目余额、凭证、台账数据与样例编号。",
  },
  en: {
    summary:
      "Sent to AI: the annual demand, daily usage, carrying rate, making's setup cost, unit cost and daily output, buying's order cost and unit price, and this page's results",
    detail:
      "Your question, the teaching flag and language; the eight inputs as typed; recomputed on the server: for making and for buying, carrying cost per unit, economic lot, peak stock, average stock, lots per year, inventory cost, acquisition cost and total cost, making's delivery days per lot, and the conclusions this page may state. No company name, ledger balances, journals, register data or sample id.",
  },
} as const;
