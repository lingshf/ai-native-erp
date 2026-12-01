# FX-08 外币：单据币种、外币金额显示与重估页

- Sprint：S37 及以后（[外币设计 §11](../fx-design.md#11-界面问题-10des-7)、[§15](../fx-design.md#15-切片问题-12des-4d747)）　依赖：FX-03（[#537](https://github.com/lingshf/ai-native-erp/pull/537)）、FX-05（[#542](https://github.com/lingshf/ai-native-erp/pull/542)）、FX-06（[#555](https://github.com/lingshf/ai-native-erp/pull/555)）、FX-07（[#560](https://github.com/lingshf/ai-native-erp/pull/560)）、FX-12（[#582](https://github.com/lingshf/ai-native-erp/pull/582)），均已合并（main `6275686`）
- **拆为三个切片（D821）**，各自一个 PR、一份验收：

  | 切片 | 内容 | 建议分支 | 前置 | 可并行 |
  | --- | --- | --- | --- | --- |
  | **FX-08a** | 外币金额显示：撤掉 FX-05 过渡的“外币金额暂不显示”与动作门，按原币精度显示金额；发票详情显示汇率与会计币；账龄与未结项按币种分组；外币未结项的核销、取消、冲销、贷项可用 | `fx-08a-fx-amounts` | 无 | 与 FX-08c 并行 |
  | **FX-08b** | 单据录入币种：发票、订单、结算、预收付选择币种并显示汇率行；报价转订单放开外币；未结项列表按币种筛选（服务端加一个查询参数） | `fx-08b-fx-entry` | **FX-08a 合并** | 与 FX-08c 并行 |
  | **FX-08c** | 重估页 `/fx-revaluations`：汇兑科目设置、外币现金科目登记（服务端补列表端点）、预览与确认、历史与取消 | `fx-08c-fx-revaluation-page` | 无 | 与 FX-08a、FX-08b 并行 |

- 三个切片都**无迁移**，不占 D685 迁移槽；都需要 D442 本机时段（R3、R7）。
- 类型：页面　优先级：P2

## 冲突域（逐个列文件）

**FX-08a**
- 修改：`packages/web/src/trade-money.ts`（改为按原币格式化，见设计决定 2）；`TradeInvoiceDetail.tsx`、`TradeReports.tsx`、`TradeSettlements.tsx`、`TradeAdjustments.tsx`；`trade-invoices/invoice-list.tsx`、`invoice-list-table.tsx`；`trade-orders/order-list.tsx`、`order-view.tsx`、`order-workspace.tsx`；`trade-quotes/quote-list.tsx`、`quote-view.tsx`、`quote-entry.tsx`、`quote-workspace.tsx`；`trade-reports/item-detail.tsx`、`open-items-view.tsx`、`use-company-reports.ts`；`trade-adjustments/action-currency-gate.ts`（删除或收缩为无门）及其调用方；`ui/trade-report-labels.ts`、`ui/trade-invoice-detail-labels.ts`（新键）。
- 新增：`packages/web/src/fx/use-currency-scale.ts`（按码取精度，复用 `fx/fx-api.ts` 的 `fetchCurrency`、`currencyKey`）；发票详情外币区可拆为 `trade-invoices/invoice-fx-summary.tsx`。
- 删除：`packages/web/src/ui/fx-interim-labels.ts`；`packages/web/test/fx-interim-display.test.tsx` 改写为 `fx-amounts-display.test.tsx`（断言方向反转，见验收 a1–a4）；`scripts/test-shard-weights.json` 中该键随之改名（拥有的键：删 `packages/web/test/fx-interim-display.test.tsx`，加 `packages/web/test/fx-amounts-display.test.tsx`）。
- **不涉及**：服务端、迁移、录入页的币种选择（FX-08b）、重估页（FX-08c）、`App.tsx`、`labels.ts`。

**FX-08b**
- 修改：`trade-invoices/invoice-entry-commands.ts`（`:44` 起的 `currency: company.currency`、`:133-138` 的外币订单过渡分支、确认体加 `rate`）、`invoice-general-tab.tsx`、`invoice-preview-tab.tsx` 或 `preview-panel.tsx`、`invoice-model.ts`、`use-invoice-entry.ts`、`invoice-messages.tsx`；`trade-orders/order-draft.ts`（`:68-81`）及订单录入的常规页；`trade-quotes/quote-convert.tsx`（`:85` 的外币锁）；`trade-settlements/settlement-general-tab.tsx`、`settlement-commands.ts`、`use-open-items.ts`、`settlement-result-tab.tsx`、`settlement-messages.tsx`；`trade-adjustments/action-commands.ts`（`:65-95` 预收付分支）及预收付录入页；`ui/trade-labels.ts`（删除 `:203`、`:466` 的“FX-08 后可用”文案，加新键）、`ui/trade-order-labels.ts`；`scripts/test-shard-weights.json`（拥有的键：x2 追加到的那一个现有 `trade-gui-*.slow.test.ts`，开工时在 PR 写明）。
- 新增：`packages/web/src/trade-fx/currency-select.tsx`、`trade-fx/rate-line.tsx`（发票、结算、预收付共用；只被懒加载的贸易路由引用）。
- 服务端最小补充：`GET /api/v1/trade/open-items` 加可选查询参数 `currency`（三位大写字母）——`packages/core/src/contracts/trade-documents.ts:580` `openItemQuerySchema` 加一个字段、OpenAPI 同步；`packages/core/src/application/trade-documents.ts:1199` `openItems` 与对应存储查询加一个等值条件（游标与排序不变）；`packages/infra/src/http/trade-document-invoices.ts:61-73` 透传；测试追加到现有 open-items 的 HTTP 测试。
- **不涉及**：迁移、其他端点、重估页、`App.tsx`、`labels.ts`。

**FX-08c**
- 新增：`packages/web/src/FxRevaluations.tsx`、`packages/web/src/fx-revaluation/`（设置区、现金科目区、运行区、历史区、数据钩子）、`packages/web/src/ui/fx-revaluation-labels.ts`；页面测试 `packages/web/test/fx-revaluations.test.tsx`；e2e `packages/infra/test/http/fx-revaluation-gui.slow.test.ts`；`scripts/test-shard-weights.json` 追加（拥有的键：上述两个新测试文件）。
- 修改（共享单文件）：`packages/web/src/App.tsx`（`:41` 旁一条懒加载声明、`:356` 前一个 `Route`、`:243` 前一个 `NavLink`）、`packages/web/src/ui/labels.ts`（`:31`、`:98` 旁各一键 `shell.fxRevaluations`）、`packages/web/test/App.test.tsx`（`:364` 起 UI-14 总账组顺序加 `shell.fxRevaluations`，在 `close.title` 之前）。
- 服务端最小补充（FX-02 只有登记，没有列表）：`GET /api/v1/companies/:company/account-currencies?limit&cursor`——`packages/core/src/application/fx-currencies.ts` 仓储接口加一个分页列表方法（按科目代码 keyset，`limit` ≤ 100）、`fx-rates.ts` 服务加一个方法、`packages/infra/src/storage/fx-rates.ts` 实现（按主键顺序读）、`packages/infra/src/http/fx.ts:107` 的路由放开 `GET`、`packages/core/src/contracts/fx.ts` 加页 schema（项复用 `fxAccountCurrencySchema`）、`contracts/openapi/fx.ts:91` 加 `get`；测试追加到 `packages/infra/test/http/fx.test.ts`。
- **不涉及**：迁移、重估服务与存储（FX-07、FX-11、FX-12 的冲突域）、单据页面。

**共享权重文件（例外，D821）**：08a、08b、08c 与在途的 INV-18 都写 `scripts/test-shard-weights.json`，**不按不相交处理**。功能可以并行开发，合并有先后。后合并者**不提交整张重生成的表**（`node scripts/ci.ts weights` 按报告覆盖整张表，会抹掉 main 上别人的权重）：① 先 rebase 到 main，以 main 上的 `scripts/test-shard-weights.json` 为底（冲突时整文件取 main 一侧：rebase 中为 `git checkout --ours -- scripts/test-shard-weights.json`）；② 只覆写本任务拥有的键——新增或改名的测试文件的键、本任务改动的已有慢测的键；数值可在临时副本上跑 `node scripts/ci.ts weights <报告…>` 后只抄这几个键，或按 CI 实测手估并在 PR 写明；改名时删除旧键；③ `git diff origin/main -- scripts/test-shard-weights.json` 只出现本任务拥有的键，PR 正文列出这些键；④ `node scripts/ci.ts weights-check` 通过。仓库没有现成的叠加工具，按上述手工步骤做。

## 现状（main `6275686`）

- **过渡显示（FX-05）**：`packages/web/src/trade-money.ts:5-40` 是贸易页面决定能否显示金额的唯一入口；外币记录显示 `— JPY`，列表与详情上方显示一次 `fxInterimLabels.amountsHidden`（`ui/fx-interim-labels.ts:8`）。调用方 15 处（`git grep -n -E "companyMoney|recordMoney|foreignHint|isForeign" -- packages/web/src`）。会计币金额用 `formatMinor(minor, language, company.scale)`，只有法人精度，没有按币种的精度。
- **动作门（FX-05）**：`trade-adjustments/action-currency-gate.ts:12-15` 注明“服务端自 FX-06 起已接受外币动作”，前端仍拦住引用外币未结项的核销、取消、冲销与贷项，提示 `actionsUnavailable`（`:76`）。
- **录入**：发票 `invoice-entry-commands.ts:44` 固定 `currency: company.currency`，外币订单带入被拦（`:133-138`，文案 `trade-labels.ts:466`）；订单 `order-draft.ts:78`；预收付 `action-commands.ts:77`；结算常规页无币种（`settlement-general-tab.tsx:12-48`）；报价转订单对外币报价加锁（`quote-convert.tsx:85`）。
- **契约**（`packages/core/src/contracts/trade-documents.ts`）：
  - 订单、发票、结算、预收付命令都带 `currency`（`:31`、`:82`、`:180`、`:405`）；
  - 发票、结算、预收付确认体可带 `rate: {validFrom, version}`，外币时必填，取自预览的 `fx.rate`（`:111-116`、`:193-199`、`tradeActionConfirmSchema`）；
  - 预览与回执的 `fx`：发票为 `rate`（类型、原币、生效日、版本、8 位小数汇率、因子）与会计币净额、税额、价税合计及逐行会计币（`:118-153`）；结算为 `rate`、`settingsRevision`、逐项 H/U/已实现与付款、折扣会计币（`:177-185`）；动作为四种形状之一（`:186-191`）；
  - 未结项 DTO 有 `currency`，没有会计币金额（`:351-389`）；`GET /trade/open-items` 查询只有 `party`、`status`（`:580-589`）。
- **报表**（`contracts/trade-reporting.ts`）：账龄行有 `currency` 与原币剩余金额，没有会计币金额；`totals` 是按币种的数组（`:52-60`），前端只取会计币那组（`trade-reports/use-company-reports.ts:51-55`，注释“until FX-08”）。
- **重估**（FX-07，`packages/infra/src/http/fx-revaluation.ts`，前缀 `/api/v1/companies/:company`；契约 `packages/core/src/contracts/fx-revaluation.ts`）：
  - `POST /fx-revaluations/preview {scope, revaluationDate}` → `{empty, summary, objects(≤100), objectCount, fingerprint}`；**预览只返回前 100 个对象，不能翻页**；
  - `POST /fx-revaluations {scope, revaluationDate, fingerprint}` → `{runId, boundarySequence, journalIds, summary}`；
  - `GET /fx-revaluations?scope&limit(≤100)&cursor`：运行列表，字段为 `runId, scope, revaluationDate, accountingDate, boundarySequence, cancels, settingsRevision, recordedAt, cancelledBy, journalIds`，**没有对象数与增量合计**；
  - `GET /fx-revaluations/:run/lines?limit(≤500)&cursor`：运行明细，可翻页；
  - `POST /fx-revaluations/:run/cancel/preview {accountingDate}` → `{summary:{cancels, unrealizedCount, journals}, fingerprint}`；`POST /:run/cancel {accountingDate, fingerprint}`。
- **设置与现金科目**（`packages/infra/src/http/fx.ts`）：`GET`/`POST /fx-settings`（四个科目与 `effectiveFrom`，响应加 `revision`、`recordedAt`）、`GET /fx-settings/effective?date`；`POST /account-currencies {account, currency}`（`:107-113`），**没有列表端点**。
- **错误**：`packages/core/src/application/fx-errors.ts:5-30`，HTTP 以 `params.reason` 返回；`FX_RATE_MISSING` 的参数为 `{currency, date}`，**不含汇率类型**。
- **导航**：总账组 `App.tsx:238-244`（“期间关闭” `:243`）；懒加载写法 `:41`（`FxRates`）；路由 `/period-close` `:356`；UI-14 断言 `App.test.tsx:364-405`。
- **FX-03 可复用**：`packages/web/src/fx/fx-api.ts`（`fetchCurrency`、`currencyKey`）、`fx/use-currencies.ts`（币种分页）、汇率页地址 `?company=&type=&currency=&from=`（[FX-03 导航与地址](FX-03-fx-rates-page.md#导航与地址)）；确认对话框 `packages/web/src/inventory/use-modal-dialog.ts`。
- **主题**只有红、绿（`packages/web/src/ui/preferences.ts:3`）。

## 设计决定（产品负责人，D821）

1. **拆三片**（见上表）。FX-08a 与 FX-08b 共用 `trade-money.ts`、`quote-convert.tsx`、`invoice-entry-commands.ts`，所以串行；FX-08c 与两者只共用 `scripts/test-shard-weights.json`（按冲突域一节的规则处理，各改自己拥有的键），其余文件不相交，可并行。
2. **外币金额显示**：外币金额一律带币种代码显示（`1,234.50 USD`），小数位取该币种登记的精度；会计币金额保持现有格式（法人精度、不带代码），已有页面在只有会计币时外观不变。精度用 `GET /companies/:company/currencies/:code` 读取，react-query 以（法人，代码）为键缓存，会话内不过期（FX-03：精度登记后只读）；取数中显示“…”，失败显示 `— USD` 并在页面级给[重试]。不同币种**从不相加**。
3. **账龄与未结项**：KPI 按币种分组，会计币组在前，外币按代码升序；每组标币种代码。**§11.2 的“会计币合计列”不在 FX-08**：账龄 DTO 没有会计币金额，加字段要改报表服务与快照口径，超出单据界面的范围。新立 **FX-13**（待办，未排期）：账龄行与按币种合计加会计币金额（服务端契约 + 界面）。
4. **动作**：撤掉动作门，外币未结项的核销、取消、冲销、贷项与会计币一样可用（服务端 FX-06 已支持）；预览与回执显示 `fx` 中的已实现差额合计（文字“已实现收益/损失”，不只靠颜色）。
5. **汇率行**（发票、结算、预收付共用）：预览返回 `fx.rate` 后在币种旁显示 `即期 0.91234567（2026-07-01 v1）`，再按单据显示预览 `fx` 中**实际有的**会计币金额（带会计币代码），不在前端算税、不新增服务端字段：
    - 发票（含贷项）：会计币净额、税额、价税合计（`netAccMinor`、`taxAccMinor`、`grossAccMinor`）；
    - 预收付：会计币预收/预付金额（`grossAccMinor`），不分净额与税额；
    - 结算：会计币付款额与折扣额（各项 `paidAccMinor`、`discountAccMinor` 之和）及已实现差额（`realizedAccMinor` 之和，文字标明收益或损失）；**没有**价税合计。

    会计币单据不显示汇率行。确认体带预览的 `rate: {validFrom, version}`。确认返回 `FX_RATE_STALE`（汇率已更正）时，自动重新预览一次，显示“汇率已更正，已按新版本重新预览，请再确认”，不自动确认。
6. **缺汇率**：`FX_RATE_MISSING` 显示“{date} 没有 {currency} {类型}汇率”与[去录入汇率]链接，指向 `/fx-rates?company=&type=&currency=&from={date}`（FX-03 地址）。类型由页面决定：单据用即期（`spot`），重估用期末（`closing`），不依赖错误参数。
7. **币种选择**：选项 = 会计币 + 本法人启用的外币（复用 `fx/use-currencies.ts`，首页 100 条，多于 100 时下拉带[加载更多币种]，不自动续页）+ 当前值。默认会计币。改币种清空预览，保留行；结算改币种时若已选未结项，先用 `use-modal-dialog.ts` 确认再清空（Esc 取消并把焦点还给币种选择）。
8. **外币订单带入发票**：按订单币种带入，不再拦截（服务端校验订单与发票币种一致，`trade-invoice-order-match.ts:45`）。
9. **订单**：可选币种，金额按原币显示；订单不过账，不显示汇率行。**报价转订单**：放开外币报价，订单沿用报价币种；若服务端拒绝，停下报 TL，不在前端改换币种。
10. **结算的未结项列表**按所选币种筛选，用服务端新参数 `currency`，不在前端过滤（避免整页被滤空）。
11. **重估页**：按 §11.2 线框，下列为与线框的差异（服务端 DTO 所限，均记入 D821）：
    - 预览表只显示服务端返回的前 100 个对象，表下写“共 {objectCount} 个对象，预览显示前 100 个；确认后可在历史的[明细]中分页查看全部”；
    - 历史列为 范围 | 重估日 | 记账日 | 状态 | 凭证 | 操作；对象数与增量合计不在运行 DTO 中，不显示（[明细] 用 `/:run/lines` 每页 100 行翻页）；补这两列并入 FX-13；
    - 状态：`cancelledBy` 非空为“已取消”，`cancels` 非空为“取消运行（冲销 {runId}）”，其余为“有效”；[取消] 只在“有效”行上显示，是否最新由服务端判定（`FX_REVALUATION_NOT_LATEST`、`FX_REVALUATION_IN_USE` 显示文案）。
12. **取消**：[取消] → 对话框（`use-modal-dialog.ts`）内填记账日（默认为该运行的记账日）→ `cancel/preview` → 对话框显示冲销对象数与凭证行数 → [确认取消] 带指纹提交；Esc 关闭并把焦点还给该行[取消]。
13. **设置区**显示 `GET /fx-settings/effective?date=今天` 的四个科目与修订号；返回 `FX_POLICY_MISSING`（`NOT_FOUND`，规则 `policyMissing`）时是**无当前设置**的状态，不等于首次设置——今天之后生效的修订可能已存在：显示“今天没有生效的汇兑科目设置”与可用的新建表单（四个科目、生效日）；保存成功后显示 `POST` 返回的修订号与生效日（“已保存修订 {revision}，{effectiveFrom} 生效”），再重读 `effective`：生效日 ≤ 今天才显示为当前设置，生效日在今天之后时仍是无当前设置的状态，不把未来修订当作已生效；其他失败（网络、5xx、别的错误码）显示错误与[重试]，表单不可用，不当作空状态；保存为 `POST /fx-settings`，需填生效日；`FX_SETTINGS_BACKDATED`、`FX_ACCOUNT_IN_USE` 显示在对应字段旁。科目选择沿用现有科目选择写法，开工时在 PR 写明复用的组件。
14. **现金科目区**：列表用新增的 `GET /account-currencies`（每页 100，[加载更多]）；登记为 `POST /account-currencies`，`FX_CASH_CURRENCY` 显示在字段旁。
15. **范围 `gl`**：服务端返回空预览，显示 `fx.preview.none`（“总账科目 没有需要重估的对象。”）；空预览时[确认重估]不可用。
16. **地址**：`/fx-revaluations?company=&scope=&date=`；改范围或日期用 `push`，刷新恢复筛选但**不**自动预览；预览与明细不写入地址。切换法人清空预览与表单。

用户可见变化：总账组在“期间关闭”之前新增“汇率重估”；贸易各页显示外币金额（带币种代码）；发票、订单、结算、预收付可选币种；外币未结项的动作可用。

## 入口参数与异常

| 错误码 | 出现位置 | 文案要点（含下一步） |
| --- | --- | --- |
| `FX_CURRENCY_UNKNOWN` | 录入 | 币种未登记或已停用；去汇率页登记 |
| `FX_RATE_MISSING` | 录入、重估 | 设计决定 6 |
| `FX_RATE_STALE` | 确认 | 设计决定 5 |
| `FX_POLICY_MISSING` | 结算、重估 | 未设置汇兑科目；去重估页设置区 |
| `FX_SETTINGS_BACKDATED`、`FX_ACCOUNT_IN_USE` | 设置区 | 字段旁；说明原因 |
| `FX_CASH_CURRENCY` | 现金科目区、结算 | 现金科目币种与单据不符 |
| `FX_AMOUNT_ZERO` | 录入 | 会计币金额为 0；调整金额 |
| `FX_ITEM_SOURCE_MISSING` | 动作 | 原单据缺失；刷新后重试 |
| `FX_SETTLEMENT_BEFORE_REVALUATION` | 结算、动作 | 日期早于最近一次重估；改日期或先取消重估 |
| `FX_REVALUATION_DUPLICATE`、`FX_REVALUATION_NOT_LATEST`、`FX_REVALUATION_IN_USE` | 重估、取消 | 说明冲突与下一步 |
| `FX_REPORT_CURRENCY_LIMIT` | 账龄 | 币种过多；按往来方筛选 |

文案归属：08a、08b 写入贸易文案文件，08c 写入 `fx-revaluation-labels.ts`；同一错误码在两处的中英文须一致（验收 x1 检查）。

## 不在范围

账龄与运行列表的会计币金额、对象数、增量合计（FX-13）；FX-09（OQ-06，等用户决定）；FX 科目的手工凭证、`gl` 范围的业务来源（[§16](../fx-design.md#16-待决项)）；预览翻页（服务端只返回前 100 个）；汇率 CSV 导入；除冲突域所列两处外的服务端改动；bench。

## 验收标准

| 编号 | 验收 | 证据类型 | 平台 / 环境 | 来源 |
| --- | --- | --- | --- | --- |
| a1 | 外币金额：夹具含会计币 EUR（精度 2）与 USD（精度 2）、JPY（精度 0）的发票、订单、报价、未结项；各列表与详情显示 `1,234.50 USD`、`1,235 JPY`，会计币行外观不变（快照或文本断言）；“外币金额暂不显示”在源码与渲染中均不再出现（`git grep` 为空） | 单元测试 | 全平台 | `fx-amounts-display.test.tsx` |
| a2 | 精度读取：同一页面多个 USD 行只发一次 `GET /currencies/USD`；读取中显示“…”，失败显示 `— USD` 与[重试]，重试成功后显示金额 | 单元测试 | 全平台 | 同上 |
| a3 | 发票详情：外币发票在币种旁显示 `即期 0.91234567（2026-07-01 v1）` 与会计币净额、税额、价税合计，行表多一列会计币金额；会计币发票无此区 | 单元测试 | 全平台 | 发票详情测试 |
| a4 | 账龄与未结项：EUR、USD、JPY 三组 KPI，EUR 在前；各组金额只来自该币种的 `totals`，没有跨币种合计 | 单元测试 | 全平台 | 报表测试 |
| a5 | 动作：引用 USD 未结项的核销、取消、冲销、贷项可预览与确认，不再出现“在 FX-08 后可用”；预览显示已实现差额合计（文字标明收益或损失） | 单元测试 | 全平台 | 动作测试 |
| b1 | 发票录入：选 USD → 预览显示汇率行与会计币净额、税额、价税合计 → 确认体带 `rate: {validFrom:"2026-07-01", version:1}`；改回 EUR 后汇率行消失、确认体无 `rate` | 单元测试 | 全平台 | 发票录入测试 |
| b2 | 缺汇率：7-03 无 USD 即期汇率时显示“2026-07-03 没有 USD 即期汇率”与[去录入汇率]，链接为 `/fx-rates?company=A&type=spot&currency=USD&from=2026-07-03` | 单元测试 | 全平台 | 同上 |
| b3 | 汇率更正：确认返回 `FX_RATE_STALE` 时自动重新预览一次、显示提示、不自动确认；再次确认带新版本 | 单元测试 | 全平台 | 同上 |
| b4 | 外币订单带入发票：币种随订单为 USD，金额带入；订单录入可选 USD 并保存；外币报价可转订单 | 单元测试 | 全平台 | 订单、报价测试 |
| b5 | 结算：选 USD 后未结项请求带 `currency=USD`，列表只有 USD 项；改币种时已选项先确认再清空；预览显示汇率行、会计币付款额与折扣额、已实现差额，不出现价税合计；确认体带 `rate` | 单元测试 | 全平台 | 结算测试 |
| b6 | 服务端：`GET /trade/open-items?currency=USD` 只返回 USD 项，游标翻页无重复、无遗漏；非法代码 `INVALID_INPUT`；不带参数时结果与改动前相同；OpenAPI 列出该参数 | 集成测试 | 全平台 | open-items HTTP 测试 |
| b7 | 预收付：可选 USD，预览显示汇率行与会计币预收/预付金额（`grossAccMinor`），不出现净额、税额；确认体带 `rate` | 单元测试 | 全平台 | 动作测试 |
| c1 | 导航：总账组顺序为 `ledger.title`、`ledger.detail`、`shell.taxSettlements`、**`shell.fxRevaluations`**、`close.title`（`App.test.tsx:379`），全局顺序同步插入；UI-14 测试更新后通过 | 单元测试 | 全平台 | `App.test.tsx` |
| c2 | 设置区：显示生效设置与修订号；保存新设置后修订号加一；`FX_SETTINGS_BACKDATED` 显示在生效日旁且焦点到该字段 | 单元测试 | 全平台 | `fx-revaluations.test.tsx` |
| c2a | 无当前设置：(i) 无任何修订时 `effective` 返回 `FX_POLICY_MISSING`，显示“今天没有生效的汇兑科目设置”与可用的新建表单，保存生效日为今天的设置后显示 `POST` 返回的修订号，重读后显示为当前设置；(ii) 只存有明天生效的修订时 `effective` 同样返回 `FX_POLICY_MISSING`，页面显示无当前设置的状态，不显示该修订的科目为当前设置；再保存一条后天生效的修订，显示返回的修订号与生效日，仍为无当前设置的状态；(iii) `effective` 返回 5xx 或网络失败时显示错误与[重试]、表单不可用、不出现无当前设置的文案 | 单元测试 | 全平台 | 同上 |
| c3 | 现金科目：列表首页 100 条、[加载更多] 后无重复；登记成功后出现在列表；`FX_CASH_CURRENCY` 显示在字段旁 | 单元测试 | 全平台 | 同上 |
| c3a | `GET /account-currencies`：空、1 条、101 条（两页）各返回正确的页与 `nextCursor`；另一法人的登记不可见；`limit` 越界 `INVALID_INPUT`；OpenAPI 列出 `get` | 集成测试 | 全平台 | `fx.test.ts` |
| c4 | 预览与确认：`items` 范围预览显示对象表（≤ 100 行）、`共 N 个对象` 提示、收益与损失合计（文字标明）；[确认重估] 带预览指纹；确认后历史首行为新运行，状态“有效”；`gl` 范围显示 `fx.preview.none` 且[确认重估]不可用 | 单元测试 | 全平台 | 同上 |
| c5 | 历史与取消：[明细] 分页显示运行行；[取消] 打开对话框，默认记账日为该运行记账日，`cancel/preview` 后显示冲销对象数，[确认取消] 后原行变“已取消”、新增“取消运行”行；`FX_REVALUATION_NOT_LATEST` 显示文案、对话框保留 | 单元测试 | 全平台 | 同上 |
| c6 | 地址：`?company=A&scope=cash&date=2026-07-31` 刷新后恢复范围与日期、不自动预览；切换法人清空预览 | 单元测试 | 全平台 | 同上 |
| x1 | 三个切片各自：切换语言、主题、教学开关不丢输入、不发写请求；教学关闭时提示不渲染；同一错误码中英文在 08a/08b 与 08c 之间一致 | 单元测试 | 全平台 | 各切片页面测试 |
| x2（FX-AC-19） | 键盘：08b——只用键盘完成 选 USD → 预览 → 确认 一张外币发票；08c——完成 设置 → 预览 → 确认重估 → 取消（对话框 Esc 后焦点回到该行[取消]） | e2e（慢测） | Linux，main Full `browser` 通道 | 08b 追加到现有 `trade-gui-*.slow.test.ts` 之一；08c `fx-revaluation-gui.slow.test.ts` |
| x3（FX-AC-19） | 各切片受影响页面在 zh/en × 红/绿 × 教学开/关、1440 与 390 宽截图；390 宽页面级 `scrollWidth <= innerWidth`；收益、损失用文字标明（截图可见） | R3 | Windows（D442 时段） | R3 输出 |
| x3a（FX-AC-19） | 键盘与焦点（同一时段，只跑 zh、红、教学开、1440）：逐步断言 `document.activeElement`，路径同 x2 | R3 | Windows（D442 时段） | R3 输出 |
| x4（FX-AC-20） | bundle：见“性能考虑” | R7 | 本机（D442 时段，按 D695）；Linux 见证据要求 | R7 输出 |

切片对应：08a = a1–a5、x1、x3、x3a（无键盘新路径时 x3a 只截图不断言焦点，PR 写明）、x4；08b = b1–b7、x1–x4；08c = c1–c6（含 c2a、c3a）、x1–x4。

## 性能考虑

- **bundle**：预算见 §11.4（gzip），按 D695 逐步构建实测，超出即停下报 TL，不改预算：
  - 首屏：08c ≤ +300 B（一条懒加载声明、一个 Route、一个 NavLink、两个键）；08a、08b 只改懒加载路由，首屏应 ±0（D815 情形）；
  - 08c 新路由 chunk ≤ 6 KB（约 400 行、约 40 键）；
  - 发票、结算路由 chunk：**08a 与 08b 合计**各 ≤ +2 KB（以 08a 开工时的 main 为基线；08b 用剩余额度，PR 写明 08a 已用多少）；订单、报价、调整、报表路由 chunk 各 ≤ +1 KB（§11.4 未列，按“显示格式 + 精度钩子”估算；超出停下报 TL）；
  - fx 代码与样式不进入非贸易、非重估的 chunk。
- **读**：精度每个（法人，币种）会话内只读一次；结算未结项仍每页 100 行，按币种的等值条件走现有索引前缀，开工时附 `EXPLAIN QUERY PLAN`，若出现全表扫描停下报 TL（加索引要迁移，超出本切片）；现金科目列表按主键 keyset，每页 100；重估页不预取明细。
- 重估的预览、确认耗时由 FX-10/11/12 的 F4 预算负责（D820），本切片不加 bench。

## 可读性

- 按[路线图 §5](../roadmap.md#5-团队流程) ①–⑥；新写的函数 ≤ 80 行、嵌套 ≤ 3 层。
- 请求与响应只用契约类型，从子路径导入（`@erp/core/contracts/fx`、`fx-revaluation`、`trade-documents`、`trade-reporting`，D814），不在前端重写 schema。
- 热点与净增上限：`App.tsx`（569）≤ +12（08c）；`labels.ts`（166）≤ +2（08c）；`TradeInvoiceDetail.tsx`（361）≤ +15，外币区拆到新文件（08a）；`invoice-entry-commands.ts`（255）≤ +25，币种与汇率行逻辑放 `trade-fx/`（08b）；`trade-labels.ts`（526）只增删本切片键；`FxRevaluations.tsx` ≤ 150 行，`fx-revaluation/` 每个文件 ≤ 200 行。
- 服务端三个 `trade-documents.ts` 热点：08b 只加一个查询字段与一个等值条件，不重排。

## 设计阶段质量项

- **UI**：`applicable`。线框、文案、教学、键盘、主题见 §11.2–§11.3 与设计决定；与线框的差异记入 D821。
- **功能边界**：`applicable`。页面不做汇率运算，只显示服务端的 `fx`；两处服务端补充各为一个参数或一个只读列表。
- **性能计划**：`applicable`。bundle 预算；读路径每页有界。
- **类型**：`applicable`。契约类型，子路径导入。

## 导航与历史

见设计决定 16（08c）。08a、08b 不新增路由与查询参数；[去录入汇率] 用 `Link`（`push`），后退回到录入页且草稿仍在（沿用现有草稿保存）。

## R3 对话框

08c 的取消与 08b 结算改币种的确认都用 `use-modal-dialog.ts`，非原生对话框，`scripts/r3/dialogs.mjs` 不需新增条目；发票“从订单带入”的 `window.confirm`（`invoice-entry-commands.ts:148`）不变。

## 夹具时间与 ID

- 一个法人 A，会计币 EUR（精度 2）；外币 USD（精度 2）、JPY（精度 0）。USD 即期 2026-07-01 v1 = 0.91234567；期末 2026-07-31 v1 = 0.92000000。发票 2026-07-01，结算 2026-07-15，重估日 2026-07-31；缺汇率用 2026-07-03。
- 单据与动作 ID 由页面 `crypto.randomUUID()` 生成，测试只断言形状；夹具里的往来方、科目代码沿用现有贸易 e2e 夹具。

## 受影响的 e2e 与文档

- “须随本任务改”（08a）：`packages/web/test/fx-interim-display.test.tsx:17-18`、`:171`、`:188`（断言反转后改写）。检索：`git grep -n -E "暂不显示|not shown yet|FX-08 后可用|after FX-08|amountsHidden|actionsUnavailable" -- packages scripts docs`，结果见“现状”与 `ui/trade-labels.ts:203`、`:466`（08b 删除）。
- “必须继续成立”：`trade-gui-*.slow.test.ts` 的会计币流程（金额格式不变）；`fx-rates-gui.slow.test.ts`。
- 受影响的文档：`git grep -l -E "汇率|exchange rate" -- docs README.md` 结果为空，`docs/` 没有外币页面；外币用户文档在 FX-08 三片合并后由 Knowledge Lead 补写（交给 RC 清单）。`design/fx-design.md` §15 FX-08 行同 PR 链接本书。

## 证据要求

| 验收 | 命令 | 取证位置 | 核对 |
| --- | --- | --- | --- |
| a1–a5、b1–b5、b7、c1–c6（含 c2a）、x1 | `npx vitest run <各切片页面测试> packages/web/test/App.test.tsx` | 本机 + CI（PR 层） | QA |
| b6、c3a | `npx vitest run <open-items HTTP 测试>`、`npx vitest run packages/infra/test/http/fx.test.ts` | 本机 + CI（PR 层） | QA |
| x2 | 慢测进入 `browser` 项目，在 main Full 的 `browser` 通道运行；权重写入 `scripts/test-shard-weights.json`（以 main 为底，只覆写本任务拥有的键，不提交整张重生成的表，见冲突域）；合并后第一次 Full 失败按现有规则立即修复 | main Full | QA |
| x3、x3a | R3 取证（参照 `scripts/r3/`，开工时在 PR 写明命令与上节夹具）；焦点断言与截图同一时段、同一构建 | 本机 D442 时段 | QA |
| x4 | 本机按 D695 两侧逐步构建后比较；D815：送审的确切 base 与 head 之间 Windows 实测每个 chunk 都 ±0 时不需要 Linux 运行，否则用 `bundle-measure.yml`（D818）取得 Linux 证据，工件须钉住同一个 head SHA | 本机 D442 时段 + Linux 工作流 | QA |
| 门禁 | `npm run typecheck`、`npx biome ci .`、`npm run check:boundaries`、`npm run build` | 本机 + CI | Reviewer |

## 设计自查

- [x] 1 事实断言有来源（见“现状”，按 `6275686`；开工时在实际 base 上重核行号）
- [x] 2 无迁移；08a 与 08b 共用文件已定为串行，08c 与两者只共用权重文件；与在途 INV-19 不相交；与 INV-18 只共用 `scripts/test-shard-weights.json`（各改自己拥有的键，后合并者以 main 为底叠加）
- [x] 3 依赖与 [§15](../fx-design.md#15-切片问题-12des-4d747) 一致（FX-06、FX-07），另依赖 FX-03 的币种读取
- [x] 4 错误码与 `fx-errors.ts` 同名
- [x] 5 验收与 FX-AC-19、20 对应；慢测、R3、R7 的证据环境分别写明
- [x] 6 共享单文件（`App.tsx`、`labels.ts`、`App.test.tsx`、权重文件、`trade-labels.ts`）已列入冲突域
- [x] 7 “可读性”一节列出热点与净增
- [x] 8 设计阶段质量项已填
- [x] 9 证据要求逐条写明
- [x] 10 与 §11.2 的差异（预览前 100、历史无对象数与增量合计、账龄无会计币列）已记入 D821，补齐归 FX-13
- [x] 11 无钉版本；只用虚构数据
