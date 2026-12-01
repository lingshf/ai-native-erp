# FX-06 外币：结算、预收预付、核销、取消与冲销；已实现差额

- Sprint：S37 及以后（[外币设计](../fx-design.md) §6.2–§6.6；[S36 计划](S36.md#s36-期间决定) D684、D776）　依赖：**FX-05 合并**（外币未结项、旁表写入、`journal_line_currency`、确认的 `rate`、`FX_AMOUNT_ZERO`、`FX_RATE_STALE`）　不加迁移　建议分支：`fx-06-fx-settlement-actions`
- 冲突域（逐个列文件）：
  - 修改（热点）：`packages/core/src/application/trade-documents.ts`（`prepareSettlement` `:431-433` 的币种检查、结算确认 `:529-560`、动作确认的旁表写入 `:403-404`；净增 ≤ 80 行，见“可读性”）；
  - 修改：`trade-action-context.ts`（删除 FX-05 守卫 `:177-179` 与 `foreignItemPath` `:206-214`）、`trade-action-advance.ts`（`:38` 放开会计币限制）、`trade-action-settlement.ts`（核销与冲销接入外币份额，`:16`、`:53-76`）、`trade-action-cancel.ts`（外币取消）、`trade-action-journal.ts`（核销的已实现与 U 行；`withoutZeroNetJournals` `:95-98` 的适用顺序）、`trade-settlement-journal.ts`（控制行会计币按份额、已实现与 U 行）、`trade-settlement-allocation.ts`（`:72` 不变，只在注释里说明）；
  - 新增：`packages/core/src/application/trade-settlement-fx.ts`（结算：取汇率、逐项换算、调用 `settlementShares`、旁表写入参数）、`packages/core/src/application/trade-action-fx.ts`（预收预付、核销、取消、冲销的份额与镜像）；
  - 修改（共享单文件）：`packages/core/src/application/fx-errors.ts`（加 `FX_CASH_CURRENCY`）、`packages/core/src/domain/index.ts`（`FxFieldIssue` 加 `cashCurrency`）、`packages/core/src/domain/fx-revaluation.ts`（导出 `:42` 的 `allocate`，供控制行按分段分摊；不改行为）、`packages/core/src/contracts/trade-documents.ts`（结算与动作的 `fx` 只读块、确认的 `rate`）；
  - 新增（仓库端口，见“仓库端口”）：core `packages/core/src/application/trade-fx-settlement-repository.ts`（接口 `FxSettlementRepository` 与行类型）；infra `packages/infra/src/storage/fx-settlement-amounts.ts`（`fxSettlementRepository(db)`，只调用 `fx-amounts.ts` 的写入函数与 `fx-amounts-reads.ts` 的读取函数，另加按来源的读取）；
  - 修改（共享单文件，接线）：core `application/master-data.ts:62`（`MasterDataRepository` 的 extends 列表加 `FxSettlementRepository`，同 FX-05 的 `FxTradeAmountsRepository`）、`application/index.ts`（导出新接口与行类型）；infra `storage/master-data.ts:43`（展开 `...fxSettlementRepository(db)`）；
  - 修改（存储）：`packages/infra/src/storage/fx-rates.ts`（`latestFxSettingsUse` `:207-210` 现在固定返回 `null`，改为真实查询，见“设置的使用日”）；`fx-amounts.ts`、`fx-amounts-reads.ts` 只调用，不改；
  - 修改（网页提示文案，见“网页”）：`packages/web/src/ui/fx-interim-labels.ts:10,15`、`packages/web/src/trade-adjustments/action-currency-gate.ts:14`（注释）；`packages/web/test/fx-interim-display.test.tsx` 中断言提示文字的地方；
  - 新增测试：`packages/infra/test/fx-settlement.test.ts`、`packages/infra/test/fx-actions.test.ts`、`packages/infra/test/fx-reconciliation-settlement.test.ts`、`packages/infra/test/http/fx-settlement.test.ts`；`scripts/test-shard-weights.json` 追加；
  - **不涉及**：重估、迁移 C、`FX` 适配器、`FX_SETTLEMENT_BEFORE_REVALUATION` 与 `FX_REVALUATION_*`（FX-07）；页面录入外币、按币种精度显示（FX-08）；迁移。
- 类型：服务 + 契约 + 仓库端口（读写）　优先级：P2

## 现状（main `5c49d1b`；开工时在 FX-05 合并后的 base 上重核行号）

- 外币未结项上的动作：`trade-action-context.ts:177-179` 只允许贷项，核销、取消、冲销报 `tradeDocumentError(<路径>, "currency")`（FX-05 守卫）。
- 预收预付：`trade-action-advance.ts:38` 要求 `command.currency` = 法人会计币。
- 结算：`prepareSettlement`（`trade-documents.ts:431`）调用私有 `company(repo, code, command.currency)`，非会计币即拒绝；分配时 `trade-settlement-allocation.ts:72` 要求每个未结项的币种 = 命令币种（保留）。
- 核销：`trade-action-settlement.ts:26` 要求来源与目标币种相同（保留）；核销凭证在 `trade-action-journal.ts:95` 去掉净额为 0 的凭证（`withoutZeroNetJournals`）。
- 取消：`trade-action-cancel.ts` 只作用于从未核销过的整项（剩余 = gross），凭证为原凭证的历史冲回（`:54` `historical: true`）。
- 冲销：`trade-action-settlement.ts:53-76` 撤销一次结算付款或一次核销，凭证为原凭证的历史冲回（`:77`），未结项按原回执恢复（`:85-129`）。
- 旁表（FX-04，迁移 026）：`fx_settlement_amounts`（每结算每项一行，含汇率快照，`CHECK(realized = paid − hist)`）、`fx_action_item_amounts`（每动作每项一行，FK 到 `trade_action_items`）、`fx_unrealized_entries`（主键含 `source_kind`、`source_id`、`pl_account`、`dimension_key`，`amount <> 0`）；写入函数 `insertFxSettlementAmounts`、`insertFxActionItemAmounts`、`insertFxUnrealizedEntries`、`insertJournalLineCurrency`、`insertFxItemAmounts`（`packages/infra/src/storage/fx-amounts.ts:95-146`）；读取 `fxItemHeld`、`fxItemConsumed`、`fxItemBalance`、`fxUnrealizedBuckets`、`assertFxItemSources`（`fx-amounts-reads.ts:46-144`）。
- 仓库接线（FX-05）：core 只经仓库接口访问旁表。现有端口只有 `FxTradeAmountsRepository`（`application/trade-fx-amounts.ts:45-48`：`insertFxTradeAmounts`、`fxDocumentAmounts`），由 infra `storage/fx-trade-amounts.ts:91` 实现、`storage/master-data.ts:43` 展开；FX-05 在过账回调里写入（`trade-documents.ts:400-405`），与凭证、未结项、回执同一事务。`fx-amounts-reads.ts` 的读取函数（`fxItemConsumed`、`fxUnrealizedBuckets` 等）以 `db` 为参数，没有暴露给 core；`fxUnrealizedBuckets`（按项、截至日汇总到桶）是汇总读，不能还原某一次结算或动作释放了哪些行。
- 领域（FX-01）：`settlementShares`、`nettingShares`（`packages/core/src/domain/fx-settlement.ts:109,137`）按 D776 的累计舍入式给出 H 份额、逐桶 U 份额与差额；`convertToAccounting`（`domain/fx.ts:81`）。
- 设置（FX-02）：`readEffectiveFxSettings`（`application/fx-settings.ts:63`）缺设置报 `FX_POLICY_MISSING`；`saveFxSettings` 用 `latestFxSettingsUse` 判断 `FX_SETTINGS_BACKDATED`（`:100`），而存储实现目前固定返回 `null`（`infra/src/storage/fx-rates.ts:207-210`，注释写明等 FX-06/07）。
- 现金科目币种：`repo.accountCurrency(company, account)`（FX-02，`account_currencies`）。
- 网页：结算页与调整页发送的命令币种都是法人会计币（`trade-settlements/settlement-storage.ts:19`、`trade-adjustments/action-commands.ts:81`）；FX-05 的发送闸门（`action-currency-gate.ts`）不让网页对外币项发出任何动作请求。

## 设计决定（产品负责人）

### 总则

- 会计币路径一字不改：未结项和命令都是会计币时，不取汇率、不读设置、不写旁表，预览、指纹、回执、凭证与现在逐字节相同。唯一新增的拒绝是会计币命令用了登记为外币的现金科目（§6.3）；登记外币只允许在科目没有凭证行时（`FX_ACCOUNT_IN_USE`），所以不影响任何已有数据的重放。
- 外币份额全部用 FX-01 的纯函数计算（`settlementShares`、`nettingShares`、`convertToAccounting`），应用层不重写舍入；中间值用 `bigint`，写入前经现有安全范围检查。
- 余额方向（§6.2）：借方余额项 = 应收发票、预付（AP 预付款）、应付贷项；贷方余额项 = 应付发票、预收（AR 预收款）、应收贷项。
- 截至口径：A₀、H 已消耗、R₀、U 桶都取业务日（截至该日，§7.4）的值，用 `fxItemConsumed(cutoff)`、`fxUnrealizedBuckets(cutoff)`；外币项缺少来源旁表行报 `FX_ITEM_SOURCE_MISSING`（`assertFxItemSources`，范围含 `itemId`）。

### 预收预付（§6.4）

- 币种 = 会计币或已登记启用的外币（`repo.currency`），否则 `FX_CURRENCY_UNKNOWN`。
- 汇率取预收预付自身业务日的即期（同 FX-05 发票：`invoiceRate` 的取法，缺汇率 `FX_RATE_MISSING`）；H = 换算后的 gross（net = gross、tax = 0），写 `fx_item_amounts`。
- 换算为 0 报 `FX_AMOUNT_ZERO`（`fx_item_amounts.gross_acc_minor > 0`）。
- 确认带 `rate{validFrom, version}`，规则与 FX-05 发票确认相同：新确认比较当前适用版本（`FX_RATE_STALE`），重放比较已存的快照，不重新取汇率。
- 现金行按“现金科目”一节。预收预付不读 `fx_settings`。

### 现金科目（§6.3）

结算与预收预付的现金科目：
- 会计币现金科目：现金行只记会计币，不写原币旁表行；
- 登记为外币的现金科目，且币种 = 命令币种：现金行写 `journal_line_currency`（原币 = 本次现金原币）；
- 登记为其他外币的现金科目报 `FX_CASH_CURRENCY`（新增，`INVALID_INPUT`，`path` `cashAccount`，`params.currency` = 科目币种），无写入。
- 会计币命令用外币现金科目，同样报 `FX_CASH_CURRENCY`（现在没有这条检查；会计币命令的现金科目只要不是外币科目，行为不变）。

### 结算（§6.2）

- 汇率取结算业务日即期，确认带 `rate`，规则同上。
- 每个未结项：P = `convertToAccounting(现金原币)` + `convertToAccounting(折扣原币)`；a = 本次分配的原币（现金 + 折扣）。调用 `settlementShares({ item, appliedMinor: a, paidAccountingMinor: P })` 得 H 份额、逐桶份额、U 份额、已实现与方向。
- 凭证（会计币）：
  - 现金行 = Σ 各项现金会计币；折扣行 = Σ 各项折扣会计币（只发票有折扣，同现在）；
  - 控制行：每项会计币 = H 份额 + U 份额，按该项本次各分段的原币分配额，用 `allocate`（比例分摊，尾差给最大的一段，并列给第一段）拆到各分段控制行；
  - U 行：每个桶一行，记该桶的原科目与维度（D770），方向与当初入账相反：借方余额项的正份额借记该科目，贷方余额项的正份额贷记该科目，负份额相反；
  - 已实现行：每项一行，按 `realizedEffect` 记结算业务日有效的 `fx_settings` 版本（D771）的已实现收益或已实现损失科目；
  - 会计币为 0 的行照现在的规则跳过。整张凭证没有非 0 行时报 `FX_AMOUNT_ZERO`（`params.currency`），无写入。
- 旁表：每项一行 `fx_settlement_amounts`（hist = H 份额、unrealized = U 份额、paid = P（现金会计币 + 折扣会计币，**含折扣**，同 [fx-design §5.2](../fx-design.md) 的列注释“P（含折扣会计币）”）、discount = P 中的折扣会计币部分（单独记录，不从 paid 中扣除）、realized = paid − hist，满足迁移 026 的 `CHECK(realized_acc_minor = paid_acc_minor − hist_acc_minor)`）；每个非 0 桶份额一行 `fx_unrealized_entries`（`source_kind` `settlement`、`amount` = −份额、`effective_date` = 结算业务日）。
- 原币旁表行（`journal_line_currency`）只写在交易行：控制行（原币 = 该分段本次的原币分配额）、折扣行（原币折扣）、外币现金科目的现金行。U 行、已实现行只有会计币，不写。
- 缺 `fx_settings` 时，外币结算预览与确认都报 `FX_POLICY_MISSING`，即使已实现为 0（规则单一，不看金额）。
- 指纹：会计币结算不变；外币结算在现有输入之后追加汇率快照键与所用设置修订号。

### 核销（§6.4，D776）

- 来源（预收预付或贷项）与目标（发票）币种仍须相同（`trade-action-settlement.ts:26`）。外币时调用 `nettingShares({ invoice, offset, appliedMinor: a })`。
- 凭证（会计币）：目标与来源控制行各 = 自己的 H 份额 + U 份额（按各自分段用 `allocate` 拆）；两边各自的 U 桶行同结算；差额行按 `differenceEffect` 记核销业务日有效版本的已实现收益（正，贷记）或已实现损失（负，借记）。
- 旁表：每项一行 `fx_action_item_amounts`（hist、unrealized 为该项份额）；`realized` 只记在目标（发票）那一行，来源行为 0，所以每个动作的 realized 合计 = 差额；逐桶释放写 `fx_unrealized_entries`（`source_kind` `action`、`source_id` = 动作号）。
- 原币旁表行：两条控制行（原币 = a 在各分段的分配额）；U 行与差额行没有。
- `withoutZeroNetJournals` 在加入 FX 行之后再判断；有差额行或 U 行的凭证不会被去掉。会计币部分全为 0 的外币核销照现在去掉凭证，但 `fx_action_item_amounts` 两行照写（值为 0），保证每个外币动作项都有旁表行。
- 缺 `fx_settings` 报 `FX_POLICY_MISSING`（同结算，不看金额）。

### 冲销（§6.4、§6.6）

- 不取汇率、不读设置。冲销凭证仍是原凭证的历史冲回（现在的机制），会计币金额与科目自动镜像，包括原来的已实现与 U 行。
- 原凭证每条 `journal_line_currency` 写一条借贷对调的镜像，指向冲回凭证的对应行。
- 旁表镜像：每个受影响的项一行 `fx_action_item_amounts`，值为原记录取反（原记录来自 `fx_settlement_amounts` 时：hist、unrealized 取反，realized = −(paid − hist) = 原行所存 realized 取反；paid 含折扣，所以有折扣的付款也恰好取反原已实现）；原来源的每条 `fx_unrealized_entries` 取反一条（按来源读取原行，见“仓库端口”，不用桶汇总推算），`source_kind` `action`、`source_id` = 冲销动作号、`effective_date` = 冲销业务日。
- 冲销之后，该项的 H 已消耗可能不再等于 round(H₀ × A₀ ÷ G)（中间有过一次释放与恢复），但累计式下一次仍按 round(H₀ × (A₀ + a) ÷ G) − H 已消耗计算，结清时恰好吃尽 H₀；验收 6 覆盖。
- 冲销业务日与重估的先后（§7.4）在 FX-07 加检查；本片没有重估运行。

### 取消

- 外币未结项的取消仍只适用于从未核销过的整项。凭证是原凭证的历史冲回（现有机制），原币旁表行镜像同冲销。
- 写一行 `fx_action_item_amounts`：hist = H₀、unrealized = 0、realized = 0，使 `fxItemBalance` 归 0。
- 截至取消日 U ≠ 0（只有 FX-07 重估后才可能）时报现有的 `tradeDocumentError("itemId", "reference")`，不写入；测试直接写 `fx_unrealized_entries` 构造。
- 不读汇率、不读设置。

### 设置的使用日（D771）

`latestFxSettingsUse(company)` 返回外币结算与外币核销业务日的最大值（这两种动作按当日有效版本选已实现科目）；冲销、取消、预收预付不读设置，不计入。没有时返回 `null`。重估运行（FX-07）以后再并入同一查询。

### 契约

- 结算预览与回执加可选 `fx`：`rate`（同 FX-05）、`settingsRevision`，以及每项 `itemId`、`histAccMinor`、`unrealizedAccMinor`、`paidAccMinor`（= P，含折扣）、`discountAccMinor`（P 中的折扣部分）、`realizedAccMinor`（= `paidAccMinor` − `histAccMinor`），与 `fx_settlement_amounts` 同值。会计币结算没有这个键。
- 动作预览与回执加可选 `fx`：预收预付 `rate`、`grossAccMinor`；核销 `settingsRevision` 与每项 `itemId`、`histAccMinor`、`unrealizedAccMinor`、`realizedAccMinor`；冲销、取消每项镜像值。会计币动作没有这个键。
- 结算确认与预收预付确认加可选 `rate: { validFrom, version }`（外币必填，会计币不得带）。
- 计划行的可选 `fx`（FX-05 已有）照旧用于交易行。
- 这些都是新增的可选键：会计币请求与响应逐字节不变；外币请求以前全部被拒，所以没有旧外币回执需要兼容。

### 仓库端口

core 新接口 `FxSettlementRepository`（`trade-fx-settlement-repository.ts`），并入 `MasterDataRepository`；infra 实现 `fxSettlementRepository(db)`（`fx-settlement-amounts.ts`）。

- 截至读（结算、核销、取消用）：`fxItemConsumed(company, itemId, cutoff)`、`fxUnrealizedBuckets(company, itemId, cutoff)` 直接委托 `fx-amounts-reads.ts` 的同名函数；`assertFxItemSources(company, cutoff, itemIds)` 带截至日，逐项委托：按 `itemIds` 的顺序对每项调用现有 `fxItemsMissingSource(db, company, cutoff, { itemId })`，合并缺失的项号，非空时抛一次 `FX_ITEM_SOURCE_MISSING`，`params` 格式同现有 `assertFxItemSources`（`itemIds` 取前 20 个以逗号连接，`count` 为总数）。调用次数 = 本次命令的外币项数，受现有结算项数上限约束；不改现有函数。
- 按来源读（冲销、取消的镜像用）：
  - `fxSettlementRows(company, settlementId)`：该结算付款的 `fx_settlement_amounts` 各项行（主键前缀）；
  - `fxActionItemRows(company, actionId)`：该动作的 `fx_action_item_amounts` 各项行（主键前缀）；
  - `fxUnrealizedBySource(company, itemIds, sourceKind, sourceId)`：这些项上该来源写入的 `fx_unrealized_entries` 原行（按 `company_id, item_id` 主键前缀，再按 `source_kind`、`source_id` 过滤）；
  - `fxJournalLineCurrency(company, entryId)`：原凭证的 `journal_line_currency` 行（主键前缀）。
  镜像只用这些原行取反，不从 `fxUnrealizedBuckets` 的汇总推算（汇总里混有原来源之后的其他释放与重估）。
- 写入：`insertFxSettlementRows(company, rows)`（`fx_settlement_amounts` → `fx_unrealized_entries` → `journal_line_currency`）、`insertFxActionRows(company, rows)`（`fx_action_item_amounts` → `fx_unrealized_entries` → `journal_line_currency`），按外键顺序调用 FX-04 写入函数。预收预付沿用 FX-05 的 `insertFxTradeAmounts`（`document` 为 `null`，同贷项）。
- 原子性：所有写入在过账回调内调用，与凭证、未结项变更、回执同一事务（同 FX-05 `trade-documents.ts:400-405`）；任何一步失败整体回滚。

### 网页（FX-08 之前）

网页在 FX-08 前不知道外币精度，不能正确显示核销等动作的外币预览金额，所以 FX-05 的调整页守卫与发送闸门**全部保留**，服务端放开只经 HTTP 可用。提示文案改为一句话说明网页的放开时间：“外币单据的核销、取消、冲销与网页开具贷项在 FX-08 后可用。”/“Apply, cancel, reverse and browser credits on foreign-currency documents are available after FX-08.”，`role="status"` 不变。只改 `fx-interim-labels.ts` 两行与断言这两句的测试，不改闸门逻辑。结算页与调整页发送的命令币种是会计币，服务端仍会拒绝其中的外币项（`trade-settlement-allocation.ts:72`、`trade-action-settlement.ts:26`）。

## 用户可见变化

- HTTP 可以对外币未结项结算（含折扣）、录入外币预收预付、核销、取消、冲销；结算与核销产生已实现汇兑损益，并按桶冲回 U。
- 外币结算或核销前须保存 `fx_settings`；之后保存的设置修订，生效日须晚于最后一次外币结算或核销的业务日。
- 页面不变，只改调整页提示的一句话（FX-08 才在页面上提供这些动作）。

## 范围

1. 删除 FX-05 守卫；放开预收预付与结算的会计币限制。
2. 预收预付、结算的汇率、确认的 `rate`、指纹。
3. 结算、核销的份额、凭证、旁表与原币旁表行。
4. 冲销、取消的镜像。
5. 现金科目规则与 `FX_CASH_CURRENCY`。
6. `latestFxSettingsUse`。
7. 契约 `fx` 块；网页提示文案。
8. 仓库端口 `FxSettlementRepository`：截至读、按来源读、原子写入，及 core / infra 接线。

## 入口参数与异常

| 入口 | 新增或改变的拒绝 | 写入 |
| --- | --- | --- |
| 预收预付预览、确认 | `FX_CURRENCY_UNKNOWN`；`FX_RATE_MISSING`；`FX_RATE_STALE`（新确认）；`FX_AMOUNT_ZERO`；`FX_CASH_CURRENCY`；`rate` 缺失（外币）或多余（会计币）400 | 无 |
| 结算预览、确认 | `FX_RATE_MISSING`；`FX_RATE_STALE`（新确认）；`FX_POLICY_MISSING`；`FX_CASH_CURRENCY`；`FX_ITEM_SOURCE_MISSING`；`FX_AMOUNT_ZERO`（凭证全 0）；`rate` 400 同上 | 无 |
| 核销 | `FX_POLICY_MISSING`；`FX_ITEM_SOURCE_MISSING`；币种不同仍为现有 `currency` | 无 |
| 取消 | 截至当日 U ≠ 0：`tradeDocumentError("itemId","reference")` | 无 |
| 冲销 | 无新增 | — |
| 保存 `fx_settings` | 生效日不晚于最后一次外币结算或核销：`FX_SETTINGS_BACKDATED` | 无 |

## 不在范围

- 重估、`FX_SETTLEMENT_BEFORE_REVALUATION`、取消重估、U 的 GL 一致性（U 由重估产生，FX-07 证明）；本片涉及 U 的用例直接写入 `fx_unrealized_entries` 与配套的会计币凭证构造夹具。
- 页面上的外币结算与动作、按币种精度显示（FX-08）；报告币（FX-09）。

## 验收标准

设置：会计币 EUR；`fx_settings` 版本 1 的已实现收益 6511、已实现损失 6521、未实现收益 6611、未实现损失 6621（科目号虚构），例 7b 另有版本 2（已实现收益 6512、已实现损失 6522、未实现 6612、6622，`effective_from` 8-15）。U 夹具：直接写 `fx_unrealized_entries`（`source_kind` `revaluation`）与一张借贷对应的会计币凭证（控制科目 ↔ 桶科目），使子账与 GL 在用例开始时一致。

| 编号 | 验收 | 证据类型 | 平台 / 环境 | 来源 |
| --- | --- | --- | --- | --- |
| 1 | 部分结算（§6.2 例 3）：两次收款的凭证逐行（科目、借贷、金额）：第一次 借 现金 37200、借 6611 800，贷 应收 36800、贷 6511 1200；第二次 P 57000、H 份额 54000、已实现 3000、冲回 U 3000（夹具在两次之间把桶调到 3000，即例中的增量 1800）；`fx_settlement_amounts`、`fx_unrealized_entries` 的行与值；结清后 H、U、会计币余额均为 0。例 3 应付镜像付款借记 6521 1200 | 集成测试 | 全平台 | FX-AC-7 |
| 2 | 核销（§6.4）：例 4 贷 6511 1000 及其应付镜像借 6521 1000；例 5、例 6 逐行断言科目、借贷、金额与核销后余额（发票剩余 H 45000、U 2500；预收、预付全 0）；贷项核销到已有 U 的原发票：已实现 0、冲 U 400、剩余账面 73600；D776 舍入例：先收 0.95 USD，再以贷项 0.05 USD 结清，凭证 借 贷项 5、贷 应收 4、贷 6511 1 且平衡，结清后发票 H 0。`fx_action_item_amounts` 的 realized 只在目标行 | 集成测试 | 全平台 | FX-AC-8 |
| 3 | 例 7a、7b（§6.6）：每行实际科目（6611、6621、6612）与借贷；收款后各桶余额与 6611、6612、6621 的 GL 余额一致；例 7b 的 9-10 收款已实现 2400 记版本 2 的 6512（收款日有效版本），所用修订号出现在回执 `settingsRevision` | 集成测试 | 全平台 | FX-AC-8、D770、D771 |
| 4 | 冲销与取消：例 5 的核销冲销后，各桶、H、剩余恢复到核销前，凭证为原凭证借贷对调，`journal_line_currency` 镜像，`fx_unrealized_entries` 有取反行（`source_id` = 冲销动作号）；例 7a 收款冲销后桶恢复 6611 = 2000、6621 = −1000；结算付款冲销后 `fx_action_item_amounts` = 原 `fx_settlement_amounts` 取反（realized = −(paid − hist)）。有折扣的付款冲销（验收 8 的折扣收款）：`fx_action_item_amounts` 恰为 hist −92000、unrealized 0、realized −1000（= 原行 realized 1000 取反）；凭证为 借 应收 92000、借 6511 1000，贷 现金 91140、贷 折扣 1860；冲销后发票剩余 1,000.00 USD、H 92000。按来源镜像：原结算之后同一桶又被另一笔结算释放过时，冲销只取反原来源的 `fx_unrealized_entries` 行（逐行断言），不受后来那笔影响。取消一张从未核销的 USD 预收：`fx_item_amounts` 余额归 0、凭证镜像；构造截至当日 U ≠ 0 时报 `reference`、无写入 | 集成测试 | 全平台 | FX-AC-8、§6.4 |
| 5 | 预收预付：USD 预收 500.00、即期 0.92：`fx_item_amounts` H 46000；预收控制行带 `journal_line_currency`；现金行：会计币现金科目无原币行，USD 现金科目有原币行，JPY 现金科目报 `FX_CASH_CURRENCY`（`params.currency` = `JPY`）、无写入；会计币预收用 USD 现金科目同样报错。汇率过期、重放规则同 FX-05 验收 4（a）–（d），各一条 | 集成测试 | 全平台 | §6.3、§6.4、FX-AC-9 |
| 6 | 冲销后的累计式：发票 1.00 USD、0.901（H₀ 90）；收 0.95 后冲销，再收 0.95、再以 0.05 结清：每步 H 份额按累计式，结清时累计 H = 90、余额 0 | 集成测试 | 全平台 | D776 |
| 7 | 缺设置与回插：没有 `fx_settings` 时外币结算预览、确认与外币核销报 `FX_POLICY_MISSING`（含已实现为 0 的同汇率例），无写入；预收预付、冲销、取消不受影响。7-20 外币结算后，保存 `effective_from` 7-20 的修订报 `FX_SETTINGS_BACKDATED`，7-21 成功；只有会计币结算时 `latestFxSettingsUse` 仍为 `null` | 集成测试 | 全平台 | FX-AC-10、D771 |
| 8 | 原币旁表行集合（按凭证行号精确断言）：结算 = {各分段控制行、折扣行（有折扣时）、现金行（仅外币现金科目）}；核销 = {两边控制行}；U 行与已实现行没有；会计币为 0 而跳过的行没有。折扣：USD 发票 1,000.00（发票汇率 0.92，H₀ 92000，无 U）收 980.00、折扣 20.00，收款日即期 0.93：P = 91140 + 1860 = 93000；`fx_settlement_amounts` 恰为 hist 92000、unrealized 0、paid 93000、discount 1860、realized 1000（满足 026 的 CHECK）；回执 `fx` 同值（`paidAccMinor` 93000、`discountAccMinor` 1860）；凭证 借 现金 91140、借 折扣 1860，贷 应收 92000、贷 6511 1000 | 集成测试 | 全平台 | FX-AC-16、§6.2 折扣 |
| 9 | 零与分段：（a）结算 0.01 USD、汇率 0.1、该项 H 份额 0、无 U：凭证全 0，报 `FX_AMOUNT_ZERO`，无写入；（b）P = 0 但 H 份额 > 0：照常过账，已实现为损失（借方余额项）；（c）两分段发票的控制行按 `allocate` 拆分，尾差给较大的一段，合计 = H 份额 + U 份额；（d）原子性：用让 `insertFxSettlementRows`、`insertFxActionRows` 抛错的仓库替身，结算与核销确认失败后凭证、未结项、回执、旁表都没有新行 | 集成测试 | 全平台 | §6.2、FX-04 约束 |
| 10 | 核对：验收 1–5 每一步之后 AP、AR 核对差额 0。没有 U 夹具的用例（例 4、镜像、预收预付）`otherSourceMinor` 为 0；有 U 夹具的用例，夹具凭证不是 `TRADE` 来源，按现有规则计入 `otherSourceMinor`，断言它等于夹具金额且结算、核销、冲销前后不变。FX-AC-15 的“例 3 `otherSourceMinor` 0”要 U 由 `FX` 适配器产生，在 FX-07 证明 | 集成测试 | 全平台 | FX-AC-15 |
| 11 | 兼容：一组固定的会计币结算与动作命令，预览指纹等于 base 上算出的常量；base 写下的回执在本片上重放逐字节相同；现有 Full 的结算、动作、核对测试断言一字不改（FX-05 守卫测试除外：改为断言放开后的结果，逐条列在 PR 中，文件:行） | 集成测试 + 现有 Full | 全平台 | D735 |
| 12 | HTTP（经真实 worker 执行器）：外币结算、预收、核销预览与确认成功各一条，响应带 `fx` 块且按契约解析；`FX_CASH_CURRENCY`、`FX_POLICY_MISSING`、`FX_ITEM_SOURCE_MISSING`、`FX_RATE_STALE` 各一条，状态码与 `params` 跨 worker 仍在 | HTTP 测试 | 全平台 | FX-AC-18 |
| 13 | 网页：调整页提示为新的一句（中英文各出现一次），FX-05 验收 13（h）（i）的其他断言不变并通过 | 组件测试 | 全平台 | “网页”一节 |
| 14 | bench：会计币路径不变，合并后一次检出 SHA 包含合并提交的实际运行（判定同 FX-04 验收 9），`trade-http` 作业成功 | bench | Linux CI | FX-AC-21 |
| 15 | 规模：`trade-documents.ts` 净增 ≤ 80 行；新文件 ≤ 300 行；新函数 ≤ 80 行、嵌套 ≤ 3 层 | 评审 | — | 路线图 §5 |

## 性能考虑

- 会计币：多一次币种比较，零额外读写。
- 外币结算：每项多一次 H 与桶的截至读（`fxItemConsumed`、`fxUnrealizedBuckets` 走主键前缀），一次设置读；旁表写入行数 = 项数 +（非 0 桶数）+ 交易行数，同一事务。结算上限沿用现有的项数上限，不设新预算。

## 可读性

- 按[路线图 §5](../roadmap.md#5-团队流程) ①–⑥。
- `trade-documents.ts` 只改调用点，外币逻辑在 `trade-settlement-fx.ts`、`trade-action-fx.ts`。
- 份额只来自 FX-01；控制行分摊只用导出的 `allocate`；桶行的方向与已实现科目选择各是一个函数，结算与核销共用。
- 冲销、取消的镜像是一个函数（取反原记录），不按动作种类各写一份。

## 设计阶段质量项

- **UI**：`applicable`（只改一句提示文案；其余页面不变，FX-08 提供外币操作）。
- **功能边界**：`applicable`。管外币未结项上的结算与动作；重估与页面不在本片。
- **性能计划**：`applicable`。会计币零额外读写；外币按项线性，同一事务。
- **数据迁移**：`not_applicable`。不加迁移，只写入 FX-04 建立的旁表。

## 证据要求

| 验收 | 命令 | 取证位置 | 核对 |
| --- | --- | --- | --- |
| 1、3、5、7–9 | `npx vitest run packages/infra/test/fx-settlement.test.ts` | 本机 + CI | QA |
| 2、4、6 | `npx vitest run packages/infra/test/fx-actions.test.ts` | 本机 + CI | QA |
| 10 | `npx vitest run packages/infra/test/fx-reconciliation-settlement.test.ts` | 本机 + CI | QA |
| 12 | `npx vitest run packages/infra/test/http/fx-settlement.test.ts` | 本机 + CI | QA |
| 13 | `npx vitest run packages/web/test/fx-interim-display.test.tsx` | 本机 + CI | QA |
| 11 | push Full | CI | QA |
| 14 | 合并后同 FX-04 验收 9 | CI | QA |
| 15、门禁 | `git diff --stat`；`npm run typecheck`、`npx biome ci .`、`npm run check:boundaries` | 本机 + CI | Reviewer |

## 设计自查

- [x] 1 事实断言有来源（见“现状”，按 `5c49d1b`；开工时在 FX-05 合并后的 base 上重核行号）
- [x] 2 不加迁移
- [x] 3 依赖与 [§15](../fx-design.md#15-切片问题-12des-4d747) 一致（FX-05）；FX-05 的服务端守卫在此删除，网页守卫保留到 FX-08
- [x] 4 错误码：`FX_CASH_CURRENCY` 与 §6.3 同名；其余沿用 FX-02、FX-04、FX-05
- [x] 5 验收与 FX-AC 对应（FX-AC-7、8、9 的现金部分、10、15、16、18、21 中属于本片的部分；FX-AC-9 的 `FX_ACCOUNT_IN_USE` 已由 FX-02 覆盖）
- [x] 6 共享单文件（`fx-errors.ts`、`domain/index.ts`、`fx-revaluation.ts`、契约、core `master-data.ts` / `index.ts`、infra `storage/master-data.ts`、权重文件）已列入冲突域
- [x] 7 “可读性”一节列出热点与净增
- [x] 8 设计阶段质量项已填
