# FX-04 外币：迁移 B、会计币旁表与核对读会计币

- Sprint：S37 及以后（[外币设计](../fx-design.md)；[S36 计划](S36.md#s36-期间决定) D684）　依赖：**FX-02 合并**（`fx_document_amounts`、`fx_item_amounts`、`fx_settlement_amounts` 的汇率快照外键指向 `fx_rates`；§13.3 原稿只给 `fx_document_amounts` 写了这条外键，本片补齐，见“约束归属”；FX-02 已于 `3eed3b5` 合并）；迁移号按 D685 在开工时取（main `48086f9` 上最新是 `025-fx-rates.sql`，下一个为 026；期间无其他加迁移的片在途）　建议分支：`fx-04-fx-amounts-schema`
- 冲突域（逐个列文件）：
  - 新增迁移：`packages/infra/migrations/sqlite/0NN-fx-amounts.sql`（预计 026，开工时按合并顺序取）；
  - 新增：`packages/infra/src/storage/fx-amounts.ts`（写入），必要时拆 `fx-amounts-reads.ts`（读取）；
  - 修改：`packages/infra/src/storage/trade-reporting-projection.ts`、`trade-reporting-reconciliation.ts`、`trade-reporting.ts`（报表前的来源缺失检查）；`packages/infra/src/storage/migrations.ts`（版本常量，同 `fxMigrationVersion` 写法 `:120`）；
  - 修改（共享单文件）：`packages/core/src/application/fx-errors.ts`（加 `FX_ITEM_SOURCE_MISSING`）、`packages/core/src/domain/index.ts:40`（`FxFieldIssue` 规则加 `itemSourceMissing`）、`packages/infra/src/workers/protocol.ts:22`（`FX_ERROR_PARAMS` 加 `itemIds`、`count`）；
  - 新增测试：`packages/infra/test/fx-amounts-migration.test.ts`、`packages/infra/test/fx-amounts-storage.test.ts`、`packages/infra/test/fx-reporting.test.ts`；扩充 `packages/infra/test/http/fx-errors.test.ts`（核对、账龄列表、账龄单项各一条 `FX_ITEM_SOURCE_MISSING`，经真实 worker 执行器）；`scripts/test-shard-weights.json` 追加；
  - **不涉及**：单据过账、结算、动作（FX-05、FX-06 调用本片的写入函数）；`other_entries` 谓词计入 `FX`（FX-07，[§15](../fx-design.md#15-切片问题-12des-4d747)）；页面与账龄按币种分组（FX-08）。
- 类型：迁移 + 存储 + 报表读　优先级：P2

## 现状（main `48086f9`）

- 会计币只存在原币列；外币写入在 FX-05 之前全部被拒（[§3](../fx-design.md#3-金额字段清单问题-1des-2) 列出的校验点），所以所有现有未结项的币种都等于法人会计币。
- 核对子账（`packages/infra/src/storage/trade-reporting-reconciliation.ts:33-36`）对聚合投影的 `balance_gross` 按 `side`、`kind` 取正负后按控制科目求和；聚合投影只有原币列（`trade-reporting-projection.ts:41-50`）。
- 原币剩余 = `gross_minor` − 截至 cutoff 的结算 `applied_gross_minor` 之和 − 动作 `remainingGross` 前后差之和（`trade-reporting-projection.ts:6-15`、`:43`），按未结项做关联子查询。
- 账龄列表与合计、单项读取都用同一投影（`trade-reporting.ts:22-31`、`:64-67`）；合计按原币 `balance_gross` 相加（`:35-45`）。
- `open_items` 有 `currency` 列（`012-trade-adjustments.sql:25`），没有币种索引；报表扫描走 `open_items_reporting(company_id,accounting_date,item_id)`（`013-trade-reporting.sql:4`）。
- 只插入不改不删的触发器写法：`021-inventory.sql:67-68`。`FxError` 的错误码表在 `packages/core/src/application/fx-errors.ts:4-10`，HTTP 以 `params.reason` 返回（`packages/infra/src/http/errors.ts:119-121`）。
- 报表读在 worker 线程里执行，错误经 `packages/infra/src/workers/protocol.ts` 序列化后在主线程还原：`FxError` 只带白名单 `FX_ERROR_PARAMS = ["currency","date","account"]`（`:22`）里的**字符串**参数（`pickParams`，`:70-80`、`:87-88`），其他参数在跨线程时被丢掉。
- 报表范围：账龄列表与合计按查询的 `party`、`side` 过滤（`packages/infra/src/storage/trade-reporting-projection.ts:28-33`）；核对固定为全法人（`packages/core/src/application/trade-reporting.ts:100` `companyAllParties`）；单项读取按一个 `item_id`（`packages/infra/src/storage/trade-reporting.ts:66`）。
- nightly 基准（`.github/workflows/bench.yml`，cron `:5`）：作业 `trade-http`（`:105-135`，跑 `packages/infra/bench/trade-http.ts`，含账龄 `open-items` 当前、历史、按伙伴三种读 `:331-335`、`:416-428` 与 `gl-reconciliation` `:377-378`）；作业 `inventory`（`:137-164`，跑 `packages/infra/bench/inventory.ts`，其中 `S6-reconciliation-with-inventory` `:112`，读预算 1,000 ms `:26`）。
- FX-02 的迁移对照测试与共同夹具：`packages/infra/test/fx-rates-migration.test.ts`、`packages/infra/test/support/fx-fixture.ts:18-19,111,131`（cutoff 2026-07-31、账龄日 2026-08-15、`reportingOutputs`）。

## 设计决定（产品负责人）

按 [外币设计](../fx-design.md) 落实，不新增决定编号；下面几条是设计稿留给本片的细化：
- 表结构以 [§13.3](../fx-design.md#133-迁移-bfx-04会计币旁表) 为准（D735、D746、D770）。七张表全部只插入，`UPDATE`、`DELETE` 由触发器拒绝；取消与冲销由 FX-06 写新记录。
- 旁表插入触发器另做两项一致性校验：`fx_item_amounts.currency` 必须等于对应 `open_items.currency`，且不等于法人会计币（`ledger_companies.currency`）；`fx_document_amounts.currency` 不等于法人会计币。会计币记录永远没有旁表行（[§13.1](../fx-design.md#131-原则问题-9d735d746)）。
- **约束归属**：每条约束只由一处负责，本片对每条都写一条拒绝测试（验收 3）。外键测试在生产连接设置下（`foreign_keys=ON`）插入父行不存在的记录。§13.3 原稿缺的几条在本片迁移里补上，并同步改 §13.3：

  | 表 | 表内 `CHECK` | 外键（父表） | 触发器 | 不在库里约束、由写入方负责 |
  | --- | --- | --- | --- | --- |
  | `fx_document_amounts`（只用于外币发票） | `gross = net + tax`（补） | `trade_documents(company_id,document_id)`（补）；`fx_rates`（快照） | 币种 ≠ 会计币且 = `trade_documents.currency`；`rate_e8`、`factor` 等于所引 `fx_rates` 行 | 金额是逐行之和（FX-05） |
  | `fx_document_line_amounts` | `gross = net + deductible_tax + expense_tax`（补） | `trade_document_lines`；`fx_document_amounts(company_id,document_id)`（补，先写头） | — | 逐行换算（FX-05） |
  | `fx_item_amounts` | `gross > 0`；`gross = net + tax` | `open_items`；`fx_rates`（快照，补） | 币种 = `open_items.currency` 且 ≠ 会计币；`rate_e8`、`factor` 等于所引汇率行 | H 的来源（FX-05、FX-06） |
  | `fx_settlement_amounts` | `realized = paid − hist` | `settlements`；`fx_rates`（结算日即期，补） | 币种 = 所结未结项币种；`rate_e8`、`factor` 等于所引汇率行 | H 份额（FX-06，D776） |
  | `fx_action_item_amounts` | — | `trade_action_items` | — | 份额与已实现（FX-05 贷项、FX-06） |
  | `fx_unrealized_entries` | `source_kind` 枚举；日期长度；`amount ≠ 0` | `open_items` | 所属未结项币种 ≠ 会计币 | `source_id` 指向运行、结算或动作（多态，无外键）；`pl_account` 是损益科目（FX-06、FX-07 各自测试） |
  | `journal_line_currency` | 借、贷 ≥ 0 | `journal_lines` | 币种 ≠ 会计币；`account` 等于所引凭证行的科目 | 汇率值来自单据或结算快照（FX-05、FX-06） |

  七张表另有只插入触发器（`UPDATE`、`DELETE` 拒绝）。
- **符号约定**（写入方 FX-05/06/07 共用）：
  - `fx_settlement_amounts.hist_acc_minor`、`fx_action_item_amounts.hist_acc_minor` = 本次消耗的 H 份额，与 H₀ 同号为消耗；取消、冲销的记录取反（负数 = 恢复）；
  - `fx_unrealized_entries.amount_acc_minor` 按对象方向带符号，正 = 账面增加（§13.3）；释放与恢复也写在这张表里，所以截至 cutoff 的 U 只读这张表；
  - `unrealized_acc_minor` 等于同一来源、同一未结项的释放流水合计（[§6.6](../fx-design.md#66-u-按原科目分桶d770)），只作对账，不参与报表计算。
- **会计币余额**：按 [§9](../fx-design.md#9-核对问题-8) 与 D741，对每个未结项，
  - 币种 = 法人会计币：会计币余额 = 原币剩余（现有公式，一字不改）；
  - 外币：会计币余额 = H₀（`fx_item_amounts.gross_acc_minor`）− Σ 结算 `hist_acc_minor`（`settlements.accounting_date` ≤ cutoff）− Σ 动作 `hist_acc_minor`（`trade_actions.accounting_date` ≤ cutoff）+ Σ `fx_unrealized_entries.amount_acc_minor`（`effective_date` ≤ cutoff）。
  - 子账仍按现有正负规则（`side`、`kind`）对会计币余额求和。
  - 实现要求：用 `CASE WHEN o.currency = 法人会计币 THEN 现有表达式 ELSE 旁表表达式 END`，让会计币行不执行任何旁表子查询（SQLite 的 `CASE` 只求值命中的分支）；法人会计币在查询里只取一次，不按行关联 `ledger_companies`。
- **账龄**：契约中账龄与未结项仍为原币（[§3](../fx-design.md#3-金额字段清单问题-1des-2) 契约行）；本片的账龄列表、合计、单项读取不改金额口径，只加来源缺失检查。聚合投影新增会计币余额列，只供核对使用；`balance_gross` 保持原币。
- **来源缺失**（[§7.3](../fx-design.md#73-批次规则)、FX-AC-13）：在核对、账龄列表、账龄单项读取之前，先识别截至 cutoff 的外币未结项（`open_items.currency` ≠ 法人会计币），再 `LEFT JOIN fx_item_amounts` 找缺行；只要有一个缺行，整次报表报 `FX_ITEM_SOURCE_MISSING`。不能因为没有旁表行就当作会计币或汇率 1。
  - **检查范围与报表自身的行集一致**：核对是全法人，所以检查全法人截至 cutoff 的未结项；账龄列表（含合计）按同一查询的 `party`、`side` 检查，其他伙伴的缺行不挡本次查询；单项读取只检查该 `itemId`。分页不缩小范围：账龄列表每一页都检查整个所选范围，因为合计覆盖整个范围。
  - **参数**：`params.itemIds` = 缺行 `item_id` 按升序取前 20 个、以英文逗号连接的字符串（UUID 不含逗号）；`params.count` = 缺行总数的十进制字符串。两者都是字符串，加入 `FX_ERROR_PARAMS` 白名单（`protocol.ts:22`），否则跨 worker 时会被丢掉；HTTP 原样放在 `params` 里（`errors.ts:119-121`）。
  - `FX_ITEM_SOURCE_MISSING` 映射为 `CONFLICT`，字段 `item`，规则 `itemSourceMissing`（同 `fx-errors.ts:4-10` 写法）。
  - 检查只扫一遍该法人截至 cutoff 的未结项（同报表已用的 `open_items_reporting` 范围），每行只比较币种；会计币行不触碰旁表。
- 写入函数（供 FX-05/06/07 调用，本片只有测试调用）：每张旁表一个批量插入函数，参数为已算好的会计币金额，存储层不做换算；读取函数：单个未结项的 H₀ 与快照、截至 cutoff 的 H 已消耗、按（`pl_account`，`dimension_key`）分组的 U 桶余额、截至 cutoff 缺旁表的外币未结项。

## 用户可见变化

无界面变化。现有核对、账龄端点的返回在全部会计币数据下逐字段不变；只有出现外币未结项缺旁表行这种完整性错误时，两者返回 `FX_ITEM_SOURCE_MISSING`（在 FX-05 之前，只有测试库关掉触发器才能造出这种数据）。

## 范围

1. 迁移 B：§13.3 七张表与 `journal_line_currency_account` 索引；只插入触发器与上面的一致性触发器；不回填。
2. `fx-amounts.ts`（及 `-reads.ts`）：写入与读取函数，按上面的符号约定。
3. 投影与核对：聚合投影加会计币余额列；核对子账改用它；核对、账龄列表、账龄单项读取前做来源缺失检查。
4. `FX_ITEM_SOURCE_MISSING` 错误码与 HTTP 映射。

## 入口参数与异常

- 写入函数不对外暴露端点；无效输入由表的 `CHECK`、外键与触发器拒绝，测试覆盖每类拒绝。
- 报表端点参数不变。新增错误只有 `FX_ITEM_SOURCE_MISSING`。

## 不在范围

- 发票、贷项、结算、动作写旁表（FX-05、FX-06）；重估与 `fx_revaluation_*`（FX-07，迁移 C）。
- 核对 `other_entries` 改为同时排除 `TRADE` 与 `FX`（`trade-reporting-reconciliation.ts:54-57`；FX-07，§15）。本片前后 `FX` 模块凭证都不存在，结果不受影响。
- 外币现金与 `gl` 范围的只读检查（§9 最后一项；FX-07 随重估一起做）。
- 账龄按原币分组、另加会计币合计列（§11；FX-08）。**风险**：FX-05 合并后若在 FX-08 之前通过 HTTP 录入外币发票，账龄合计（`trade-reporting.ts:35-45`）会把不同原币相加。FX-05 任务书须处理这一点（见本片交接）。

## 验收标准

| 编号 | 验收 | 证据类型 | 平台 / 环境 | 来源 |
| --- | --- | --- | --- | --- |
| 1 | 迁移后七张旁表存在且为空；`journal_line_currency_account` 索引存在；`PRAGMA foreign_key_check`、`integrity_check` 通过 | 迁移测试 | 全平台 | FX-AC-17 |
| 2 | 按 [§13.6](../fx-design.md#136-回填与升级路径d657des-5) 共同夹具（复用 `fx-fixture.ts`：已过账 AP、AR 发票，两个维度组合，部分收款，预收核销，贷项；cutoff 2026-07-31，账龄日 2026-08-15）：① 紧邻：在实际 base 最新迁移（预计 025）上建夹具，取核对与账龄 O₁，升级 B 后取 O₂，O₁ = O₂ 逐字段；② 全链：在 020 建同语义夹具，先升级到 B 之前的最新版本取 O₁，再升级 B 取 O₂，O₁ = O₂ 逐字段，并断言 020 时写入的业务表逐行哈希升级后保持。两条路径都断言：`journal_entries`、`journal_lines`、`open_items`、`settlements`、`trade_actions`、`receipts` 行数与逐行哈希不变；七张新表为空；`foreign_key_check`、`integrity_check` 通过 | 迁移测试 | Linux CI | FX-AC-17 |
| 3 | 按“约束归属”表逐条：七张表的 `UPDATE`、`DELETE` 各被触发器拒绝；每条表内 `CHECK` 各一条违反用例被拒；每条外键各一条“父行不存在”的插入被拒（`foreign_keys=ON`，含补上的 `fx_rates`、`trade_documents`、`fx_document_amounts` 三类父表）；每条一致性触发器各一条被拒（币种不符或等于会计币、`rate_e8`/`factor` 与所引汇率行不符、`journal_line_currency.account` 与凭证行不符）；各表一条合法插入成功。表中“由写入方负责”的项不在本条 | 存储测试 | 全平台 | FX-AC-5、§13.1 |
| 4 | 读取：一个外币未结项（H₀ 90000）写入两笔结算 H 份额（36000 于 8-10、18000 于 9-10）、一笔取消动作（`fx_action_item_amounts` −18000 于 9-15）、两条 U 流水（收益桶 +2000 于 7-31、损失桶 −1000 于 8-31；本条只验证读取公式，不要求这些数字构成一组完整业务）：截至 7-31 余额 92000，8-31 余额 55000，9-10 余额 37000，9-15 余额 55000；桶查询在 8-31 返回两个桶 +2000、−1000 | 存储测试 | 全平台 | §9、§13.4 |
| 5 | 核对：在第 4 条夹具旁再放会计币发票，并在 GL 里放入与之对应的凭证（用测试直写凭证，模拟 FX-05/06 将来的分录）：每个 cutoff 子账 = 会计币发票剩余 + 外币项会计币余额；差额 0。只有会计币数据的现有夹具，核对逐字段等于基线 | 集成测试 | 全平台 | FX-AC-15（会计币部分） |
| 6 | 来源缺失，经真实 worker 执行器（`packages/infra/src/workers/executor.ts`，不直接调存储函数）：伙伴 P1 有 22 个缺旁表行的外币未结项（测试库关触发器后删行），P2 有一个有效外币未结项和会计币项。① 核对：报 `FX_ITEM_SOURCE_MISSING`，`params.itemIds` 恰为 22 个中按升序的前 20 个、逗号连接，`params.count` = `"22"`；② 账龄列表 `party=P1`：同样报错、同样参数，第二页（带 cursor）也报错；③ 账龄列表 `party=P2`：成功，结果与没有 P1 时逐字段相同；④ 单项读取 P1 的一项报错且 `itemIds` 只有它、`count` = `"1"`，读取 P2 的项成功；⑤ 删掉坏项后核对与账龄恢复。不当作汇率 1 | 集成测试 | 全平台 | FX-AC-13（核对与账龄部分） |
| 7 | HTTP（服务器经执行器调用）：核对、账龄列表、账龄单项各一条 `FX_ITEM_SOURCE_MISSING`，状态码 409；`params.reason`、`params.itemIds`、`params.count` 三个字段都在且值同第 6 条；`fieldErrors` 形状同现有 FX 错误；断言响应按契约解析成功 | HTTP 测试 | 全平台 | FX-AC-18 |
| 8 | 计划与运行：① 在 10,000 个会计币未结项的夹具上，核对与账龄聚合查询的 `EXPLAIN QUERY PLAN` 对 `open_items` 仍走 `open_items_reporting`，旁表只按主键查；来源缺失检查无额外全表扫描（同一索引范围）。② **运行时陷阱**（证明 `CASE` 对会计币行不读旁表，计划只能说明选了哪个索引）：在测试库里关外键，把旁表换成同名视图，视图每一列都是 `json('trap')`（读到任何一行即报 “malformed JSON”）；只有会计币数据时核对、账龄列表、账龄单项全部成功且结果等于基线；再加一个外币未结项（正对照），同样的查询报该错误。陷阱也可用其他运行时手段，只要有正对照。③ 现有 Full 中核对与账龄测试全部不变通过 | 存储测试 + 现有 Full | Linux CI | F5、D745 |
| 9 | 性能：一次实际执行的 `bench.yml` 运行（nightly 或 `workflow_dispatch`），其检出 SHA 包含本片的合并提交（`git merge-base --is-ancestor <合并提交> <检出 SHA>` 为真）：作业 `trade-http`（账龄三种读与 `gl-reconciliation`）与作业 `inventory`（含 `S6-reconciliation-with-inventory`）都成功、各场景 `pass`，现有预算仍成立；交接附运行号、检出 SHA 与两个作业的产物名。不新增 bench（F5 由 FX-10 正式记录） | bench | Linux CI | FX-AC-21 F5 |

## 性能考虑

- 依据 [§12](../fx-design.md#12-性能问题-11d745)：会计币数据不写旁表行，`journal_lines` 与 `open_items` 不加列；核对多一个 `CASE` 分支，会计币行不执行旁表子查询。
- 旁表读取按主键前缀：`fx_item_amounts (company_id,item_id)`、`fx_settlement_amounts (company_id,settlement_id,item_id)` 经 `settlements` 关联、`fx_action_item_amounts (company_id,action_id,item_id)` 经 `trade_action_items` 关联、`fx_unrealized_entries (company_id,item_id,…)`。如果按未结项查结算旁表需要 `(company_id,item_id)` 前缀的索引，在本迁移内加并在证据里说明；只为外币行写，不影响会计币数据量。
- bench 只在 nightly 与手动触发跑（`.github/workflows/bench.yml:3-21`），PR 层不跑；本片的 PR 证据是验收 8 的 EXPLAIN、运行时陷阱与现有 Full，验收 9 在合并后用包含合并提交的那次运行补。

## 可读性

- 按[路线图 §5](../roadmap.md#5-团队流程) ①–⑥；新写的函数 ≤ 80 行、嵌套 ≤ 3 层。
- 每个新文件 ≤ 300 行，超出按读写拆分。
- `trade-reporting-projection.ts` 净增 ≤ 40 行，会计币余额表达式写成一个具名片段（同现有 `paidSum`、`changedSum` 写法）；`trade-reporting-reconciliation.ts` 净增 ≤ 15 行，`other_entries` 不动。
- 来源缺失检查是一个独立函数，核对与账龄三处调用同一个，不复制 SQL。
- 热点文件（三个 `trade-documents.ts`）不改。

## 设计阶段质量项

- **UI**：`not_applicable`。无页面；账龄按币种分组由 FX-08 负责。
- **功能边界**：`applicable`。只管旁表的结构、写读函数与报表口径；不负责任何换算与过账，写入方是 FX-05/06/07。
- **性能计划**：`applicable`。会计币行零额外读，EXPLAIN 见验收 8，现有 bench 预算见验收 9。
- **数据迁移**：`applicable`。D657 两条路径，各做升级前后对照，见验收 2；不回填。

## 证据要求

| 验收 | 命令 | 取证位置 | 核对 |
| --- | --- | --- | --- |
| 1–2 | `npx vitest run packages/infra/test/fx-amounts-migration.test.ts` | 本机 + CI | QA |
| 3–4 | `npx vitest run packages/infra/test/fx-amounts-storage.test.ts` | 本机 + CI | QA |
| 5–6、8 | `npx vitest run packages/infra/test/fx-reporting.test.ts`（第 6 条经执行器） | 本机 + CI | QA |
| 7 | `npx vitest run packages/infra/test/http/fx-errors.test.ts` | 本机 + CI | QA |
| 8（现有部分） | push Full | CI | QA |
| 9 | `gh run list --workflow bench.yml`，取检出 SHA 包含合并提交的那次运行；`gh run view <id>` 的 `trade-http`、`inventory` 作业与产物 | CI | QA |
| 门禁 | `npm run typecheck`、`npx biome ci .`、`npm run check:boundaries` | 本机 + CI | Reviewer |

## 设计自查

- [x] 1 事实断言有来源（见“现状”，按 `48086f9`；开工时在实际 base 上重核行号）
- [x] 2 迁移按 D685 串行：FX-02（025）已合并，本片取下一个号；期间不与其他加迁移的片同时在途
- [x] 3 依赖与 [§15](../fx-design.md#15-切片问题-12des-4d747) 一致；`other_entries` 的 `FX` 谓词留给 FX-07，与 §15 写入域一致
- [x] 4 错误码与 [§7.3](../fx-design.md#73-批次规则) 同名
- [x] 5 验收与 FX-AC 编号对应（FX-AC-5、13、15、17、18、21 中属于本片的部分）
- [x] 6 共享单文件（`fx-errors.ts`、`domain/index.ts`、`migrations.ts`、权重文件）已列入冲突域
- [x] 7 “可读性”一节列出热点与净增
- [x] 8 设计阶段质量项已填
- [x] 9 证据要求逐条写明
- [x] 10 无钉版本；只用虚构数据
