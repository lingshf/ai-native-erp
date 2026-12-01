// TAX-04 税结算页的文案（税设计 §7），随本页的懒加载 chunk 下载（入口只增加导航 label `shell.taxSettlements`）。
// `label` 经 ./index.ts 引入：直接引 ./labels.ts 会让 rolldown 把 React 与 MessageBar 拆出入口成共享 chunk（#537 评审）。
import { type Language, label } from "./index.ts";

export const taxEn = {
  "tax.title": "Monthly tax settlement",
  "tax.teachingTitle": "Teaching note",
  "tax.teaching":
    "Input tax is the tax paid when buying and can be deducted; output tax is the tax collected when selling and is owed to the tax office. Each month the two are offset: more output means tax is payable, more input is carried forward to later months. Invoices of a month that arrive after its settlement do not change the old settlement; a correction is added for the same tax period. This system uses a neutral teaching tax scheme, not the filing rules of any jurisdiction.",
  "tax.settings": "Settings",
  "tax.settings.settlementAccount": "Settlement account",
  "tax.settings.paymentAccount": "Payment account",
  "tax.settings.save": "Save",
  "tax.settings.saved": "Settings saved.",
  "tax.settings.none":
    "No settings yet. Choose the settlement and payment accounts and save; then settle.",
  "tax.settings.locked": "Settings can change only when nothing is payable or carried forward.",
  "tax.choose": "Choose an account",
  "tax.position": "Position",
  "tax.position.payable": "Payable",
  "tax.position.credit": "Carried forward",
  "tax.reconcile.ok": "All accounts agree",
  "tax.reconcile.diff": "{count} accounts differ",
  "tax.settle": "Settle",
  "tax.preview.period": "Tax period",
  "tax.preview.accountingDate": "Accounting date",
  "tax.preview": "Preview",
  "tax.preview.address": "The tax period in the address is not YYYY-MM; showing {period}.",
  "tax.preview.earlier": "Earlier periods still have unsettled details: {periods}",
  "tax.preview.unchanged": "Nothing new to settle for {period}.",
  "tax.preview.unchangedNext": "Choose another tax period, or post its invoices first.",
  "tax.preview.stale": "The tax period or date changed. Preview again before confirming.",
  "tax.preview.legacy": "Not included (legacy): {count}, {amount}",
  "tax.preview.groups": "Groups",
  "tax.preview.totals":
    "Output {output}  Input {input}  This settlement {amount}  Carried forward used {offset}  Payable after settlement {payable}",
  "tax.account": "Account",
  "tax.dimensions": "Dimensions",
  "tax.details": "Details",
  "tax.debit": "Debit",
  "tax.credit": "Credit",
  "tax.previousPage": "Previous groups",
  "tax.nextPage": "Next groups",
  "tax.confirm": "Confirm settlement",
  "tax.recorded": "{event} recorded.",
  "tax.payment": "Payment",
  "tax.amount": "Amount",
  "tax.pay": "Register payment",
  "tax.history": "History",
  "tax.history.none": "No events yet. Preview and confirm a settlement above.",
  "tax.loadMore": "Load more events",
  "tax.sequence": "No.",
  "tax.kind": "Type",
  "tax.status": "Status",
  "tax.journal": "Journal",
  "tax.kind.statement": "Settlement",
  "tax.kind.payment": "Payment",
  "tax.kind.cancel": "Cancellation",
  "tax.kind.zero": "Zero settlement (no journal)",
  "tax.status.active": "In effect",
  "tax.status.cancelled": "Cancelled by {event}",
  "tax.cancel": "Cancel {event}",
  "tax.cancel.ask": "Cancel {event}? A reversing event is recorded on the date below.",
  "tax.cancel.confirm": "Confirm cancel",
  "tax.cancel.notLatest": "Only the latest event can be cancelled: {latestEventId}",
  "tax.cancel.settingsBoundary": "Events before the last settings change cannot be cancelled.",
  "tax.error.accountMissing": "No settlement settings. Save the settings first.",
  "tax.error.accountInvalid":
    "That account cannot be used here. Choose another account and save again.",
  "tax.error.settingsLocked": "Settings are locked while tax is payable or carried forward.",
  "tax.error.date": "The accounting date is too early. Use {earliestDate} or later.",
  "tax.error.tooLarge": "This period has too many groups ({lineCount}). Contact support.",
  "tax.error.stale": "The ledger changed after the preview. Preview again.",
  "tax.error.paymentExceeds":
    "The payment is more than the payable {payableMinor}. Lower the amount.",
  "tax.error.amount": "Enter a positive amount with at most {scale} decimals.",
};

const taxZh: Record<TaxKey, string> = {
  "tax.title": "月度税结算",
  "tax.teachingTitle": "教学提示",
  "tax.teaching":
    "进项税是买东西时付出、可以抵扣的税，销项税是卖东西时收取、要交给税务机关的税。每月把两者相抵：销项多就要缴税（应缴），进项多就留到以后月份抵扣（留抵）。结算后又来的同月发票不改旧结算，而是追加一张更正，税期不变。本系统用中性教学税制，不代表任何辖区的申报规则。",
  "tax.settings": "设置",
  "tax.settings.settlementAccount": "结算科目",
  "tax.settings.paymentAccount": "支付科目",
  "tax.settings.save": "保存",
  "tax.settings.saved": "设置已保存。",
  "tax.settings.none": "还没有设置。请选择结算科目与支付科目并保存，然后再结算。",
  "tax.settings.locked": "应缴与留抵都为 0 时才能修改设置。",
  "tax.choose": "请选择科目",
  "tax.position": "头寸",
  "tax.position.payable": "应缴",
  "tax.position.credit": "留抵",
  "tax.reconcile.ok": "全部相符",
  "tax.reconcile.diff": "{count} 个科目有差额",
  "tax.settle": "结算",
  "tax.preview.period": "税期",
  "tax.preview.accountingDate": "会计日期",
  "tax.preview": "预览",
  "tax.preview.address": "地址中的税期不是 YYYY-MM，已改为 {period}。",
  "tax.preview.earlier": "更早的税期仍有未结算明细：{periods}",
  "tax.preview.unchanged": "{period} 没有新的明细需要结算。",
  "tax.preview.unchangedNext": "请选择其他税期，或先过账该税期的发票。",
  "tax.preview.stale": "税期或日期已改，请重新预览后再确认。",
  "tax.preview.legacy": "未纳入（旧账）：{count} 条，合计 {amount}",
  "tax.preview.groups": "分组",
  "tax.preview.totals":
    "销项 {output}  进项 {input}  本次 {amount}  冲抵留抵 {offset}  结算后应缴 {payable}",
  "tax.account": "科目",
  "tax.dimensions": "维度",
  "tax.details": "明细数",
  "tax.debit": "借",
  "tax.credit": "贷",
  "tax.previousPage": "上一页分组",
  "tax.nextPage": "下一页分组",
  "tax.confirm": "确认结算",
  "tax.recorded": "已登记 {event}。",
  "tax.payment": "支付",
  "tax.amount": "金额",
  "tax.pay": "登记支付",
  "tax.history": "历史",
  "tax.history.none": "还没有事件。请在上方预览并确认一次结算。",
  "tax.loadMore": "加载更多事件",
  "tax.sequence": "序号",
  "tax.kind": "类型",
  "tax.status": "状态",
  "tax.journal": "凭证",
  "tax.kind.statement": "结算",
  "tax.kind.payment": "支付",
  "tax.kind.cancel": "取消",
  "tax.kind.zero": "零额结算（无凭证）",
  "tax.status.active": "有效",
  "tax.status.cancelled": "已被 {event} 取消",
  "tax.cancel": "取消 {event}",
  "tax.cancel.ask": "取消 {event}？将在下面的会计日期登记一笔冲回事件。",
  "tax.cancel.confirm": "确认取消",
  "tax.cancel.notLatest": "只能取消最后一个事件：{latestEventId}",
  "tax.cancel.settingsBoundary": "最近一次修改设置之前的事件不能取消。",
  "tax.error.accountMissing": "还没有结算设置，请先保存设置。",
  "tax.error.accountInvalid": "该科目不能用于此处，请换一个科目后再保存。",
  "tax.error.settingsLocked": "仍有应缴或留抵时设置被锁定。",
  "tax.error.date": "会计日期太早，请用 {earliestDate} 或之后的日期。",
  "tax.error.tooLarge": "该税期分组过多（{lineCount}），请联系支持人员。",
  "tax.error.stale": "预览之后总账已变化，请重新预览。",
  "tax.error.paymentExceeds": "支付金额超过应缴 {payableMinor}，请调低金额。",
  "tax.error.amount": "请输入正数金额，最多 {scale} 位小数。",
};

export type TaxKey = keyof typeof taxEn;
/** Shared labels this page shows as they are. */
type SharedKey =
  | "master.company"
  | "master.loading"
  | "master.error"
  | "master.retry"
  | "master.cancel";
type Params = Readonly<Record<string, string | number>>;
export type TaxText = (key: TaxKey | SharedKey, params?: Params) => string;

const resources = { zh: taxZh, en: taxEn } as const;
const fill = (text: string, params: Params) =>
  text.replace(/\{([^{}]+)\}/g, (_match, name: string) => String(params[name] ?? `{${name}}`));
const isTaxKey = (key: string): key is TaxKey => key in taxEn;

/** The page's text function: its own keys, else the shared label. */
export function taxText(language: Language): TaxText {
  return (key, params = {}) =>
    isTaxKey(key) ? fill(resources[language][key], params) : label(language, key);
}
