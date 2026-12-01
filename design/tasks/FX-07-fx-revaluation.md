# FX-07 外币：重估（三个范围）、`FX` 适配器、核对计入 `FX`

- Sprint：S37 及以后（[外币设计](../fx-design.md) §7、§9、§13.4；[S36 计划](S36.md#s36-期间决定) D684、D738、D740、D749、D770–D772、D793）　依赖：**FX-06 合并**（外币结算与动作、`FxSettlementRepository`、`trade-settlement-fx.ts` / `trade-action-fx.ts`、`latestFxSettingsUse` 的真实查询、导出的 `allocate`）　建议分支：`fx-07-fx-revaluation`
- **迁移**：加迁移 C，编号 **028**（`027-inventory-counts.sql` 是 main 上最新的迁移）。D685：开工前确认没有其他加迁移的切片在途（`gh pr list` 与 TL 排期；INV-15/16/17、FX-06、DEP-390 都不加迁移）；FX-07 在途期间，TL 不派其他加迁移的切片。若合并前别的迁移先占了 028，就顺延到下一个号，同时改 `migrations.ts` 的文件名与常量。
- 冲突域（逐个列文件）：
  - 新增迁移：`packages/infra/migrations/sqlite/028-fx-revaluation.sql`；修改 `packages/infra/src/storage/migrations.ts`（`filenames` `:114-116` 之后追加、版本常量 `:122-124` 旁加 `fxRevaluationMigrationVersion`、表与触发器名单同 `fxNames` `:182-189` 的写法）；
  - 新增 core：`application/fx-revaluation.ts`（预览、确认、取消的编排）、`application/fx-revaluation-objects.ts`（三个范围的对象、截至 D 的余额与基准、增量）、`application/fx-revaluation-repository.ts`（端口 `FxRevaluationRepository` 与行类型）、`application/fx-revaluation-guard.ts`（`FX_SETTLEMENT_BEFORE_REVALUATION` 的检查函数，供 FX-06 的结算与动作调用）、`contracts/fx-revaluation.ts`；
  - 新增 infra：`storage/fx-revaluation.ts`（`fxRevaluationRepository(db)`）、`http/fx-revaluation.ts`（路由）；
  - 修改（共享单文件）：
    - core `application/posting-adapters.ts:9-11`（加 `FX: ["AP","AR"]`）；
    - core `application/journals.ts:24-27`（`adapterPeriodModules` 加 `["FX", ["trade"]]`；§15 写的 `:90` 是 `adapter()` 的取用处，不改）；
    - core `application/fx-errors.ts`（加 `FX_REVALUATION_DUPLICATE`、`FX_REVALUATION_NOT_LATEST`、`FX_REVALUATION_IN_USE`、`FX_SETTLEMENT_BEFORE_REVALUATION`）；
    - core `application/master-data.ts:61-62`（extends 列表加 `FxRevaluationRepository`）、`application/index.ts:44-47` 旁（导出）、`contracts/index.ts:9,17` 旁（导入 `fxRevaluationOpenApi` 并导出）；
    - infra `storage/master-data.ts:42-43` 旁（展开 `...fxRevaluationRepository(db)`）；
    - **生产接线（照 tax 服务的写法，评审 #552）**：core `application/use-cases.ts`（`ApplicationServices` 加 `fxRevaluation` `:16-58` 一带、`applicationLanes` 加各方法的执行道 `:97-141` 一带：预览、历史、行为 `heavy` 或 `light`，确认与取消为 `write`，取值由开发者照 `taxSettlementLanes` 定并在 PR 说明）；infra `workers/entry.ts:43-52`（构造 `FxRevaluationService`，同 `:49` 的 `tax`）、`workers/executor.ts`（`bind("fxRevaluation", …)` 各方法，同 `:334` 的 `tax` 块）、`workers/protocol.ts:29`（`FX_ERROR_PARAMS` 补新错误的参数名，如 `runId`、`objects`、`revaluationDate`，否则跨 worker 时被丢弃）；`http/index.ts`（导入 `:21-22` 一带、API 选项 `:48-49` 一带加 `fxRevaluation`、注册 `:152-153` 一带）；
    - infra `storage/trade-reporting-reconciliation.ts:59`（`other_entries` 谓词加 `FX`）与 `:75-76` 注释；
    - infra `storage/fx-rates.ts`（`latestFxSettingsUse`，FX-06 改为真实查询后再并入重估运行）；
    - FX-06 新增的 `application/trade-settlement-fx.ts`、`application/trade-action-fx.ts`（各加一处对 `fx-revaluation-guard.ts` 的调用，不改份额逻辑）；
  - 新增测试：`packages/infra/test/fx-revaluation-migration.test.ts`、`packages/infra/test/fx-revaluation.test.ts`、`packages/infra/test/fx-revaluation-batches.test.ts`、`packages/infra/test/fx-revaluation-cancel.test.ts`、`packages/infra/test/fx-reconciliation-revaluation.test.ts`、`packages/infra/test/http/fx-revaluation.test.ts`；`scripts/test-shard-weights.json` 追加；
  - **不涉及**：`packages/web/`（重估页归 FX-08）；`application/trade-documents.ts`（检查放在 FX-06 的两个外币文件里，热点不再增长）；报告币（FX-09）；bench（FX-10 的 F4）。
- 与在途工作的冲突：FX-06 未合并前不能开工（上列 FX-06 文件尚不存在）；INV-15/16/17 不碰上列文件；DEP-390 只改依赖清单。
- 类型：迁移 + 服务 + 契约 + HTTP + 仓库端口　优先级：P2

## 现状（main `21046cb`；开工时在 FX-06 合并后的 base 上重核行号）

- 迁移：最新 `027-inventory-counts.sql`；登记在 `packages/infra/src/storage/migrations.ts:114-116`，版本常量 `:122-124`，FX 表名单 `:182-189`。
- U 流水表（FX-04，`026-fx-amounts.sql:55-64`）：`fx_unrealized_entries` 的 `source_kind` 已允许 `'revaluation'`，主键（法人，项，来源种类，来源号，损益科目，维度键），`amount_acc_minor <> 0`，只增不改不删（`:128-129`）。写入 `insertFxUnrealizedEntries`（`storage/fx-amounts.ts:137`）；截至 cutoff 的 U 读取（`storage/fx-amounts-reads.ts:33`、`:106`）。
- 领域（FX-01）：`revaluationDelta`（`domain/fx-revaluation.ts:54-67`）、`packRevaluationJournals`（`:206-226`，`REVALUATION_MAX_LINES = 500` `:14`）；分段分摊 `allocate` 由 FX-06 导出（`:42`）。
- 适配器：`posting-adapters.ts:9-11` 只有 `TRADE`、`LEGACY`、`TAX`；`journals.ts:24-27` 只给 `TRADE`、`TAX` 期间模块；`adapter()` 对未登记模块报 `journalError("adapter","manual")`（`:90-91`）。
- 核对：`trade-reporting-reconciliation.ts:59` 的 `json_extract(r.result,'$.module') IS NOT 'TRADE'`，`FX` 凭证现在会落入 `otherSourceMinor`；开头先 `assertFxItemSources`（`:31`）。
- 设置：`fx-settings.ts:100` 用 `latestFxSettingsUse` 判断 `FX_SETTINGS_BACKDATED`；存储在 FX-06 前固定返回 `null`（`storage/fx-rates.ts:208-211`）。设置读取 `:181`（生效日 ≤ 日期、修订号最大）。
- 汇率：`fx_rates.rate_type` 取 `'closing'`（`025-fx-rates.sql`；设计 §4.2 `fx-design.md:80`）；预览与确认指纹不同报 `FX_RATE_STALE`（`fx-design.md:88`；错误码 `fx-errors.ts:11`），同 TAX 的做法（`tax-settlement.ts:209`）。
- 现有错误码（`fx-errors.ts`）：`FX_RATE_MISSING`、`FX_POLICY_MISSING`、`FX_ITEM_SOURCE_MISSING`、`FX_RATE_STALE` 等；`FX_REVALUATION_*` 与 `FX_SETTLEMENT_BEFORE_REVALUATION` 尚无。
- 路由：`infra/src/http/fx.ts`，`base = /api/v1/companies/:company`，现有 `currencies`、`fx-rates`、`account-currencies`、`fx-settings`；注册在 `http/index.ts:21`。

## 设计决定（产品负责人）

计算、批次规则、截至口径照 [§7](../fx-design.md#7-重估问题-5)（D738、D740、D749、D772）与 [§13.4](../fx-design.md#134-迁移-cfx-07重估)，本书只补落地细节；与设计冲突时以设计为准，并回报 PO。

### 迁移 028

- 三表照 §13.4：`fx_revaluation_runs`、`fx_revaluation_lines`、`fx_revaluation_journals`。补：
  - `fx_revaluation_runs.cancels` 外键到同表（法人，运行号）；取消运行的 `scope` 与原运行相同（服务端保证，测试断言）。
  - `fx_revaluation_lines` 外键到 `fx_revaluation_runs`；`object_kind='item'` 只出现在 `scope='items'` 的运行（服务端保证）。
  - 三表只增不改不删（同 `026-fx-amounts.sql:128-129` 的触发器写法）。
  - 索引：`fx_revaluation_runs(company_id,scope,revaluation_date)` 供重复与最新检查；`fx_revaluation_lines(company_id,object_kind,object_id)` 供“对象最近一次有效重估日”与取消检查。
- 不回填；现有法人三表为空。
- 升级对照照 §13.6（FX-AC-17）：紧邻（027 → 028）与全链（020 → … → 027 → 028）两条路径，核对与账龄 O₁ = O₂ 逐字段，业务表逐行哈希不变，`foreign_key_check`、`integrity_check` 通过。

### 端点

全部在 `base` 下，契约放 `contracts/fx-revaluation.ts`：

| 方法与路径 | 请求 | 响应 |
| --- | --- | --- |
| `POST /fx-revaluations/preview` | `{ scope, revaluationDate }` | 汇总（对象数、收益合计、损失合计、凭证张数与每张行数、每种原币所用期末汇率的键与值、`settingsRevision`）、前 100 个对象（按对象号排序，含原币余额、目标、基准、增量）与对象总数、`fingerprint`；无对象时 `empty: true`，**仍带 `fingerprint`**（D796） |
| `POST /fx-revaluations` | `{ scope, revaluationDate, fingerprint }` | 运行回执（运行号、`boundarySequence`、凭证号列表、汇总）；空计划且指纹相符时 `runId: null`，不写入 |
| `GET /fx-revaluations` | `scope?`、`cursor?`、`limit`（≤ 100） | 运行历史（含取消运行与被取消状态），按 `recorded_at` 倒序 |
| `GET /fx-revaluations/:run/lines` | `cursor?`、`limit`（≤ 500） | 该运行的对象行，分页 |
| `POST /fx-revaluations/:run/cancel/preview` | `{ accountingDate }` | 冲回凭证摘要与 `fingerprint` |
| `POST /fx-revaluations/:run/cancel` | `{ accountingDate, fingerprint }` | 取消运行回执 |

- 指纹覆盖范围、`revaluationDate`、全部对象行（不只是前 100 个）、所用汇率键、设置修订号、凭证计划；确认时重算，不同即 `FX_RATE_STALE`（`fx-design.md:88`），不写入。
- **空计划（D796）**：预览没有对象时照样返回指纹，算法相同，对象行与凭证计划为空、汇率键为空（空计划不取期末汇率，所以不因缺汇率报错；设置仍取 D 日版本，缺则 `FX_POLICY_MISSING`）。确认时重算：仍为空且指纹相符 → `runId: null`，什么都不写；若预览之后出现了对象（例如新开外币发票），重算的指纹不同 → `FX_RATE_STALE`，不写入，客户端重新预览。客户端不自造指纹，也不存在不绑定预览的写入。`gl` 范围本期永远是空计划，走同一流程。
- 错误响应形状同现有 FX 路由。FX-08 的重估页只用这些端点，不再改服务端。

### 计算与写入

- 期末汇率：每种原币取 `rate_type='closing'`、生效日 ≤ D、最高版本；缺则 `FX_RATE_MISSING`（带原币与日期），无写入。设置取 D 日有效版本（D771），缺则 `FX_POLICY_MISSING`；运行记录 `settings_revision`。
- 对象与截至 D 的值照 §7.1、§7.4。`items` 先按 `open_items.currency` ≠ 法人会计币识别外币项，再校验来源，缺来源整次 `FX_ITEM_SOURCE_MISSING`（列项号，格式同现有 `assertFxItemSources`）。
- **对象行（D793）**：范围内每个对象都写一行 `fx_revaluation_lines`，**包括增量为 0 的对象**，这样“对象最近一次有效重估日”与取消检查对每个参与对象都有定义。U 流水与凭证只为非 0 增量写。
- `items` 的增量按 §7.2 分段分摊（`allocate`，尾差规则照设计），每段一条 `fx_unrealized_entries`：`source_kind='revaluation'`、`source_id` = 运行号、`pl_account` 按对象方向取未实现收益或损失、`dimension_key` = 段的维度键、`effective_date` = D、金额带对象方向的符号。
- `cash`、`gl` 不写 U；增量直接记在科目上。重估凭证行没有原币变动，**不写** `journal_line_currency`。
- 凭证：来源模块 `FX`、期间模块 `trade`；业务日 D；分批用 `packRevaluationJournals`（≤ 500 行，含对方行）。运行、行、U 流水、凭证、`fx_revaluation_journals` 全部在同一事务内写入，任一失败整次回滚。
- **`boundary_sequence`（D793）**：取本运行**自身凭证写入之后**的 `journal_entries.sequence` 最大值，同一事务内读取。否则 `cash` 范围的自身凭证会让取消永远 `FX_REVALUATION_IN_USE`。
- `gl` 范围：本期没有对象（§7.1），按上面的空计划流程：预览 `empty: true` 带指纹，确认返回 `runId: null`、不写入。

### 批次与取消

- 照 §7.3：`FX_REVALUATION_DUPLICATE`、`FX_REVALUATION_NOT_LATEST`（`items` 补跑时列出已有 D 之后结算或动作的对象，前 20 个与总数）、`FX_REVALUATION_IN_USE`。
- “有效运行”= 没有被取消的原运行。“最后一次取消日”= 该范围取消运行的 `accounting_date` 最大值。
- 取消：只能取消该范围最后一次有效运行；C ≥ D，且 C ≥ 该范围最后一次取消日；对象在 `boundary_sequence` 之后有凭证则 `FX_REVALUATION_IN_USE`（`items` 看结算与动作的凭证，`cash` 看该科目任何凭证行），列出对象。冲回：原运行每张凭证做历史冲回，记在 C；`items` 的每条原 U 流水取反一条，`source_id` = 取消运行号、`effective_date` = C；取消运行不写 `fx_revaluation_lines`（§13.4）。

### `FX_SETTLEMENT_BEFORE_REVALUATION`

- `fx-revaluation-guard.ts` 提供一个检查：给定法人、业务日 B、对象集合（项号与外币现金科目），若某对象最近一次有效重估日 R ≥ B，就报该错误，列出对象与 R，不写入。
- FX-06 的外币结算确认（项与现金科目）、核销、取消、冲销（项）在预览与确认两步都调用这个检查。会计币单据不调用，零额外读。

### 设置使用日

- `latestFxSettingsUse` 并入原运行的 `revaluation_date`（`cancels IS NULL`）。不论运行是否已被取消，都计入，以免回插设置改变已发生运行的口径。取消运行不读设置，不计入。

### 核对（FX-AC-15）

- `:59` 谓词改为 §9 的写法：`IS NOT 'TRADE' AND … IS NOT 'FX'`，保留 NULL 计入其他来源的语义，不用 `NOT IN`。
- **§9 外币现金与 `gl` 的只读检查（D793）**：由 `cash`、`gl` 范围的预览承担，不另设端点。预览对每个科目列出截至 D 的原币余额、GL 余额、按期末汇率的目标与差额；D 晚于该科目最近一次重估时，即是“重估后的未重估变动”。

## 用户可见变化

只经 HTTP：三个范围的重估预览、确认、历史、取消。外币结算与动作的业务日不晚于对象最近一次重估日时被拒（先取消重估）。AP/AR 核对把 `FX` 凭证计入贸易 GL。网页不变（FX-08）。

## 范围

迁移 028；重估预览、确认、取消与查询；`FX` 适配器与期间模块；`FX_SETTLEMENT_BEFORE_REVALUATION` 检查接入 FX-06 路径；核对谓词；设置使用日；HTTP 与契约；测试。

## 入口参数与异常

- `scope` ∈ `items`、`cash`、`gl`；`revaluationDate`、`accountingDate` 为 `YYYY-MM-DD`；`fingerprint` 为 64 位十六进制；`limit` 上限见端点表。形状错误为 `INVALID_INPUT`。
- 业务错误：`FX_RATE_MISSING`、`FX_POLICY_MISSING`、`FX_ITEM_SOURCE_MISSING`、`FX_RATE_STALE`、`FX_REVALUATION_DUPLICATE`、`FX_REVALUATION_NOT_LATEST`、`FX_REVALUATION_IN_USE`、`FX_SETTLEMENT_BEFORE_REVALUATION`；期间已关闭沿用现有的期间错误。新增四个码的 `code`/`path`/`rule` 照 `fx-errors.ts` 的写法：重复、非最新、使用中为 `CONFLICT`；结算早于重估为 `CONFLICT`、`path` 为 `date`。
- 未知运行号为 `NOT_FOUND`；取消一个取消运行或已被取消的运行，按 `FX_REVALUATION_IN_USE` 处理（不是最后一次有效运行）。

## 不在范围

重估页、账龄按币种（FX-08）；报告币（FX-09）；F4 基准（FX-10）；仅损失与恢复历史基准两种方法、`gl` 范围的业务来源（§16）；旧账外币未结项导入。

## 验收标准

| 编号 | 验收 | 证据类型 | 平台 / 环境 | 来源 |
| --- | --- | --- | --- | --- |
| 1 | 迁移 028：两条升级路径 O₁ = O₂ 逐字段，业务表逐行哈希不变，新三表为空，`foreign_key_check`、`integrity_check` 通过；三表 UPDATE、DELETE 被拒 | 迁移测试 | Linux CI | FX-AC-17 |
| 2 | `items` 计算：增量 = 目标 − 当前；连续两次只记增量（§6.2 例 3 第二次重估增量 1800）；对方科目按 §7.2 方向；三段 1:1:1 分摊 100 得 34、33、33；增量为 0 的对象有行、无 U、无凭证行（D793） | 集成测试 | 全平台 | FX-AC-11 |
| 3 | 分批：≥ 600 个控制行且正负增量并存的夹具，逐条断言 FX-AC-11 的分批条款（每张 ≤ 500 行含对方行、各自平衡、增量和、控制键恰好一次、净零键无控制行、对方行汇总、对方行之和 = U 写入）；同键混合与同键净零两个小例；注入第二张凭证写入失败时，运行、行、U、凭证、关联五处行数不变 | 集成测试 | 全平台 | FX-AC-11 |
| 4 | 批次：同日 `FX_REVALUATION_DUPLICATE`；早于最后一次运行或取消日 `FX_REVALUATION_NOT_LATEST`；`items` 补跑遇 D 之后已有结算时 `FX_REVALUATION_NOT_LATEST`，并列出对象 | 集成测试 | 全平台 | FX-AC-12 |
| 5 | 取消：运行后对象有新凭证则 `FX_REVALUATION_IN_USE`（`items` 结算或动作；`cash` 该科目任何凭证）；同日先重估后结算也能识别（按 sequence）；`cash` 运行刚确认就取消可以成功（`boundary_sequence` 在自身凭证之后，D793）；例 7b：设置换到版本 3 后取消，冲回仍记 6612；取消后各 U 桶恢复 | 集成测试 | 全平台 | FX-AC-12 |
| 6 | `FX_SETTLEMENT_BEFORE_REVALUATION`：重估后再录业务日 = D 与 < D 的外币结算、核销、取消、冲销都被拒，不写入；业务日 > D 通过；会计币结算不受影响，且查询次数不变 | 集成测试 | 全平台 | FX-AC-12 |
| 7 | 来源缺失：一个有效外币项加一个被删 `fx_item_amounts` 的外币项（测试库关触发器）→ `FX_ITEM_SOURCE_MISSING` 列出该项；运行、行、凭证三表行数不变 | 集成测试 | 全平台 | FX-AC-13 |
| 8 | 范围与截至：三个范围分开运行、分开凭证；空计划（D796）：`gl` 与无外币项的 `items` 预览返回 `empty: true` 与指纹，用该指纹确认得 `runId: null`、六张相关表行数不变；空预览之后新开一张外币发票再确认 → `FX_RATE_STALE`、不写入；空计划缺期末汇率不报错；`cash` 补跑：7-31 有 100.00 USD、8-03 再入 50.00，8-05 补跑 7-31 只重估 100.00；取消日 C 之前的 cutoff 核对仍含原重估，C 起不含 | 集成测试 | 全平台 | FX-AC-14 |
| 9 | 核对：例 3 每一步（含两次重估，U 由 `FX` 适配器产生）之后 AP/AR 差额 0、`otherSourceMinor` 0；没有回执（模块为 NULL）的凭证仍计入 `otherSourceMinor`；没有任何 FX 旁表行的现有夹具，核对结果与基线逐字段相同 | 集成测试 | 全平台 | FX-AC-15 |
| 10 | 设置与汇率：缺设置 `FX_POLICY_MISSING`、缺期末汇率 `FX_RATE_MISSING`，均无写入；补跑旧日期取当时生效的设置版本并记 `settings_revision`；运行后把设置生效日回插到 ≤ 运行日，报 `FX_SETTINGS_BACKDATED`（运行已取消也拒）；预览后新增期末汇率版本或新增结算，再确认报 `FX_RATE_STALE`、不写入 | 集成测试 | 全平台 | FX-AC-10 |
| 11 | 适配器：`FX` 凭证只能过 AP/AR 控制科目与普通科目，期间模块 `trade` 已关闭时被拒；没有登记 `FX` 时（回归保护）`journalError("adapter","manual")` 不变 | 集成测试 | 全平台 | §7.2 |
| 12 | HTTP：六个端点各成功一条；每个新错误码一条；分页上限；错误响应形状同现有 FX 路由 | HTTP 测试 | 全平台 | FX-AC-18 |
| 12b | 生产接线冒烟：经生产 worker 运行时（真实 `workers/entry.ts` 构造的服务、`executor` 绑定、`http/index.ts` 注册，不注入路由替身）完成一次 `items` 预览 → 确认 → 取消，以及一次带新错误码参数的拒绝（参数完整跨过 worker 边界） | HTTP 测试（生产接线） | 全平台 | 评审 #552 |
| 13 | 打包（D695）：`packages/web` 不改；PR 贴 masked gzip-9 逐 chunk 差额，全部 ±0；若因 core 契约桶新增导出产生 D787 类的别名漂移，按 D787 的证据条件说明并请协调者记额度 | CI 打包报告 | Windows + Linux CI | D695 |
| 14 | Full 通过；新测试文件单文件 ≤ 25 s（D15）并登记分片权重 | CI | Linux CI | D15 |

## 打包预算（D695）

服务端切片，网页 chunk 预期全部 ±0。唯一可预见的漂移来源是 `contracts/index.ts` 新增导出导致的压缩器别名重排（同 TAX-04 的 D787 情形）。出现时须满足 D787 的证据条件：归一等价写法后，差异只有别名或标识符；无重估代码或样式进入这些 chunk。满足后，由协调者记一次性额度才能合并。

## 性能考虑

- 预览与确认在 100,000 外币未结项上的耗时由 FX-10 的 F4 实测记录，`budget: null`（§12）；本片不设阈值。
- 设计约束：对象读取按（法人，原币，状态）与 `fx_item_amounts` 主键，按币种一次集合查询，不逐项查询；U 与 H 已消耗的截至读按集合汇总（`fx-amounts-reads.ts` 的集合读），不在循环里逐项调用 FX-06 的单项端口。PR 贴 1,000 与 10,000 外币项夹具下预览的查询次数，二者应相同（与规模无关）。
- `FX_SETTLEMENT_BEFORE_REVALUATION` 检查：每次外币结算或动作多一次按 `fx_revaluation_lines(company_id,object_kind,object_id)` 的索引读；会计币零额外读。

## 可读性

- 按[路线图 §5](../roadmap.md#5-团队流程) ①–⑥。
- 计算只用 FX-01 的 `revaluationDelta`、`packRevaluationJournals` 与 FX-06 导出的 `allocate`，不复制舍入或分批逻辑。
- 三个范围共用一条编排；范围差异只在 `fx-revaluation-objects.ts` 的对象读取与方向判断里。
- 共享单文件净增：`posting-adapters.ts` +1、`journals.ts` +1、`fx-errors.ts` ≤ +5、`trade-reporting-reconciliation.ts` ≤ +3、`fx-rates.ts` ≤ +10、FX-06 两个文件各 ≤ +5、master-data / index 各 ≤ +3。

## 设计阶段质量项

- **UI**：`not_applicable`。重估页归 FX-08；本片只有 HTTP。
- **功能边界**：`applicable`。管重估运行与取消，以及它对结算、核对、设置回插的约束；不管页面与报告币。
- **性能计划**：`applicable`。查询次数与规模无关；F4 实测归 FX-10，不在本片凭空设阈值（§12）。
- **数据迁移**：`applicable`。迁移 028，两条升级路径对照（§13.6）。

## 证据要求

| 验收 | 命令 | 取证位置 | 核对 |
| --- | --- | --- | --- |
| 1 | `npx vitest run packages/infra/test/fx-revaluation-migration.test.ts` | Linux CI | QA |
| 2、7、8、10、11 | `npx vitest run packages/infra/test/fx-revaluation.test.ts` | 本机 + CI | QA |
| 3 | `npx vitest run packages/infra/test/fx-revaluation-batches.test.ts` | 本机 + CI | QA |
| 4–6 | `npx vitest run packages/infra/test/fx-revaluation-cancel.test.ts` | 本机 + CI | QA |
| 9 | `npx vitest run packages/infra/test/fx-reconciliation-revaluation.test.ts` | 本机 + CI | QA |
| 12、12b | `npx vitest run packages/infra/test/http/fx-revaluation.test.ts` | 本机 + CI | QA |
| 13 | 打包预算脚本（masked gzip-9 逐 chunk 表） | Windows 本机 + CI | Reviewer |
| 14、门禁 | push Full；`npm run typecheck`、`npx biome ci .`、`npm run check:boundaries` | 本机 + CI | Reviewer |

## 设计自查

- [x] 1 事实断言有来源（见“现状”，按 `21046cb`；开工时在 FX-06 合并后的 base 上重核行号）
- [x] 2 迁移 028，D685 串行条件已写
- [x] 3 依赖与 [§15](../fx-design.md#15-切片问题-12des-4d747) 一致（FX-06）
- [x] 4 错误码与 §7.3、§4.3 同名；新增四个
- [x] 5 验收与 FX-AC 对应：FX-AC-10（重估部分）、11、12、13（重估部分）、14、15、17（迁移 C）、18（本片端点）；FX-AC-21 的 F4 归 FX-10
- [x] 6 共享单文件已逐个列入冲突域
- [x] 7 “可读性”一节列出热点与净增
- [x] 8 设计阶段质量项已填
- [x] 9 新增 CSS：无；打包预期 ±0，例外按 D787
- [x] 10 新测试文件已列，加入分片权重（D15）
