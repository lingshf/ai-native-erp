# FX-14 外币：已实现损益方向由服务端标记

- Sprint：S38（[S38](S38.md) 第 6 项，D876 ③）　来源：[FX-13 任务书](FX-13-fx-accounting-totals.md)与 D828 ④（[S36](S36.md#决定)）：[#587](https://github.com/lingshf/ai-native-erp/pull/587) 评审记下“已实现损益方向标记”，不并入 FX-13，另列本任务
- 依赖：FX-08a（[#587](https://github.com/lingshf/ai-native-erp/pull/587)，已合并）。与 FX-13b（已合并）无共用文件
- 类型：服务 + 契约 + 页面　优先级：P3　**无迁移**，不占 D685 迁移槽；需要 R3（界面）

## 1. 问题

结算与动作的预览、回执里，每个未结项带一行 `{ itemId, histAccMinor, unrealizedAccMinor, realizedAccMinor }`（`domain/trade-documents.ts` 的 `TradeFxItemShare`，契约 `contracts/trade-documents.ts` 的 `fxItemShare`）。`realizedAccMinor` 是带符号的会计币金额，但**正负号的含义随未结项方向而变**：领域规则 `domain/fx-settlement.ts` 的 `effectOf` 写明，借方余额项目（AR 发票、AP 预付）为正是收益，贷方余额项目（AP 发票、AR 预收）为正是损失；冲销与取消的镜像行（`trade-action-fx.ts` 的 `mirrorFxRows`）又把金额取反。

核销（预收、预付或贷项冲发票；`prepareApply` 允许同一往来单位、同一侧、同币种的贷项核销其他发票，同样走 `nettingShares`）的差额又是另一种口径：`nettingShares` 固定取“贷方余额项目 − 借方余额项目”，正数在 AR、AP 两侧都是收益（`domain/fx-settlement.ts:137–154`），与项目方向无关。

页面 `web/src/trade-fx/realized-kpi.tsx` 只把各行相加，**正数一律写“已实现收益”**。所以：
- AP 发票付款时汇率上升（多付了会计币）：服务端过账为汇兑损失，页面却写“已实现收益”；
- 同一笔结算里一张 AR 收益与一张 AP 收益会互相抵消，页面显示的净额既不是收益也不是损失；
- 冲销一笔收益时，页面按镜像的符号判断，AP 一侧同样反了；核销与结算的正号含义又不同，同一个按项目方向的规则不能同时套用在两者的冲销上。

总账没有错（过账走 `realizedLine(settings, amount, effect)`，用的是领域算出的 `effect`）；错的是页面对符号的猜测。修法是让服务端把领域已经算出的方向一起返回，页面不再猜。

## 2. 设计

**设计**，见 D895、D896：

1. **契约**：`fxItemShare` 加必填 `realizedEffect: "gain" | "loss" | "none"`（`TradeFxItemShare` 同步；OpenAPI 同步）。`realizedAccMinor` 不改名、不改符号、金额语义不变（只是保留旧金额的含义，并不表示旧响应能通过新 schema：新字段必填，旧响应缺这一字段会解析失败；所有生产者与本仓库的使用者在同一 PR 内一起改；已持久化的旧回执见下面第 5 点）；`realizedAccMinor = 0` 时必为 `none`，非 0 时必不为 `none`（契约 `superRefine` 检查）。所有带这一形状的响应都带：结算预览与回执（`fxSettlementSchema.items`）、动作预览与回执中带项目份额的形状（核销、取消与冲销的镜像），以及幂等重试返回的已存回执（第 5 点）。
2. **方向的来源**（只在服务端算，一处规则）：
   - 结算：直接用领域结果 `shares.realizedEffect`（`trade-settlement-fx.ts`，已在过账时使用）。
   - 核销（贷项、预收或预付冲发票，**三者同一规则**）：目标行用 `shares.differenceEffect`（与过账同一个值，即 `effectOf(差额, true)`），只有差额为 0 时是 `none`；来源行 `realizedAccMinor` 为 0，`none`。
   - 冲销的镜像：**先按原来源的口径求出原方向，再反转**，不对取反后的金额套用项目方向规则。
     - 原方向：`reverseFx` 已知被冲销的来源类别 `kind`。
       - `kind = "settlement"`：原方向 = `effectOf(原 realizedAccMinor, isDebitBalance(项目))`，与 `settlementShares` 同一口径。
       - `kind = "action"`（核销）：原方向 = `effectOf(原 realizedAccMinor, true)`，与 `nettingShares` 同一口径。
       - 原值为 0 时是 `none`（核销的来源行、零差额的核销）。贷项核销不另设规则，与预收付核销相同。
     - 镜像方向 = 原方向反转（`gain` ↔ `loss`，`none` 不变），新增领域函数 `reversedEffect` 表达这一步。
     - 结果：冲回收益是 `loss`（凭证借记汇兑收益科目），冲回损失是 `gain`（凭证贷记汇兑损失科目），AR、AP，结算、核销都一样。
     - 项目的借贷方向用 `reverseFx` 已载入的 `ctx.changes[].before`（`isDebitBalance`，`trade-fx-lines.ts`）求出，**不新增读取**，也不改 `fxSettlementRows`、`fxActionItemRows` 的查询。
   - 取消（`cancelFx`）：镜像的已实现额为 0，方向为 `none`。
   - `effectOf` 从 `domain/fx-settlement.ts` 导出（目前是模块内函数），与 `reversedEffect` 一起是唯一规则；结算、核销、冲销都调用它们，不在应用层另写判断。
   - 已存的份额行（`trade-fx-settlement-repository.ts`、`storage/fx-settlement-amounts.ts`）不加列：方向可由项目方向与金额推出，**不加迁移**。
5. **返回已存回执时补齐方向**：升级前写入的回执没有 `realizedEffect`，原样返回会过不了新 schema。返回已存回执的路径有两类，都要补齐：
   - 幂等重试：`trade-documents.ts:344–355`（动作）、`538–547`（结算），键与指纹相符时直接返回持久化的回执；
   - GET 读取：项目动作列表（`trade-documents.ts:419–425` 的 `actions`，返回 `tradeItemActions`）、发票详情（`tradeInvoiceDetailSchema` 的 `actions` 与 `settlements`，`trade-documents.ts:1116–1123`）、项目详情（`trade-item-detail.ts` 的 `actions` 与结算），它们的 schema 嵌套同一回执（`contracts/trade-documents.ts:503–507`、`534–535`）。
   - 这些路径返回前都经同一个补齐函数 `withRealizedEffect`（core，应用层）：行已带方向的原样返回；缺方向的行按第 2 点同一规则补齐。不重过账，不改写存储里的回执或历史记录，HTTP 状态码与其他字段不变。
   - 来源类别取自已存记录本身，不取自请求：
     - 结算回执用结算口径；
     - 动作记录的 `command.kind` 为 `apply` 用核销口径，`cancel` 为 `none`；
     - `reverse` 命令只有 `settlementId`：按 `reverseApplication`（`trade-action-settlement.ts`）同一识别方式，`settlementId` 对应 `apply` 动作即核销来源，对应付款即结算来源；按该来源的口径恢复原方向，再经 `reversedEffect` 反转。
   - 只有结算口径（结算回执，或冲销结算的回执）需要项目借贷方向：旧回执的 `allocations` 不带项目类别与方向，仓库现有只有按单个 ID 的 `openItem` 与分页的 `openItemPage`，所以**新增一个只供旧回执补齐使用的仓库读取** `openItemSides(company, itemIds)`：按公司 + 一组 `itemId` 一条查询批量返回 `{ itemId, kind, side }`（创建后不变），不读分段明细、余额或份额。一张回执补齐只调用它一次，不逐项读；回执已带方向时不调用。正常写入、预览与新回执的查询都不变。
   - 其他读取已存动作、付款的地方（冲销、分摊、撤销的校验）只在服务端内部使用，不返回回执，不经此函数。
3. **页面**（`realized-kpi.tsx`）：输入改为 `{ realizedAccMinor, realizedEffect }[]`；按 `realizedEffect` 分别汇总绝对值，“已实现收益”与“已实现损失”各占一格，各自为 0 时不显示，两者都为 0 时整个 KPI 不显示。不再根据符号判断，不显示净额（收益与损失分属两个科目，不互相抵消）。文字沿用 `tfx.realizedGain`、`tfx.realizedLoss`（`ui/trade-fx-labels.ts`），不靠颜色区分，不新增颜色。
4. **使用者**：`trade-settlements/settlement-fx-summary.tsx` 与 `trade-adjustments/action-result-tab.tsx`（经 `fx-lazy.tsx`、`fx-entry.ts` 懒加载）只改传入的字段，布局不变。

## 3. 冲突域

- core：`contracts/trade-documents.ts`（`fxItemShare` 与相关 schema）及其 OpenAPI 片段、`domain/trade-documents.ts`（`TradeFxItemShare`）、`domain/fx-settlement.ts`（导出 `effectOf`、新增 `reversedEffect`）、`application/trade-settlement-fx.ts`、`application/trade-action-fx.ts`、`application/trade-documents.ts`（两处幂等重放与 `actions`、发票详情的返回经 `withRealizedEffect`）、`application/trade-item-detail.ts`（返回经同一函数）；
- core 另加：仓库接口（`trade-documents.ts` 的 repo 接口）追加 `openItemSides` 一个方法；
- infra：未结项存储文件（`infra/src/storage/trade-document-items.ts`）追加 `openItemSides` 的实现，只读类别与方向；其余存储查询不改（镜像用已载入的项目；冲销来源识别用现有的 `tradeAction`、`tradePayment`）；测试 `infra/test/**/fx-settlement*.test.ts`、动作测试；
- web：`web/src/trade-fx/realized-kpi.tsx`、`trade-settlements/settlement-fx-summary.tsx`、`trade-adjustments/action-result-tab.tsx`（只改传参）及其测试（`fx-amounts-display.test.tsx`、`fx-entry-recovery.test.tsx`）；
- 不碰：过账规则与凭证行（`realizedLine` 不变）、存储表结构与现有查询（只追加 `openItemSides`）、重估、账龄、AI 文件。与 FAMA-10、AI-11、AI-12 不相交；与 FX-13b 已合并，无冲突。

## 4. 手算夹具

测试自建公司，会计币种 CNY，2 位小数；USD 汇率按日维护；不读真实旧账。

| 例 | 未结项 | 入账汇率 | 结算汇率 | 原币 | `realizedAccMinor` | 预期方向 | 总账 |
| --- | --- | --- | --- | --- | --- | --- | --- |
| E1 | AR 发票 | 7.10 | 7.20 | 收 1,000.00 USD | +100.00 | `gain` | 贷记汇兑收益 100.00 |
| E2 | AR 发票 | 7.10 | 7.00 | 收 1,000.00 USD | −100.00 | `loss` | 借记汇兑损失 100.00 |
| E3 | AP 发票 | 7.10 | 7.20 | 付 500.00 USD | 按领域符号（贷方余额，多付为正） | `loss` | 借记汇兑损失 50.00 |
| E4 | AP 发票 | 7.10 | 7.00 | 付 500.00 USD | 按领域符号 | `gain` | 贷记汇兑收益 50.00 |
| E5 | 同一客户两张 AR 发票 A、B 各 1,000.00 USD，一次收款 2,000.00 USD | A 7.10、B 7.30 | 7.20 | 收 2,000.00 USD | A +100.00、B −100.00 | A `gain`、B `loss` | 收益 100.00、损失 100.00（现状页面相加为 0，KPI 整个不显示） |
| E6 | USD 预收冲 AR 发票（核销），预收汇率 7.00、发票汇率 7.10 | — | — | 1,000.00 USD | 目标行为差额 | 与凭证的汇兑行方向一致 | 借记汇兑损失 100.00（预收按 7.00、发票按 7.10，冲销时差额为损失） |
| E7 | 冲销 E1 的结算 | — | — | — | −100.00 | `loss` | 借记汇兑收益 100.00（冲回收益） |
| E8 | 冲销 E3 的结算 | — | — | — | 取反 | `gain` | 贷记汇兑损失 50.00（冲回损失） |
| E9 | USD 预付冲 AP 发票（核销），预付汇率 7.00、发票汇率 7.10 | — | — | 1,000.00 USD | 目标行（AP 发票）为差额 +100.00（贷方 7,100.00 − 借方 7,000.00，核销口径正数为收益） | `gain` | 贷记汇兑收益 100.00 |
| E10 | 冲销 E9 的核销 | — | — | — | −100.00 | `loss` | 借记汇兑收益 100.00（冲回收益） |
| E11 | USD AR 贷项（7.00，1,000.00 USD）核销同一客户的 USD AR 发票（7.10，1,000.00 USD） | — | — | 1,000.00 USD | 目标行（发票）为差额 −100.00（贷方 7,000.00 − 借方 7,100.00） | `loss` | 借记汇兑损失 100.00 |
| E12 | 冲销 E11 的核销 | — | — | — | +100.00 | `gain` | 贷记汇兑损失 100.00（冲回损失） |

E3、E4 的 `realizedAccMinor` 符号不写死，由领域决定；测试断言的是方向与金额绝对值，以及方向与总账一致。E10 是 AP 核销的冲销：若对取反后的 −100.00 按 AP 发票（贷方余额）套用结算口径，会得出 `gain`，与凭证相反；本例防止这一错误。E11、E12 证明贷项核销与预收付核销同一规则，不一概为 `none`。

## 5. 验收标准

1. **方向与总账一致**（HTTP 测试，`infra`）：E1–E12 每一例，预览与回执中每行的 `realizedEffect` 与这次凭证上已实现汇兑行的借贷一致：
   - `gain` ⇔ 贷记已实现汇兑收益科目，**或**贷记已实现汇兑损失科目（冲回损失，E8、E12）；
   - `loss` ⇔ 借记已实现汇兑损失科目，**或**借记已实现汇兑收益科目（冲回收益，E7、E10）；
   - `none` ⇔ 没有已实现汇兑行。

   金额绝对值等于该行 `|realizedAccMinor|`。断言以凭证行为独立依据，不由被测的方向代码推出。
2. **手算常数**：E1、E2 的 `realizedAccMinor` 分别为 +100.00、−100.00；E3、E4 的绝对值为 50.00；E7 为 −100.00 且 `loss`；E3 的方向为 `loss`（这是本任务要修的情形）；E9 为 +100.00 且 `gain`，E10 为 −100.00 且 `loss`（AP 核销的冲销）；E11 为 −100.00 且 `loss`，E12 为 +100.00 且 `gain`（贷项核销及其冲销）。
3. **契约**：`realizedEffect` 必填；`realizedAccMinor = 0` 而方向不为 `none`、或非 0 而为 `none` 时契约解析失败（单元测试）；OpenAPI 与 zod 同步（现有 OpenAPI 一致性测试通过）。
4. **预览与回执相同**：同一操作的预览与回执，每行 `realizedEffect` 相同。
5. **页面**（web 测试）：
   - 只有 E3 一行时显示“已实现损失 50.00”，不出现“已实现收益”（现状会写收益，改前失败）；
   - E5 时同时显示“已实现收益 100.00”与“已实现损失 100.00”（现状两者相加为 0，KPI 不显示，改前失败）；
   - E7 时显示“已实现损失 100.00”；
   - 全为 `none` 时不显示 KPI；
   - 中英文案齐全；红绿主题下只用现有类名，文字区分收益与损失（不只靠颜色）。
6. **现有测试**：`fx-amounts-display.test.tsx`、`fx-entry-recovery.test.tsx` 与 infra 结算、动作测试的夹具补 `realizedEffect`，现有断言只改形状，不删；PR 逐条列出。
7. **不改过账**：E1–E12 的凭证行与改前逐行相同（同一夹具在 base 与 head 各跑一次，比较凭证行哈希）。
8. **升级前写入、升级后读取与同键重试**（HTTP 测试，`infra`）：用改前的代码（base 构建，同一测试数据库文件）确认 E3 结算、E5（两行结算）、E8（冲销 E3，AP 结算的冲销）、E9 核销、E10（冲销 E9，AP 核销的冲销）、E11 贷项核销与一次取消，存下回执；换成 head 后：
   - 用相同的幂等键、指纹与命令重试每一项：沿用现有成功状态码 201（`trade-document-actions.ts:33,56`，HTTP 行为不变），响应通过新 schema，每行 `realizedEffect` 与第 1 点的预期相同（E8 为 `gain`，E10 为 `loss`）；
   - 读取涉及的项目动作列表、发票详情与项目详情：响应通过新 schema，其中每张回执的方向与重试结果相同；
   - 一次批读：多行旧结算回执（E5 形状，两行以上）补齐时，`openItemSides` 只被调用 1 次，`openItem` 不被逐项调用（测试计调用次数）；正常确认、预览与新回执的读取不调用 `openItemSides`；
   - 不重过账、不改写历史：重试与读取前后全表哈希不变（凭证、凭证行、未结项、份额行、回执 JSON 都不变）；
   - 改用不同指纹的重试仍返回幂等冲突（原有行为不变）。
   不能用 base 构建时，按 D657 的做法用 base 版本的回执 JSON 夹具（去掉 `realizedEffect` 的同形回执）写入存储再重试，并在 PR 里说明。

## 6. 测试、预算与 R3

**测试**：core 单元测试（契约约束；`reversedEffect` 与镜像方向，覆盖 AR、AP 结算与 AR、AP、贷项核销各来源的冲销；`withRealizedEffect` 对缺方向与已有方向的行）；infra HTTP 测试（验收 1、2、4、7、8，加在现有外币结算与动作测试旁，≤ 20 s）；web 组件测试（验收 5、6）。不加慢测。

**性能**：只多一个字段与每行一次纯函数判断；镜像只用已载入的项目，**不新增读取、不改查询**，所以不触发 D873 相对门槛。外币结算与动作的现有 Bench 门槛不变（`fx-settlement-bench.ts` 等，head 跑一次核对）。F3 把冲销当作未计时的样本复位，不能作冲销耗时的证据；若实现中发现必须新增读取，停下报 PO，先加一个只计冲销（结算或核销各一）、复位不计时的独立场景，再按 head ≤ 同次 base × 1.1 + 50 ms（D873）评判。

**打包**：外币懒加载块（`fx-entry`）≤ +150 B；结算页、动作页路由各 ≤ +100 B；首屏 ±0（D454、D815）；其余 ±0。

**迁移**：不加。**R3**：需要（界面，D838）：中、英各一张 AP 付款产生损失的结算回执（显示“已实现损失”）、一张同时有收益与损失的结算、一张冲销收益的动作回执；红绿主题各一张。

## 7. 不在范围

- 改汇兑收益、损失科目或过账规则；改存储表；给重估加方向（重估运行已分收益与损失，D877）。
- 在其他页面（账龄、对账、发票详情）显示已实现损益。
