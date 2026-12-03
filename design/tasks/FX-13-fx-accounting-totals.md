# FX-13 外币：账龄会计币金额、重估运行合计与预览翻页

- Sprint：S37 及以后（[外币设计 §11.2](../fx-design.md#11-界面问题-10des-7)、[§12](../fx-design.md#12-性能问题-11d745)、[§15](../fx-design.md#15-切片问题-12des-4d747)）　来源：[FX-08 任务书](FX-08-fx-documents-revaluation-ui.md)设计决定 3 与“不在范围”，D821 把与 §11.2 线框的三处差异归入本任务
- 依赖：FX-08a（[#587](https://github.com/lingshf/ai-native-erp/pull/587)，`f4882f8`，已合并）；FX-08c（在途，13b 等它合并）
- **拆为两个切片（D828）**，各自一个 PR、一份验收：

  | 切片 | 内容 | 建议分支 | 前置 | 可并行 |
  | --- | --- | --- | --- | --- |
  | **FX-13a** | 账龄：每行与按币种合计加会计币余额，报表加跨币种的会计币总额；页面显示 | `fx-13a-ageing-accounting` | 无（08a 已合并） | 与 FX-08b、FX-08c 并行 |
  | **FX-13b** | 重估：运行列表加对象数与汇兑损益合计；预览可翻页；重估页的历史区与预览区显示 | `fx-13b-revaluation-totals` | **FX-08c 合并**（共用重估页文件） | 与 FX-13a 并行 |

- 两个切片都**无迁移**，不占 D685 迁移槽；都需要 D442 本机时段（R3、R7）。
- 类型：服务 + 契约 + 页面　优先级：P3

## 收集到的偏差（D821 之后）

| 来源 | 偏差 | 本任务的处理 |
| --- | --- | --- |
| FX-08 设计决定 3（D821） | 账龄 KPI 只按币种分组，没有会计币合计列（§11.2“另加会计币合计列”） | 13a |
| FX-08 “不在范围”（D821） | 运行列表没有对象数与增量合计（§11.2 历史列“对象数、增量合计”） | 13b |
| FX-08 “不在范围”（D821） | 预览只返回前 100 个对象，不能翻页（§11.2“首 100 行，可翻页”） | 13b |
| #587 正文 | 已实现损益按“正数为收益”显示；AP 贷方余额冲销的方向可能显示反，修正要服务端给方向标记 | **不在本任务**：与 §11.2 无关，属已实现差额口径；列为待办，见“不在范围” |
| #587 正文 | 新增 `fx/currency-scale-failure.tsx`、权重键 `fx-interim-display` 改名为 `fx-amounts-display`、D824 打包放行 | 无需处理；13a 的报表路由预算以 08a 合并后的 main 为基线 |
| FX-08c PR（未开） | 待 08c 开 PR 后收集 | 13b 开工时读 08c 的 PR 正文与 D826，偏差在 13b 的 PR 里逐条列出处理；若影响本书验收，先报 PO 修订本书 |

## 冲突域（逐个列文件）

**FX-13a**
- 契约：`packages/core/src/contracts/trade-reporting.ts`——`tradeReportItemSchema` 加 `remainingAccGrossMinor`（`tradeItemDetailSchema.selected` 复用同一 schema，随之出现）；`tradeReportSchema.totals[]` 每项加 `accGrossMinor`；`tradeReportSchema` 加 `accountingTotal: {currency, grossMinor}`；OpenAPI 同步（`contracts/openapi/` 中报表那份）。
- 存储：`packages/infra/src/storage/trade-reporting-projection.ts`（明细投影加 `balance_acc`，复用聚合分支已有的 `accountingBalance` 与 `fx-amounts-reads.ts` 的 `fxBalanceSql`、`fxLaterUnrealizedCte`）、`trade-reporting-rows.ts`（行映射）、`trade-reporting.ts`（合计与快照）。
- 应用：若报表服务在 core 中组装合计或快照，改对应的 `packages/core/src/application/trade-reporting*.ts`（开工时用 `git grep -n "snapshot" -- packages/core/src/application` 确认位置并在 PR 列出）。
- 页面：`packages/web/src/trade-reports/open-items-view.tsx`、`item-detail.tsx`、`use-company-reports.ts`；`packages/web/src/ui/trade-report-labels.ts`（新键）。
- 测试：追加到现有报表的存储、HTTP 与页面测试；`scripts/test-shard-weights.json` 只在改动已有慢测或新增测试文件时，按 D821 规则覆写本切片拥有的键。
- **不涉及**：迁移、核对（`trade-reporting-reconciliation.ts` 只读不改）、重估、单据录入（FX-08b）、`App.tsx`、`labels.ts`。

**FX-13b**
- 契约：`packages/core/src/contracts/fx-revaluation.ts`——`fxRevaluationRunSchema` 加 `objectCount`、`gainMinor`、`lossMinor`；预览请求加可选 `cursor`、`fingerprint`，预览响应加 `nextCursor`；OpenAPI `contracts/openapi/fx-revaluation.ts` 同步。
- 应用：`packages/core/src/application/fx-revaluation.ts`（`preview` 的分页与指纹核对、`checkedRequest`）；`fx-revaluation-plan.ts` 只在需要导出 `postedTotals` 口径时改（不改计划与指纹的内容）。
- 存储：`packages/infra/src/storage/fx-revaluation-runs.ts`（`runSelect`、`runView` 加三个字段）。
- HTTP：`packages/infra/src/http/fx-revaluation.ts`（透传预览的两个新字段）。
- 页面：08c 的重估页历史区与预览区文件（`packages/web/src/fx-revaluation/` 中对应文件，08c 合并后定名）、`packages/web/src/ui/fx-revaluation-labels.ts`（新键）；测试追加到 `packages/web/test/fx-revaluations.test.tsx`，e2e 追加到 `packages/infra/test/http/fx-revaluation-gui.slow.test.ts`（权重按 D821 只覆写这一个键）。
- bench：`packages/infra/bench/fx.ts`（F4 加第 2 页预览与运行列表两项计时，见“性能考虑”）。
- **不涉及**：迁移、重估计划与指纹内容（FX-07/11/12 的冲突域，D820）、U 存储、核对、账龄（13a）、`App.tsx`、`labels.ts`。

**两片之间与在途任务**：13a 与 13b 文件不相交（只可能共用 `scripts/test-shard-weights.json` 与 `CHANGELOG.md`）。13a 与 08b 不相交（08b 改 `trade-documents` 的未结项查询与结算页，不碰报表）。13b 与 08c 共用重估页与 `fx-revaluation-labels.ts`，所以等 08c 合并后再派。权重文件按 D821：后合并者以 rebase 后 main 上的表为底，只覆写本切片拥有的键，过 `node scripts/ci.ts weights-check`。

## 现状（main `f4882f8`）

- **账龄行**（`contracts/trade-reporting.ts:27-50`）：只有原币的 `remainingNet/Tax/GrossMinor`、`currency`、`ageingBucket`；`totals[]`（`:58-73`）按币种给原币的发票、各账龄段、贷项、预收付合计；查询 `limit` ≤ 500、`cursor`、`snapshot`（`:20-25`）。
- **会计币余额已有算法**：`trade-reporting-projection.ts` 的聚合分支（`detail: false`）已按 §6.1、§9 算 `balance_acc`（会计币项直接取原币余额，外币项取 H 剩余 + 截止日的 U，CASE 只走匹配分支，会计币项不读旁表），供核对使用；明细分支（`detail: true`）没有这一列。外币项缺旁表行时，报表入口先 `assertFxItemSources` 报 `FX_ITEM_SOURCE_MISSING`（`trade-reporting.ts:24`、`:60`）。
- **页面**：`trade-reports/use-company-reports.ts:15-19` 按 08a 的规则排序币种组（会计币在前，外币按代码升序）；KPI 只显示各组原币金额。
- **运行列表**（`storage/fx-revaluation-runs.ts:9-26`）：`runSelect` 读运行、取消它的运行与凭证号，没有对象数与合计；分页每页 ≤ 100（`RUNS_LIMIT`），按 `recorded_at, run_id` 降序 keyset。
- **运行行**（迁移 028）：`fx_revaluation_lines` 主键 `(company_id, run_id, object_kind, object_id)`，WITHOUT ROWID；`delta_acc_minor` 由 CHECK 约束等于目标减原值。取消运行不写行（`fx-revaluation-plan.ts` `planCancel` 的 `lines: []`），只写反向凭证与负的 U。030 删了按对象的二级索引，主键前缀 `(company_id, run_id)` 仍可按运行范围扫描。
- **预览汇总**：`fx-revaluation-plan.ts:57-65` `postedTotals` 以凭证为准——收益 = 设置中未实现收益科目的贷方合计，损失 = 未实现损失科目的借方合计；`summary.objectCount` = 行数。
- **预览**（`application/fx-revaluation.ts:70-76`）：每次都重算整份计划，只返回 `lines.slice(0, 100)`；指纹覆盖全部行、汇率键、设置与凭证计划（`fx-revaluation-plan.ts` `planRun`）。确认时重算并比对指纹，不符报 `FX_RATE_STALE`（`fx-revaluation.ts` `matching`）。
- **运行明细**：`GET …/:run/lines` 按 `object_id` keyset，每页 ≤ 500（`fx-revaluation-runs.ts:69-79`）。

## 设计决定（产品负责人，D828）

1. **拆两片**：13a 账龄（服务 + 页面），13b 重估（服务 + 页面）。13a 现在可派；13b 等 08c 合并。两片都无迁移。
2. **行的会计币余额**：`remainingAccGrossMinor` = 截止日该项的会计币余额，口径与核对的子账完全相同（§6.1、§9：H 剩余 + 截止日 U；会计币项等于 `remainingGrossMinor`）。只给价税合计一列，不拆净额与税额（旁表的 H、U 按项记，没有净额、税额的会计币拆分）。符号与同一行的 `remainingGrossMinor` 相同。
3. **按币种合计**：`totals[].accGrossMinor` = 该币种在筛选范围内全部未结项（发票、贷项、预收付）的 `remainingAccGrossMinor` 之和，与该组原币合计同一范围、同一符号规则。账龄段只给原币，不给会计币的分段（§11.2 只要一列合计）。
4. **跨币种总额**：报表加 `accountingTotal: {currency: 法人会计币, grossMinor}` = 各组 `accGrossMinor` 之和。这是页面上唯一一个跨币种相加的数；原币仍不跨币种相加（FX-08 a4 继续成立）。
5. **快照**：`snapshot` 指纹把三个新字段计入；同一 `snapshot` 翻页时会计币金额不变，数据变化后旧 `snapshot` 按现有规则失效。
6. **运行合计**：运行列表每项加 `objectCount`、`gainMinor`、`lossMinor`，读时计算，不存列（无迁移）。
   - 确认运行：`objectCount` = 该运行的行数；`gainMinor`、`lossMinor` 用与预览 `summary` 相同的口径（`postedTotals`：本运行凭证中，按运行的 `settingsRevision` 所指设置，未实现收益科目的贷方合计、未实现损失科目的借方合计），所以历史行与确认前看到的预览汇总一致。
   - 取消运行：`objectCount` = 被取消运行的行数；`gainMinor`、`lossMinor` 按同一口径算它自己的反向凭证，各为被取消运行同名字段的相反数（如原运行收益 0、损失 100，取消运行为收益 0、损失 −100），两者相加为 0。
   - 页面“增量合计”列显示 `gainMinor − lossMinor`（正数为收益，与 #587 的已实现损益同一显示约定），悬停或明细显示收益、损失两数。
7. **预览翻页**：预览请求加可选 `cursor`（上一页最后一个 `objectId`）与 `fingerprint`。带 `cursor` 时必须带 `fingerprint`，服务端重算整份计划，指纹不符报 `FX_RATE_STALE`（与确认同一规则，页面提示重新预览）；相符则返回 `objectId` 大于 `cursor` 的前 100 个对象和 `nextCursor`（最后一页为 `null`）。`summary`、`objectCount`、`fingerprint` 每页相同。对象按 `objectId` 升序，与运行明细的顺序一致（开工时核对当前 `lines` 的顺序；若不是 `objectId` 升序，在返回前排序，不改指纹的内容与顺序）。不缓存计划：单用户、本机，每页重算的成本由 F4 预览预算约束。
8. **方向标记不在本任务**：#587 记下的已实现损益方向问题不并入 FX-13（与 §11.2 无关，且改已实现差额的契约），在 README 另列待办 FX-14。

## 入口参数与异常

| 码 | 场合 | 页面处理 |
| --- | --- | --- |
| `FX_ITEM_SOURCE_MISSING` | 账龄（13a，现有） | 现有提示，不变 |
| `FX_RATE_STALE` | 预览翻页时数据或汇率已变（13b，新场合） | “预览已变化，请重新预览”，按钮回到第一页重算 |
| `VALIDATION`（`fingerprint`、`cursor`） | 带 `cursor` 不带 `fingerprint`，或格式不符（13b） | 不应出现；页面只用服务端给的值 |

## 不在范围

- 账龄各段的会计币分段金额；净额、税额的会计币拆分。
- 已实现损益的方向标记（FX-14 待办）。
- 存储运行合计的列或表（读时计算达不到预算时停下报 TL，加迁移要另立任务并占 D685 槽）。
- 预览计划缓存；重估计划、指纹内容与 U 存储的任何改动（FX-07/11/12 的冲突域）。
- FX-09（OQ-06，等用户决定）；报告币。

## 验收标准

| 编号 | 标准 | 证据 | 平台 | 测试 |
| --- | --- | --- | --- | --- |
| a1 | 账龄行 `remainingAccGrossMinor`：会计币项等于 `remainingGrossMinor`；USD 发票部分结算后，等于 H 剩余 + 截止日 U（夹具给出期望数）；截止日之后的 U 不计入 | 存储测试 | 全平台 | 报表存储测试 |
| a2 | `totals[].accGrossMinor` 按币种等于该组行的会计币之和（含贷项、预收付）；`accountingTotal.grossMinor` 等于各组之和；`accountingTotal.currency` 为法人会计币 | 存储 + HTTP 测试 | 全平台 | 报表测试 |
| a3 | 一致性：不筛选往来方时，AR、AP 各自的 `accountingTotal.grossMinor` 与同一截止日核对的子账会计币合计相等（按核对的 `debitMinusCredit` 基础换算符号，测试写明换算） | 存储测试 | 全平台 | 报表测试 |
| a4 | 快照：夹具的行会计币余额各不相同，分两页；同一 `snapshot` 下第 1、2 页的报表级合计（`totals[].accGrossMinor` 与 `accountingTotal`）完全相同，每页各行的 `remainingAccGrossMinor` 分别等于夹具对该行的期望值；夹具在两页之间新增一笔结算后，用旧 `snapshot` 翻页按现有规则失效 | HTTP 测试 | 全平台 | 报表 HTTP 测试 |
| a5 | 页面：每个币种组显示原币合计和“会计币 EUR”合计；报表顶部显示一个跨币种的会计币总额；行与明细显示会计币余额列；只有会计币时界面与现状一致（不重复显示同一个数） | 页面测试 | 全平台 | 报表页面测试 |
| b1 | 运行列表：确认运行的 `objectCount` 等于其行数，`gainMinor`、`lossMinor` 等于确认前预览的 `summary` 同名字段 | 存储 + HTTP 测试 | 全平台 | fx-revaluation 测试 |
| b2 | 取消运行：`objectCount` 等于被取消运行的行数；`gainMinor`、`lossMinor` 分别等于被取消运行同名字段的相反数（夹具含只有损失的运行：收益 0、损失 100 → 取消为 0、−100） | 存储 + HTTP 测试 | 全平台 | fx-revaluation 测试 |
| b3 | 预览翻页：250 个对象的夹具分 3 页（100、100、50），三页 `objectId` 无重复、无遗漏、升序，与确认后 `…/lines` 读出的对象序列一致；每页 `summary`、`objectCount`、`fingerprint` 相同；末页 `nextCursor` 为 `null` | HTTP 测试 | 全平台 | fx-revaluation HTTP 测试 |
| b4 | 预览翻页的失效：两页之间新增一个汇率版本后，带旧 `fingerprint` 翻页返回 `FX_RATE_STALE`；带 `cursor` 不带 `fingerprint` 返回校验错误 | HTTP 测试 | 全平台 | fx-revaluation HTTP 测试 |
| b5 | 页面：历史区有“对象数”“增量合计”两列；取消运行的增量合计是被取消运行增量合计的相反数（只有损失的运行显示 −100，其取消显示 +100；增量为 0 的运行取消后仍为 0），收益、损失两个分量分别带符号断言；预览区超过 100 个对象时有“下一页”，翻页失效时按上节提示并回到第一页 | 页面测试 | 全平台 | `fx-revaluations.test.tsx` |
| x1 | 中英文案齐全，键无遗漏；新数字列右对齐，红、绿两种主题下可读 | 页面测试 + R3 截图 | 全平台；截图本机 | 页面测试 |
| x2 | e2e：13b 在 `fx-revaluation-gui.slow.test.ts` 追加一次“预览翻到第 2 页 → 确认 → 历史显示对象数与增量合计”；13a 在现有报表慢测追加一个外币项的会计币余额断言 | 慢测 | main Full `browser` 通道 | 慢测 |
| x3 | 键盘：预览“下一页”可用 Tab 到达、Enter 触发，翻页后焦点留在表格标题；R3 截图 | R3 | 本机 D442 时段 | R3 |
| x4 | 性能：见“性能考虑” | bench | Linux CI | `packages/infra/bench/fx.ts` |
| x5 | bundle：见“性能考虑” | R7 | 本机（D442 时段，按 D695）；Linux 见证据要求 | R7 输出 |

切片对应：13a = a1–a5、x1、x2（报表那条）、x4（F5）、x5；13b = b1–b5、x1、x2（重估那条）、x3、x4（F4）、x5。

## 性能考虑

- **13a（读）**：F5（现有核对与账龄基准，[§12](../fx-design.md#12-性能问题-11d745)）预算不变。明细每页 ≤ 500 行，每行多一次 CASE：会计币项不读旁表，外币项按主键读 H 与截止日 U（与聚合分支同一 SQL 片段）。合计复用聚合分支已有的 `balance_acc`，不加第二遍扫描。开工时对明细查询附 `EXPLAIN QUERY PLAN`；F5 任一项超过预算即停下报 TL，不改预算。
- **13b（读）**：
  - 运行列表每页 ≤ 100 个运行，每个运行按主键前缀 `(company_id, run_id)` 计数行、按凭证号读凭证行求和。F4 夹具在完成其第 28 次运行后加测运行列表首页，沿用现有基准的抽样（`trade-http.ts` 的 `warmups` = 4 次预热、`samples` = 24 次计时请求）：热读 p95 ≤ 1,000 ms（§12 热读上限）。超出即停下报 TL；存列方案要迁移，不在本任务。
  - 预览第 2 页：F4 加测“带 `cursor` 与 `fingerprint` 的预览”，同样 4 次预热、24 次计时请求，p95 ≤ 2,000 ms（与第 1 页同一预算，D820）。取得 `cursor` 与 `fingerprint` 的第 1 页请求是准备步骤，不计入第 2 页的计时。第 1 页与确认的现有预算与增长门槛不变。
- **bundle**：gzip，按 D695 逐步构建实测，超出即停下报 TL，不改预算：
  - 首屏 ±0（两片都只改懒加载路由）；
  - 13a：报表路由 chunk ≤ +600 B（三处显示与约 6 个键），以 13a 开工时的 main 为基线；其余路由 ±0；
  - 13b：重估页 chunk ≤ +800 B（两列、翻页与约 8 个键），以 08c 合并后的 main 为基线（08c 的预算见 D827：该 chunk ≤ 9,728 B）；`FxRates`、`_fx-api` 共享 chunk ±0；其余路由 ±0；
  - D815：送审的确切 base 与 head 之间 Windows 实测每个 chunk 都 ±0 时不需要 Linux 运行，否则用 `bundle-measure.yml`（D818）取得 Linux 证据，工件须钉住同一个 head SHA。

## 可读性

- 按[路线图 §5](../roadmap.md#5-团队流程) ①–⑥；新写的函数 ≤ 80 行、嵌套 ≤ 3 层。
- 请求与响应只用契约类型，从子路径导入（`@erp/core/contracts/trade-reporting`、`fx-revaluation`，D814）。
- 热点与净增上限：`trade-reporting-projection.ts`（95）≤ +15，会计币片段复用现有 `accountingBalance`，不复制 SQL；`fx-revaluation-runs.ts`（79）≤ +20；`application/fx-revaluation.ts` 预览分页 ≤ +20；`open-items-view.tsx`（162）≤ +25，超出则把会计币合计拆为新组件；08c 的重估页文件按其书中每个文件 ≤ 200 行的上限。

## 设计阶段质量项

- **UI**：`applicable`。§11.2 线框的三处差异由本任务补齐；文案、主题、键盘见验收 x1、x3。
- **功能边界**：`applicable`。会计币金额与运行合计都由服务端算，页面只显示；口径分别与核对子账、预览汇总相同，不新造算法。
- **性能计划**：`applicable`。F5 不变；F4 加两项计时（预览第 2 页、运行列表）；bundle 预算按片给出。
- **类型**：`applicable`。契约类型，子路径导入。

## 导航与历史

13a 不新增查询参数。13b 预览页码不进地址（预览是一次性计算，刷新即回第一页）；历史区沿用 08c 的地址与后退规则。

## R3 对话框

不新增对话框；13b 沿用 08c 的确认与取消对话框。

## 夹具时间与 ID

- 沿用 [FX-08 的夹具](FX-08-fx-documents-revaluation-ui.md#夹具时间与-id)：法人 A，会计币 EUR（精度 2）；USD（精度 2）、JPY（精度 0）；USD 即期 2026-07-01 v1 = 0.91234567，期末 2026-07-31 v1 = 0.92000000；重估日 2026-07-31。
- a1：USD 发票 2026-07-01，2026-07-15 部分结算，2026-07-31 重估，截止日分别取 2026-07-30 与 2026-07-31（前者不含重估的 U）。期望值在测试中用上述汇率算出并写明算式。
- b3：250 个 USD AR 未结项；b4 在两页之间登记 USD 期末 2026-07-31 v2。
- ID 只断言形状；往来方、科目代码沿用现有贸易与重估测试夹具。

## 受影响的 e2e 与文档

- “必须继续成立”：FX-08 a4（原币不跨币种相加）；核对的全部现有测试（只读口径，不改）；F4 第 1 页预览与确认的预算与增长门槛（D820）。
- 检索：`git grep -n -E "totals|accGross|objectCount" -- packages/web/src/trade-reports packages/web/src/fx-revaluation` 开工时核对调用方。
- 文档：`design/fx-design.md` §15 加 FX-13 行（本 PR）；外币用户文档由 Knowledge Lead 在 FX-08 三片合并后补写时一并写入会计币合计与翻页（交给 RC 清单）。

## 证据要求

| 验收 | 命令 | 取证位置 | 核对 |
| --- | --- | --- | --- |
| a1–a5、b1–b5、x1 | `npx vitest run <报表存储、HTTP、页面测试>`；`npx vitest run packages/infra/test/http/fx-revaluation*.test.ts packages/web/test/fx-revaluations.test.tsx` | 本机 + CI（PR 层） | QA |
| x2 | 慢测在 main Full 的 `browser` 通道运行；合并前按 D825 在 Windows 本机对 PR 的确切 head 运行并贴收据，或按 D869 对该 head 手动触发 `Full` 并贴运行链接与 tested SHA；权重按 D821 只覆写本切片拥有的键 | 本机 + main Full | QA |
| x3、x1 截图 | R3 取证（参照 `scripts/r3/`，PR 写明命令与夹具） | 本机 D442 时段 | QA |
| x4 | Bench 工作流（Linux）：13a 附 F5 全部项；13b 附 F4 第 1、2 页预览、确认与运行列表的 p95 | Linux CI | QA |
| x5 | 本机按 D695 两侧逐步构建后比较；D815 情形之外用 `bundle-measure.yml`（D818），工件钉住同一个 head SHA | 本机 D442 时段 + Linux 工作流 | QA |
| 门禁 | `npm run typecheck`、`npx biome ci .`、`npm run check:boundaries`、`npm run build` | 本机 + CI | Reviewer |

## 设计自查

- [x] 1 事实断言有来源（见“现状”，按 `f4882f8`；开工时在实际 base 上重核行号）
- [x] 2 无迁移；13a 与 13b 文件不相交；13a 与 08b 不相交；13b 等 08c 合并；权重文件按 D821
- [x] 3 依赖与 [§15](../fx-design.md#15-切片问题-12des-4d747) 一致（FX-08a、FX-08c）
- [x] 4 错误码沿用 `fx-errors.ts` 现有码，不新增
- [x] 5 会计币口径与核对子账相同（a3 验证），运行合计与预览汇总相同（b1 验证）
- [x] 6 共享单文件（权重文件、`CHANGELOG.md`、08c 的重估页文件）已列入冲突域
- [x] 7 “可读性”一节列出热点与净增
- [x] 8 设计阶段质量项已填
- [x] 9 证据要求逐条写明
- [x] 10 FX-08c 的偏差待其 PR 开出后在 13b 开工时收集（见“收集到的偏差”）
- [x] 11 无钉版本；只用虚构数据
