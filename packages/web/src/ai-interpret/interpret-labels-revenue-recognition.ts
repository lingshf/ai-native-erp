// FAMA-41 (D1103): the `revenueRecognition` scope's disclosure, matching its whitelist field for
// field. The page's privacy text repeats `summary` and the last sentence of `detail` word for word.
export const revenueRecognitionInterpretLabels = {
  zh: {
    summary:
      "发送给 AI：发送你填的交易价格、各项履约义务的单独售价、履约方式与进度、已收对价和本页计算结果",
    detail:
      "你的追问、教学模式与界面语言；你填的输入原文（交易价格、至多五项履约义务的单独售价、履约方式、是否已履约或累计进度、已收对价）；服务端用同一函数重算的结果：单独售价合计、折扣或溢价、各项的分摊额与累计确认收入、累计确认收入合计、已收对价与已确认收入的差额及其方向，以及“没有已到期未收的对价”这一假设。不发履约义务名称、公司名称、科目余额、凭证、台账数据与样例编号。",
  },
  en: {
    summary:
      "Sent to AI: the transaction price, each obligation's stand-alone price, method and progress, the consideration received and this page's results",
    detail:
      "Your question, the teaching flag and language; the inputs exactly as typed (transaction price; for up to five obligations the stand-alone selling price, the method, whether satisfied or the progress; consideration received); recomputed on the server with the page's own function: the stand-alone total, the discount or premium, each obligation's allocation and revenue recognised to date, the total recognised, the gap between consideration received and revenue recognised with its side, and the assumption that no consideration is due but unpaid. No obligation names, company name, ledger balances, journals, register data or sample id.",
  },
} as const;
