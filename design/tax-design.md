# 月度税结算设计（税的第一块，D710–D724）

- 任务书：[TAX-DES](tasks/TAX-DES-monthly-tax-settlement-design.md)；Sprint：S36（只做设计，开发 S37 及以后，D684）
- 选题：[D687](tasks/S36.md#s36-期间决定)；政策：OQ-05（`design/requirements.md:137`）；缺口：FG-22（`design/project.md:152`）
- 现状引用均以 main `3b6e512` 为准
- 数据：只用虚构数据；不读真实旧账、4173 账套或 `.bak` 文件

## 1 范围

做：
- 按法人、按月，汇总落在进项、销项税科目上的贸易明细，生成结算凭证，把各税科目这一税期的净额转入一个“应交税费—结算”科目；
- 结果为应缴或留抵；留抵按来源税期先进先出结转，可追溯；
- 登记税款支付（借结算科目、贷现金）；
- 结算后又出现的同一税期明细，按 OQ-05 追加更正：保留原税期，用新的会计日期；
- 一个独立页面 `/tax-settlements`：设置、预览与确认、历史与取消、支付、核对。

不做（OQ-05 中另行设计，FEAT.md“不排入本表”保留）：
- 自计税（反向征收）、条件税、预收税、付款折扣对税的影响、付款预提税；
- 法定申报表格式、电子申报、辖区相关科目命名（须用户决定，见 §13 待决）；
- 外币税额（[FX-DES](tasks/FX-DES-foreign-currency-design.md)）；
- 按税码或税率的分解与不可抵扣税的统计（§4 R2 说明原因，列入后续）。

术语：

| 中文 | English | 含义 |
| --- | --- | --- |
| 税期 | tax period | 凭证 `tax_date` 所在的自然月（`YYYY-MM`） |
| 明细 | detail | 一条落在税科目上的贸易凭证行，身份为（凭证 ID，行号） |
| 结算 | settlement | 把一个税期未结算的明细转入结算科目的一次动作，产生一张结算单与一张凭证 |
| 结算单 | settlement statement | 一次结算的不可变记录：税期、明细、分组、金额、凭证 |
| 更正 | correction | 同一税期在已有结算之后追加的结算单 |
| 应缴 | payable | 结算科目的贷方余额 |
| 留抵 | carry-forward credit | 结算科目的借方余额，按来源税期分批 |
| 税款支付 | tax payment | 冲减应缴的付现动作 |
| 头寸事件 | position event | 结算、支付及其取消，按发生顺序排列，决定应缴与留抵 |

## 2 现状

| 事实 | 位置 |
| --- | --- |
| 发票每一行过一条税科目行，带该行维度，不带税码 | `packages/core/src/application/trade-invoice-journal.ts:140-143` |
| 不可抵扣部分进成本（`calc.expense`），不进进项科目 | `trade-invoice-journal.ts:133-139`；FR-T02（`design/requirements.md:39`） |
| 税码有进项、销项科目，普通税码必须有科目 | `packages/infra/migrations/sqlite/009-trade-master.sql:34-50` |
| 进项科目：资产、控制、`TAX`、`otherAssets`；销项科目：负债、控制、`TAX`、`taxLiabilities` | `packages/core/src/domain/trade-master.ts:235-238` |
| 现金科目：资产、一般科目、`cash` 报表组 | `trade-master.ts:225-226` |
| 控制科目只能由登记了该控制模块的适配器过账；手工凭证不能过控制科目 | `packages/core/src/domain/journal-plan-lines.ts:32-34`；`002-master-data.sql:34-36` |
| 适配器：`TRADE` 含 `TAX`；`LEGACY` 含 `TAX` | `packages/core/src/application/posting-adapters.ts:9-10` |
| 只有 `TRADE` 需要期间准入 `trade`、`tax` 两个模块，其余适配器为空 | `packages/core/src/application/journals.ts:90`；检查在 `domain/journals.ts:222-223` |
| 凭证只能记入 `open` 期间；期间状态 `open`/`frozen`/`closed` | `domain/journals.ts:221`；`002-master-data.sql:42` |
| 凭证有 `tax_date`，不可改，无索引 | `008-journal-dates.sql:3-4,8-9` |
| 凭证的来源模块不在 `journal_entries` 上，在 `receipts.result $.module` | `application/journals.ts:295,329`；读法见 `packages/infra/src/storage/trade-reporting-reconciliation.ts:54-57` |
| 凭证行主键（公司，凭证，行号），索引（公司，期间，科目） | `004-journals.sql:43-58` |
| 普通凭证最多 500 行 | `domain/journals.ts:159,215` |
| 贸易的取消与贷项凭证各自带命令的 `taxDate` | `application/trade-action-journal.ts:23,58` |
| 没有任何税结算、税报表或税支付 | 全仓库无 `tax_settle`、`tax_payment` 等表或路由 |

## 3 模型

- 每个法人一个**头寸**：按头寸事件顺序算出的应缴与留抵批次（R9）。
- 每个税期可有多张结算单：第 1 张为原始结算，之后为更正；已取消的不计。
- 每条明细在任一时刻最多被一张有效结算单认领（R3）。
- 设置按版本追加：结算科目、支付用现金科目（R5）。

数据流：

```mermaid
flowchart LR
  J[贸易凭证行<br/>税科目, tax_date∈P] -->|未认领| S[结算预览 P]
  S -->|确认| ST[结算单 + 认领]
  ST --> JE[结算凭证 模块 TAX]
  ST --> E[头寸事件]
  PAY[税款支付] --> E
  E --> POS[应缴 / 留抵批次]
```

## 4 规则表

| 编号 | 规则 | 决定 |
| --- | --- | --- |
| R1 | 税期 = 明细所在凭证 `tax_date` 的年月；结算单与会计期间无一一对应 | D710 |
| R2 | 明细 = 来源模块为 `TRADE`、科目是 `TAX` 控制科目且不是任何版本的结算科目的凭证行。按（科目，维度）分组结算，不按税码：凭证行不带税码（`trade-invoice-journal.ts:140-143`），按税码分要回读单据行并处理取消与贷项，第一块不做 | D710、D711 |
| R3 | 明细身份 =（`entry_id`，`line_no`）；一条明细被有效结算单认领后不再进入任何预览；结算单取消即释放 | D711 |
| R4 | 来源模块为 `LEGACY` 的税科目行不结算，在页面上按税期列为“未纳入”（条数与金额），核对时计入“其他来源”。手工凭证不能过控制科目，所以不会出现手工来源 | D711 |
| R5 | 设置：结算科目须为负债、控制、`TAX`、`taxLiabilities`，且不是任何税码版本的进项或销项科目；支付科目须为现金科目（同 `trade-master.ts:225-226`）。缺设置时预览报 `TAX_SETTLEMENT_ACCOUNT_MISSING`；头寸不为 0 时改设置报 `TAX_SETTLEMENT_SETTINGS_LOCKED`。每个设置版本记下保存时最后一个事件的序号（边界）；每个事件固化当时的结算科目，之后改设置不影响已有事件的归属 | D712 |
| R6 | 结算凭证：每个净额非 0 的（科目，维度）组一行，方向相反，金额等于该组净额；`amount` ≠ 0 时加结算科目一行（维度为空，经现有维度管线补全或报错），金额为合计的相反数，`amount` = 0 时不加。净额为 0 的组不出凭证行，但照样写入分组与明细并认领（R3）。所有组净额都为 0 时不生成凭证（**零额结算单**，只写事件、分组、明细与认领）；否则凭证行数 = 非零组数 +（`amount` ≠ 0 ? 1 : 0），必然为 0 或 ≥ 2，且没有零额行。来源模块 `TAX`，`tax_date` = 税期最后一天，会计日期 ≥ 税期最后一天且所在期间 `open` 并已准入 `tax`（零额结算单同样校验日期，保持规则单一）。凭证超过 500 行报 `TAX_SETTLEMENT_TOO_LARGE` | D713、D720 |
| R7 | 结算单金额 `amount` = 销项净额 − 进项净额（贷方为正）：> 0 为应缴，< 0 为留抵 | D713、D714 |
| R8 | 预览返回指纹（明细集合、设置版本、头寸事件序号）；确认时重算，不一致报 `TAX_SETTLEMENT_STALE`，不写入 | D713 |
| R9 | 头寸：取当前设置边界之后的有效事件（R5、R13 保证边界之前的头寸为 0），按事件序号依次处理。① 结算 `amount` > 0：先按**批次产生顺序**（产生它的事件序号，不按来源税期）先进先出冲抵留抵批次，余下加到应缴。② 结算 `amount` < 0（留抵额 c = −`amount`）：先冲减现有应缴 min(应缴, c)；只有超出部分建一个新批次，来源税期 = 该结算单的税期。③ `amount` = 0：不变。④ 支付冲减应缴。所以应缴与留抵批次不会同时非 0。来源税期只用于显示与追溯：R12 允许乱序结算，较早税期的批次可能产生得较晚，冲抵时排在后面 | D714 |
| R10 | 支付金额 > 0 且 ≤ 当前应缴，否则 `TAX_PAYMENT_EXCEEDS`；凭证借结算科目、贷支付科目，模块 `TAX` | D715 |
| R11 | 重复运行：没有未认领明细时不写入，返回“无变化”；有则生成一张更正结算单，只含这些明细，税期不变，会计日期由用户选（期间已关闭就只能选之后的开放期间） | D716 |
| R12 | 结算 P 时，更早的税期若仍有未认领明细，预览给出提醒并列出税期，不阻止 | D717 |
| R13 | 只能取消最后一个有效头寸事件（结算或支付），否则 `TAX_POSITION_NOT_LATEST` 并返回最后一个事件；该事件序号不大于当前设置的边界（即在最近一次改设置之前）时报 `TAX_POSITION_SETTINGS_BOUNDARY`，避免在旧结算科目上恢复头寸。取消用冲回凭证，会计日期由用户选（规则同 R6，且不早于被取消事件的会计日期，否则 `TAX_SETTLEMENT_DATE`，D780），`tax_date` 同原凭证；零额结算单的取消不生成凭证，只写取消事件并释放认领 | D712、D718 |
| R14 | 结算不是期间关闭的前置条件，期间关闭页不变 | D718 |

例（全部虚构，单位：最小货币单位）：
- 7 月：销项 1,200、进项 800 → 结算单 #1 `amount` = 400，应缴 400；支付 400 → 应缴 0。
- 8 月：销项 300、进项 900 → #2 `amount` = −600，留抵批次（2026-08，600）。
- 9 月：销项 1,000、进项 100 → #3 `amount` = 900：冲抵 8 月批次 600，应缴 300。
- 9 月结算后，一张 8 月 `tax_date` 的采购贷项冲减进项 50 → 8 月更正 #4 `amount` = 50：此时没有留抵批次，应缴 350。
- 取消 #3 被拒（最后一个事件是 #4）；先取消 #4，再取消 #3，应缴回到 0、8 月批次回到 600。

负结算遇到已有应缴（R9 ②），设应缴 400：
- 结算 −200 → 应缴 200，无批次（部分）；
- 结算 −400 → 应缴 0，无批次（刚好）；
- 结算 −600 → 应缴 0，批次（该税期，200）（超额）。

乱序（R9 ①）：应缴 0 时依次结算 2026-09 的 −100（批次甲，事件 5）、迟到的 2026-08 的 −100（批次乙，事件 6），再结算 2026-10 的 150 → 先冲甲 100、再冲乙 50，剩（2026-08，50）。按来源税期排序会先冲乙，结果为（2026-09，50），因此两种规则可被断言区分。

净额为零（R6）：
- 同组：8 月一张发票销项 100，同月取消冲回 −100，同一（科目，维度）组净额 0 → 零额结算单：2 条明细被认领，`amount` = 0，无凭证；重跑 8 月为“无变化”；取消它释放 2 条明细，不生成凭证。
- 跨组：销项组净贷 300、进项组净借 300 → `amount` = 0，凭证 2 行（两组各一行），没有结算科目行。

改设置（R5、R13）：结算科目 A 上结算 400 → 支付 400（头寸 0）→ 改为 B（边界 = 支付事件序号）→ 取消旧支付报 `TAX_POSITION_SETTINGS_BOUNDARY`；新结算与支付落在 B；核对 A、B 各为 0。

## 5 分录

| 动作 | 借 | 贷 | 模块 | `tax_date` |
| --- | --- | --- | --- | --- |
| 结算（每组） | 销项科目（净贷方组） | 进项科目（净借方组） | `TAX` | 税期末日 |
| 结算（合计） | 结算科目（`amount` < 0） | 结算科目（`amount` > 0） | `TAX` | 税期末日 |
| 支付 | 结算科目 | 支付科目 | `TAX` | 会计日期 |
| 取消 | 原凭证的冲回（`operation` = `reverse`） | | `TAX` | 同原凭证 |

适配器：`posting-adapters.ts` 增加 `TAX: ["TAX"]`；`journals.ts:90` 的期间模块从三元表达式改为表（`TRADE` → `trade`、`tax`；`TAX` → `tax`；其余为空）。

## 6 核对（D719）

只读，按当前全部过账，不按日期截止：
- 每个税科目 a：`GL(a) = U(a) + O(a)`。U(a) = a 上未认领的明细之和；O(a) = a 上来源既不是 `TRADE` 也不是 `TAX` 的行之和（目前只有 `LEGACY`）。已认领明细与结算凭证中的对应行逐组相抵，所以不出现在式中。
- 每个结算科目 s：`GL(s)（贷方为正） = Σ 结算科目为 s 的有效结算单 amount − Σ 结算科目为 s 的有效支付 + O(s)`。按每个事件固化的结算科目归集，不按当前设置。
- 差额应为 0；不为 0 时页面列出科目与差额，教学文字说明可能原因（例如有税码把结算科目当成销项科目使用）。
- 头寸自检（对当前结算科目）：`应缴 − Σ 留抵批次 = Σ 边界之后的有效结算单 amount − Σ 边界之后的有效支付`；边界之前的事件在各自科目上合计为 0。

## 7 界面（D721）

入口：导航“总账”组，在“期间关闭”之前加“税结算”（`packages/web/src/App.tsx:237`），懒加载路由 `/tax-settlements`。不改 `TradePeriodAdmission.tsx` 与 `MasterSettings`，因此不依赖 REFAC-44/45。

线框（1440 宽，单列）：

```
税结算                                           [教学提示：进项、销项、留抵]
设置  结算科目 [2170 ▾]  支付科目 [1010 ▾]  [保存]      （头寸不为 0 时禁用并说明）
头寸  应缴 350  |  留抵 0                        核对：全部相符 ✓ / 2 个科目有差额 →
──────────────────────────────────────────────────────────────
结算  税期 [2026-09]  会计日期 [2026-09-30]  [预览]
      提醒：2026-07 仍有 3 条未结算明细
      分组表：科目 | 维度 | 明细数 | 借 | 贷        （首 100 组，可翻页）
      合计：销项 1,000  进项 100  本次 900  冲抵留抵 600  应缴 300
      未纳入（旧账）：2 条，合计 40
      [确认结算]
──────────────────────────────────────────────────────────────
支付  会计日期 [ ]  金额 [ ]  [登记支付]
历史  序号 | 类型 | 税期 | 会计日期 | 金额 | 状态 | 凭证      [取消]（只在最后一个有效事件上）
```

合计行中的“冲抵留抵”与“应缴”已由 [TAX-06](tasks/TAX-06-tax-preview-offset-payable.md) 补齐（D785 的后续）：结算预览返回 `creditOffsetMinor`、`payableAfterMinor`，由结算前后两个 R9 头寸推出（中间值用 `bigint`，指纹与重放不变；只在预览时计算，确认路径不计算，所以预览报溢出时，此前取得的指纹仍照常确认），页面上“应缴”写作“结算后应缴 / Payable after settlement”。TAX-04 初版只显示销项、进项、本次（D785）。

文案键（新文件 `packages/web/src/ui/tax-labels.ts`；导航键加在 `packages/web/src/ui/labels.ts:30,95` 旁）：

| 键 | English | 中文 |
| --- | --- | --- |
| `shell.taxSettlements` | Tax settlement | 税结算 |
| `tax.title` | Monthly tax settlement | 月度税结算 |
| `tax.settings.settlementAccount` / `paymentAccount` | Settlement account / Payment account | 结算科目 / 支付科目 |
| `tax.settings.locked` | Settings can change only when nothing is payable or carried forward. | 应缴与留抵都为 0 时才能修改设置。 |
| `tax.position.payable` / `credit` | Payable / Carried forward | 应缴 / 留抵 |
| `tax.preview.period` / `accountingDate` | Tax period / Accounting date | 税期 / 会计日期 |
| `tax.preview.earlier` | Earlier periods still have unsettled details: {periods} | 更早的税期仍有未结算明细：{periods} |
| `tax.preview.unchanged` | Nothing new to settle for {period}. | {period} 没有新的明细需要结算。 |
| `tax.preview.legacy` | Not included (legacy): {count}, {amount} | 未纳入（旧账）：{count} 条，合计 {amount} |
| `tax.kind.statement` / `correction` / `payment` | Settlement / Correction / Payment | 结算 / 更正 / 支付 |
| `tax.cancel.notLatest` | Only the latest event can be cancelled: {event} | 只能取消最后一个事件：{event} |
| `tax.cancel.settingsBoundary` | Events before the last settings change cannot be cancelled. | 最近一次修改设置之前的事件不能取消。 |
| `tax.kind.zero` | Zero settlement (no journal) | 零额结算（无凭证） |
| `tax.reconcile.ok` / `diff` | All accounts agree / {count} accounts differ | 全部相符 / {count} 个科目有差额 |
| `tax.error.*` | 每个错误码一句，含下一步 | 同左 |
| `tax.teaching` | 见下 | 见下 |

教学文字（教学开关关闭时不显示，沿用 `TeachingTip`，`packages/web/src/Inventory.tsx:96-98`）：“进项税是买东西时付出、可以抵扣的税，销项税是卖东西时收取、要交给税务机关的税。每月把两者相抵：销项多就要缴税（应缴），进项多就留到以后月份抵扣（留抵）。结算后又来的同月发票不改旧结算，而是追加一张更正，税期不变。本系统用中性教学税制，不代表任何辖区的申报规则。”

键盘与主题：
- Tab 顺序按线框从上到下；预览、确认、支付、取消都是按钮，Enter 触发；取消用确认对话框（`packages/web/src/inventory/use-modal-dialog.ts`），Esc 关闭并把焦点还给取消按钮；
- 状态用现有 `Badge`（`packages/web/src/ui/components/index.tsx`）；只有专业红、专业绿两种主题（`packages/web/src/ui/preferences.ts:3`），应缴、留抵不靠颜色区分，文字标明；
- 无设置、无明细、无结果、请求失败分别说明并给出下一步（PG，`design/product-guidelines.md:32`）。

预期 bundle 增长（PROC-11 第 2 项）：
- **首屏（入口 chunk）**：≤ 300 B gzip。估算：`App.tsx` 增加一个懒加载声明、一个 `Route`、一个 `NavLink` 约 12 行，加 `labels.ts` 两个键；参照 D683 的“十余行 +25 B”量级并留出余量。
- **新路由 chunk**：≤ 6 KB gzip。估算：页面与子组件约 400 行 TSX、文案约 40 个中英键（约 5 KB 原文，压缩比约 0.4）。
- **其余已有 chunk**：±0。
- 用 `scripts/measure/bundle-measure.mjs` 的方法实测（本机按 D695 的逐步构建方式）；任何一项超出即停下报 TL，不得事后改预算。

## 8 性能（D722）

依据：
- 热读 p95 ≤ 1 秒；≤ 100 行的预览、确认各 p95 ≤ 2 秒（`design/product-guidelines.md:39-40`）；
- 容量基准为 100 万行 GL（`:41`），沿用 `packages/infra/bench/trade-fixture.ts:9-13`，其中税科目 2150、2160（`:119-120`）。

工作量假设（没有用户数据，为假设）：每月 1,000 条与 10,000 条明细两档；分组数随维度组合而定，按 ≤ 100 组。

| 场景 | 预算 |
| --- | --- |
| T1 结算预览，1,000 条明细、≤ 100 组 | 待实测；记录数字，`budget: null` |
| T2 结算确认，同上 | 待实测；记录数字，`budget: null` |
| T3a 结算预览，10,000 条明细、100 组 | 待实测；记录数字，`budget: null` |
| T3b 结算确认，同上 | 待实测；记录数字，`budget: null` |
| T4 结算页首屏读（头寸、历史首 100 条） | p95 ≤ 1,000 ms（指南 `:39`） |
| T5 核对读 | p95 ≤ 1,000 ms（指南 `:39`） |
| T6 支付预览、确认（2 行凭证），在计时外准备的正应缴基线上 | 各 p95 ≤ 2,000 ms（指南 `:40`） |

为什么有界：
- 明细按 `tax_date` 取，新增索引 `journal_entries(company_id, tax_date)`；行按（公司，凭证，行号）主键读；
- 认领检查按 `tax_detail_claims` 主键；
- 结算凭证行数 ≤ 非零组数 + 1，不随明细数增长；超过 500 即拒绝；
- 重复运行只读未认领明细，不重算已结算的税期；
- 核对按税科目聚合，科目集合很小。

T1–T3b 若实测显示 1,000 条超过 2 秒，由 TL 决定是否把预算定下来，不由设计凭空给阈值。

## 9 迁移草案（D720）

开发时按合并顺序取号（D685），下称 `0NN-tax-settlement.sql`。只有 TAX-02 加迁移。

```sql
CREATE INDEX journal_entries_tax_date ON journal_entries(company_id,tax_date);

CREATE TABLE tax_settlement_settings (
  company_id TEXT NOT NULL REFERENCES ledger_companies(company_id),
  revision INTEGER NOT NULL CHECK(typeof(revision)='integer' AND revision>=1),
  boundary_sequence INTEGER NOT NULL CHECK(typeof(boundary_sequence)='integer' AND boundary_sequence>=0), -- 保存时最后一个事件序号（R5、R13）
  settlement_account TEXT NOT NULL,
  payment_account TEXT NOT NULL,
  recorded_at TEXT NOT NULL,
  PRIMARY KEY(company_id,revision),
  FOREIGN KEY(company_id,settlement_account) REFERENCES accounts(company_id,code),
  FOREIGN KEY(company_id,payment_account) REFERENCES accounts(company_id,code)
);
CREATE TABLE tax_position_events (
  company_id TEXT NOT NULL REFERENCES ledger_companies(company_id),
  sequence INTEGER NOT NULL CHECK(typeof(sequence)='integer' AND sequence>=1),
  event_id TEXT NOT NULL,                        -- TS-000001 / TP-000001 / 取消事件 ID
  kind TEXT NOT NULL CHECK(kind IN ('statement','payment','cancel')),
  cancels TEXT,                                  -- kind='cancel' 时指向被取消的事件
  tax_period TEXT CHECK(tax_period IS NULL OR (length(tax_period)=7 AND tax_period GLOB '[0-9][0-9][0-9][0-9]-[01][0-9]')),
  accounting_date TEXT NOT NULL CHECK(length(accounting_date)=10),
  amount_minor INTEGER NOT NULL CHECK(typeof(amount_minor)='integer'),
  settlement_account TEXT NOT NULL,              -- 事件固化的结算科目（R5、§6）
  journal_id TEXT,                               -- 零额结算单及其取消为空（R6、R13）
  settings_revision INTEGER NOT NULL,
  recorded_at TEXT NOT NULL,
  PRIMARY KEY(company_id,sequence),
  UNIQUE(company_id,event_id),
  UNIQUE(company_id,cancels),                    -- 每个事件最多取消一次
  FOREIGN KEY(company_id,cancels) REFERENCES tax_position_events(company_id,event_id),
  FOREIGN KEY(company_id,journal_id) REFERENCES journal_entries(company_id,id),
  FOREIGN KEY(company_id,settings_revision) REFERENCES tax_settlement_settings(company_id,revision),
  CHECK((kind='statement')=(tax_period IS NOT NULL)),
  CHECK((kind='cancel')=(cancels IS NOT NULL)),
  CHECK(kind!='payment' OR (amount_minor>0 AND journal_id IS NOT NULL)),
  CHECK(journal_id IS NOT NULL OR amount_minor=0)
);
CREATE TABLE tax_statement_lines (                -- 结算单的全部分组（含净额 0 的组）
  company_id TEXT NOT NULL,
  event_id TEXT NOT NULL,
  group_no INTEGER NOT NULL CHECK(typeof(group_no)='integer' AND group_no>=1),
  account TEXT NOT NULL,
  dimensions TEXT NOT NULL CHECK(json_valid(dimensions) AND json_type(dimensions)='object'),
  net_minor INTEGER NOT NULL CHECK(typeof(net_minor)='integer'),
  journal_line_no INTEGER CHECK(journal_line_no IS NULL OR journal_line_no BETWEEN 1 AND 500),
  detail_count INTEGER NOT NULL CHECK(detail_count>=1),
  CHECK((net_minor=0)=(journal_line_no IS NULL)),
  PRIMARY KEY(company_id,event_id,group_no),
  FOREIGN KEY(company_id,event_id) REFERENCES tax_position_events(company_id,event_id)
);
CREATE TABLE tax_statement_details (              -- 不可变证据
  company_id TEXT NOT NULL,
  event_id TEXT NOT NULL,
  entry_id TEXT NOT NULL,
  line_no INTEGER NOT NULL,
  group_no INTEGER NOT NULL,
  net_minor INTEGER NOT NULL,
  PRIMARY KEY(company_id,event_id,entry_id,line_no),
  FOREIGN KEY(company_id,entry_id,line_no) REFERENCES journal_lines(company_id,entry_id,line_no),
  FOREIGN KEY(company_id,event_id,group_no) REFERENCES tax_statement_lines(company_id,event_id,group_no)
);
CREATE TABLE tax_detail_claims (                  -- 当前认领；取消时删除
  company_id TEXT NOT NULL,
  entry_id TEXT NOT NULL,
  line_no INTEGER NOT NULL,
  event_id TEXT NOT NULL,
  PRIMARY KEY(company_id,entry_id,line_no),
  FOREIGN KEY(company_id,event_id,entry_id,line_no)
    REFERENCES tax_statement_details(company_id,event_id,entry_id,line_no)
);
```

触发器：
- `tax_settlement_settings`、`tax_position_events`、`tax_statement_lines`、`tax_statement_details`：禁止 UPDATE 与 DELETE（同 `021-inventory.sql:67-68` 写法）；
- `tax_detail_claims`：禁止 UPDATE；DELETE 只在其结算单已有 `cancel` 事件时允许；
- `tax_position_events` 插入 `cancel` 时，被取消的事件不能是 `cancel`，且取消事件的 `journal_id` 为空当且仅当被取消事件的 `journal_id` 为空。

与现有约束逐条对照：

| 现有约束 | 本草案 |
| --- | --- |
| `journal_lines` 主键（公司，凭证，行号）`004:54` | 明细与认领的外键用同一三元组 |
| `journal_entries` `UNIQUE(company_id,id)` `004:37` | 事件 `journal_id` 外键指向它 |
| `accounts(company_id,code)` 外键写法 `009:48-49` | 设置的两个科目同法 |
| 凭证不可改 `008:8-9` | 新表同样不可改；取消走新事件与冲回凭证 |
| `journal_lines.line_no` ≤ 2000 `004:46`、普通凭证 ≤ 500 行 | `journal_line_no` ≤ 500；分组数不受凭证行数限制（净额 0 的组不出行） |
| 凭证至少两行、不接受零额行 | 零额结算单不生成凭证；`amount` = 0 时不加结算科目行（R6） |

两条升级路径（D657）：
1. 从合并前的实际 base 最新版本紧邻升级到 `0NN`；
2. 从 020 起全链升级（经过 021、022、INV-09 的 023 及其后已合并的迁移）。

取号门禁：TAX-02 须等 INV-09（[#521](https://github.com/lingshf/ai-native-erp/pull/521)，迁移 023）合并后，基于届时的 main 按 D685 取号；不必等整个 INV-B 完成。TAX-01 不受此门禁限制。

每条路径都核对：`journal_entries`、`journal_lines`、`receipts` 行数与逐行哈希不变；新索引 `journal_entries_tax_date` 存在且 `EXPLAIN QUERY PLAN` 显示明细查询使用它；五张新表为空；`PRAGMA foreign_key_check` 与 `integrity_check` 通过。

## 10 验收（TAX-AC）

| 编号 | 验收 | 方法 | 环境 |
| --- | --- | --- | --- |
| TAX-AC-1 | 纯函数：§4 例的五步得到应缴 400→0、留抵（2026-08，600）、应缴 300、应缴 350，取消后回到 0 与（2026-08，600）；应缴 400 时结算 −200 / −400 / −600 分别得到应缴 200 无批次、应缴 0 无批次、应缴 0 与批次 200；§4 乱序例剩（2026-08，50） | 单元测试 | Linux CI |
| TAX-AC-2 | 明细口径：同一税期内 TRADE 发票、贷项、取消冲回的税行都进入；LEGACY 税行不进入、列为“未纳入”；结算凭证自身不进入；其他月 `tax_date` 的行不进入 | 集成测试 | 全平台 |
| TAX-AC-3 | 正常结算（应缴）：凭证分组、方向与 §5 一致，结算科目一行金额为 400；`tax_date` 为税期末日；头寸应缴 400 | 集成测试 | 全平台 |
| TAX-AC-4 | 留抵结转：§4 例 8 月、9 月，批次来源税期 2026-08，冲抵后应缴 300 | 集成测试 | 全平台 |
| TAX-AC-5 | 迟到更正（开放期）：8 月期间仍开放，追加 8 月 `tax_date` 的贷项后重跑 8 月，生成更正结算单，只含新明细，会计日期可选 8 月 | 集成测试 | 全平台 |
| TAX-AC-6 | 迟到更正（关闭期）：8 月期间已关闭，同一操作只能选 9 月及以后的开放日期；更正凭证 `tax_date` = 2026-08-31，会计日期为所选日期 | 集成测试 | 全平台 |
| TAX-AC-7 | 重复运行无变化：没有未认领明细时预览返回“无变化”，确认不写任何表（行数前后相同） | 集成测试 | 全平台 |
| TAX-AC-8 | 缺设置报 `TAX_SETTLEMENT_ACCOUNT_MISSING`；设置的科目类型不符或结算科目被税码使用报 `TAX_SETTLEMENT_ACCOUNT_INVALID`；头寸不为 0 时改设置报 `TAX_SETTLEMENT_SETTINGS_LOCKED` | 集成测试 | 全平台 |
| TAX-AC-9 | 会计日期早于税期末日报 `TAX_SETTLEMENT_DATE`；期间未准入 `tax` 或不是 `open` 时拒绝（现有期间错误）；超过 500 行报 `TAX_SETTLEMENT_TOO_LARGE`；均无写入 | 集成测试 | 全平台 |
| TAX-AC-10 | 指纹：预览后插入一条同税期明细，确认报 `TAX_SETTLEMENT_STALE`，无写入 | 集成测试 | 全平台 |
| TAX-AC-11 | 支付：≤ 应缴成功、凭证借结算科目贷支付科目；超过应缴或应缴为 0 时报 `TAX_PAYMENT_EXCEEDS` | 集成测试 | 全平台 |
| TAX-AC-12 | 取消：非最后事件报 `TAX_POSITION_NOT_LATEST` 并返回最后事件；最后事件取消生成冲回凭证、释放认领，再预览时这些明细重新出现 | 集成测试 | 全平台 |
| TAX-AC-13 | 更早税期提醒：结算 9 月时 7 月仍有未认领明细，预览列出 2026-07，确认仍可执行 | 集成测试 | 全平台 |
| TAX-AC-14 | 核对：TAX-AC-3 至 12 的每一步之后，税科目与结算科目的核对差额为 0，头寸自检成立；人为让一个税码把结算科目当销项科目后，核对列出该科目与差额 | 集成测试 | 全平台 |
| TAX-AC-15 | 期间关闭页、准入页不变；期间关闭不因未结算而被阻止 | 现有测试不变 + 一条集成测试 | 全平台 |
| TAX-AC-16 | 迁移：§9 两条升级路径各一份证据，核对项全部通过（含五张新表为空、新索引存在且明细查询计划使用它）；新表的不可变触发器、认领删除条件与取消事件的凭证一致性触发器生效 | 迁移测试 | Linux CI |
| TAX-AC-17 | HTTP：每个端点的成功与每个错误码各一条，错误响应形状同现有路由 | HTTP 测试 | 全平台 |
| TAX-AC-18 | 界面：zh/en × 红/绿 × 教学开/关，1440 与 390 宽；线框各区可见；空设置、无变化、失败各有说明与下一步；键盘可完成设置→预览→确认→支付→取消，焦点返回正确 | R3 浏览器取证 | Windows（D442 时段） |
| TAX-AC-19 | bundle：首屏 ≤ +300 B、新路由 chunk ≤ 6 KB、其余 ±0（gzip） | bundle 测量 | 本机（D442 时段） |
| TAX-AC-20 | 性能：T4–T6 达到预算；T1–T3b 全部样本成功、统计值有限、`budget: null`，T3a、T3b 分开报告 | bench | Linux CI |
| TAX-AC-21 | 净额为零：§4 同组例生成零额结算单（无凭证、2 条明细被认领），重跑为“无变化”，取消释放认领且不生成凭证；跨组例凭证 2 行、无结算科目行、`amount` = 0；两例核对差额均为 0 | 集成测试 | 全平台 |
| TAX-AC-22 | 改设置边界：§4 改设置例，取消旧支付报 `TAX_POSITION_SETTINGS_BOUNDARY` 且无写入；之后在 B 上结算与支付成功；核对 A、B 差额均为 0 | 集成测试 | 全平台 |

## 11 切片（D723）

| 切片 | 范围 | 依赖 | 写入域 | 加迁移 | 新测试文件 | D442 时段 |
| --- | --- | --- | --- | --- | --- | --- |
| [TAX-01](tasks/TAX-01-tax-settlement-domain.md) | 纯函数：分组与凭证行、头寸与留抵批次、核对式 | 本设计合并 | `packages/core/src/domain/tax-settlement.ts` | 否 | 是 | 否 |
| [TAX-02](tasks/TAX-02-tax-settlement-schema.md) | 迁移、存储读写、适配器 `TAX` 与期间模块表 | 本设计合并；可与 TAX-01 并行 | `packages/infra/migrations/sqlite/0NN-*`、`packages/infra/src/storage/tax-*.ts`、`posting-adapters.ts`、`application/journals.ts:90` | **是（唯一）** | 是 | 否 |
| [TAX-03](tasks/TAX-03-tax-settlement-application.md) | 应用服务、契约、HTTP | TAX-01、TAX-02 | `application/tax-settlement*.ts`、`contracts/tax-settlement.ts`、`infra/src/http/tax-settlement.ts`、注册点 | 否 | 是 | 否 |
| [TAX-04](tasks/TAX-04-tax-settlement-ui.md) | 页面、文案、导航 | TAX-03 | `packages/web/src/TaxSettlement*.tsx`、`ui/tax-labels.ts`、`App.tsx`、`ui/labels.ts` | 否 | 是（e2e） | 是 |
| [TAX-05](tasks/TAX-05-tax-settlement-bench.md) | bench T1–T6 | TAX-03；可与 TAX-04 并行 | `packages/infra/bench/tax.ts`、`.github/workflows/bench.yml` | 否 | 否 | 否 |

## 12 OQ-05 对照（DES-7）

| OQ-05 原句 | 属于月度结算 | 落点 |
| --- | --- | --- |
| 中性教学税制，不作辖区合规承诺 | 是 | §1 不做；教学文字末句；D724 |
| 示范普通税率 12%，须显式选择应税/零税/免税/自计税，缺码不得当免税 | 否（计算器，已实现；自计税另行设计） | — |
| 默认税外价，支持税内价；税基…；按行/税码对称 half-up…；单据模式按最大余数… | 否（计算器） | — |
| 不可抵扣税进对应成本 | 部分：结算不含不可抵扣（它不在进项科目上） | R2；§2；TAX-AC-2 |
| 条件税…；预收税…；付款折扣默认不改间接税… | 否（另行设计） | §1 不做 |
| 付款预提税单独登记，不混间接税 | 边界：本块只处理间接税科目，不收预提税 | §1 不做；R2 |
| 月度税结算按明细身份去重 | 是 | R3；D711；TAX-AC-2、7、12 |
| 更正追加 | 是 | R11；D716；TAX-AC-5、6 |
| 留抵可追 | 是 | R9；D714；TAX-AC-1、4 |
| 关闭期更正保留原税期/新会计日 | 是 | R6、R11；D716；TAX-AC-6 |

## 13 决定（D710–D724）

| 编号 | 决定 | 理由 | 放弃的备选 |
| --- | --- | --- | --- |
| D710 | 结算对象为法人 × 税期（`tax_date` 所在月）；按（税科目，维度）分组，不按税码或税率；税期与会计期间不绑定 | 税科目行就是 GL 中的税额，分组保留维度余额；凭证行没有税码 | 按税码分组（要回读单据行并处理取消、贷项）；按会计期间（与 OQ-05“保留原税期”冲突） |
| D711 | 明细 = 来源 `TRADE`、`TAX` 控制科目（结算科目除外）的凭证行，身份（`entry_id`，`line_no`），由认领表去重；`LEGACY` 行列为“未纳入”，计入核对的其他来源 | 身份不可变且已有主键；旧账的税在旧系统中已处理 | 按单据号去重（贷项与取消会重号）；把 `LEGACY` 纳入（会重复结算旧系统已缴的税） |
| D712 | 新增版本化设置：结算科目（负债、控制 `TAX`、`taxLiabilities`、非税码科目）与支付科目（现金）；头寸不为 0 时锁定；每个版本记边界序号，边界之前的事件不能取消；事件固化结算科目，核对按事件的科目归集 | 控制科目挡住手工凭证；锁定加边界保证旧科目上的头寸不会被取消恢复，单一头寸即可 | 放在税码上（一个法人多税码会有多个结算科目）；按科目分别维护头寸并允许跨边界取消（每个科目各一套应缴、留抵与支付，界面与规则都翻倍） |
| D713 | 结算凭证按 R6；新适配器 `TAX`，期间模块 `tax`；会计日期 ≥ 税期末日；指纹防过期；> 500 行拒绝 | 与贸易凭证同一套过账与准入；不在税期结束前结算 | 复用 `TRADE` 适配器（会要求 `trade` 模块并混淆来源） |
| D714 | 头寸由事件顺序算出（纯函数）：负结算先冲现有应缴，超出部分才建批次；批次按产生顺序先进先出，来源税期只作追溯 | 留抵可追且可单元测试；按产生顺序在乱序结算下仍唯一确定 | 每税期单独余额（无法表达冲抵顺序）；按来源税期排序（迟到结算会改变已发生的冲抵顺序）；负结算一律建批次（应缴与留抵并存） |
| D715 | 税款支付是本模块的新动作，不走贸易付款或业务事件 | 贸易付款要伙伴与未结项；业务事件不能过控制科目 | 经业务事件过账（`TAX` 控制科目会被拒） |
| D716 | 重复运行只处理未认领明细；无则不写；有则生成更正，税期不变，会计日期由用户选 | OQ-05“更正追加、关闭期保留原税期/新会计日” | 冲回原结算后整体重算（改写历史，且关闭期无法冲回） |
| D717 | 更早税期有未结算明细时只提醒 | 税期可以晚结，阻止会卡住当月 | 强制按顺序结算 |
| D718 | 需要 `tax` 模块准入；不作为期间关闭前置；只能取消最后一个有效事件 | 关闭与结算独立，更正可落在后续开放期；只取消最后一个使留抵批次可重算 | 关闭前强制结算（与晚到更正冲突）；任意取消（批次顺序被打乱） |
| D719 | 核对式按 §6，按当前过账，不按日期截止 | 结算凭证日期晚于明细，按日期截止会出现暂时差额 | 按会计日期截止 |
| D720 | 迁移按 §9：一个索引、五张表、不可变触发器、认领表可在取消后删除；分组表保存全部组（含净额 0），凭证行号可空；零额结算单无凭证 | 证据不可变；认领是当前状态；净零明细也要认领，否则会被反复结算 | 在证据表上用可变“有效”标志（要放开 UPDATE）；净零组不认领（每次重跑都会再出现）；为零额结算单造零额凭证行（现有凭证不接受） |
| D721 | 独立懒加载页面 `/tax-settlements`，导航在“总账”组；设置放在本页 | 不碰 REFAC-44/45 的页面；首屏增长小 | 放在期间关闭页（该页 70 行且与关闭职责不同）；放在主数据设置 |
| D722 | 性能按 §8：读与支付按指南，1,000/10,000 条明细的结算待实测 | 指南只覆盖 ≤ 100 行；没有用户月度明细量依据 | 套用 2 秒（无依据） |
| D723 | 五个切片按 §11；只有 TAX-02 加迁移 | 迁移不并行（D685） | 合并为两大片（评审与回退面过大） |
| D724 | 待决（不阻塞中性规则）：辖区相关科目命名与申报表格式（用户）；旧账期初留抵是否导入（TL，与 M2-05 一同定）；按税码分解与不可抵扣统计（PO，列入后续 backlog）。缺省值由协调者 D709 定（[S36](tasks/S36.md#s36-期间决定)） | 超出中性教学税制，或依赖其他任务 | — |

D725–D729 不用。
