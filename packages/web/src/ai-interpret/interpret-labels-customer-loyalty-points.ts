// FAMA-92 (D1347): the `customerLoyaltyPoints` scope's disclosure, matching its whitelist field
// for field. The page's privacy text repeats `summary` and the last sentence of `detail` word for
// word.
export const customerLoyaltyPointsInterpretLabels = {
  zh: {
    summary:
      "发送给 AI：发送合同价款、商品单独售价、授予与兑换的积分、每积分单独售价、预计兑换率与以前期间已确认的积分收入，以及本页计算结果",
    detail:
      "你的追问、教学模式与界面语言；所填 8 项输入原文；服务端重算的结果：积分的单独售价、单独售价之和、分摊至商品与积分的交易价格及其比例、累计与本期确认的积分收入、合同负债期末余额，以及本页可说的结论。不发公司名称、科目余额、凭证、台账数据与样例编号。",
  },
  en: {
    summary:
      "Sent to AI: the contract price, the goods' stand-alone price, the points granted and redeemed, the point value, the expected redemption rate and the points revenue recognised before, and this page's results",
    detail:
      "Your question, the teaching flag and language; the eight inputs as typed; recomputed on the server: the points' stand-alone price, the total stand-alone price, the price allocated to the goods and the points and their ratios, the cumulative and current points revenue and the contract liability at period end; and the conclusions this page may state. No company name, ledger balances, journals, register data or sample id.",
  },
} as const;
