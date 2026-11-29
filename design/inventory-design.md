# 库存与成本设计（FEAT-01）

状态：**设计草案**，待独立评审（[FEAT-01](tasks/backlog/FEAT.md)，D641）。评审通过前不派发开发；切片任务书在 S34 计划中按本文写出。基线：main `c87d0b2`（v0.22.0 已发布）。决定 D643–D654 见文末。

本文所有 `file:line` 钉在 `c87d0b2`。“推断”表示未在代码中实跑证明，由对应切片的任务书在实际 base 上补证。

## 1. 范围

首版（下称 INV-A）让贸易小企业能“买进库存商品 → 卖出 → 看到在库数量、在库金额与销货成本”，并与总账勾稽：

- 库存商品主数据；
- 采购发票过账即入库、销售发票过账即出库（D645）；
- FIFO 成本层与销货成本（D643）；
- 存货控制科目与 GL 核对（D649）；
- 库存页：在库列表、历史时点、移动账与成本层；
- 发票预览与回执显示入库成本、出库成本与毛利。

**不在 INV-A**（各自另行设计，列入 [§9 后续](#9-后续不在-inv-a)）：物理收发与开票分离及暂估（GRNI）、库存商品的贷项与实物退货、盘点与调整、期初库存、仓库 / 库位、批次 / 序列号、预约、其他成本方法、外币采购成本、生产。

## 2. 现状（main `c87d0b2`）

| 事实 | 来源 |
| --- | --- |
| 商品只有 `expense`、`service` 两类；费用类必有费用科目，服务类必有收入科目 | `packages/infra/migrations/sqlite/009-trade-master.sql:82,90-91`；`packages/core/src/domain/trade-master.ts:43`；`packages/core/src/contracts/trade-master.ts:28`；`packages/core/src/domain/trade-master-validation.ts:30`；`packages/web/src/trade-master/trade-draft.ts:20` |
| 订单行与发票行以外键引用 `trade_products(company_id, code)` | `010-trade-documents.sql:32,100` |
| 发票行数量已按 6 位小数存整数 `quantity_micros` | `010-trade-documents.sql:82` |
| 科目已有存货与销货成本的分组，以及 `INVENTORY` 控制模块；控制科目不允许手工记账 | `002-master-data.sql:19,23,28,35` |
| 控制科目只能由已登记的过账适配器写入；`TRADE` 只登记了 AP、AR、TAX，`LEGACY` 含 INVENTORY | `packages/core/src/application/posting-adapters.ts:9-10` |
| 期间模块准入只有 `trade`、`tax` | `packages/core/src/contracts/master-data.ts:70`；`packages/core/src/application/journals.ts:90` |
| 一张发票一张凭证（基准断言 `journalIds.length === 1`） | `packages/infra/bench/trade-http.ts:503` |
| 贸易核对公式：`otherSource = GL − tradeGL − openingGL`，`tradeDifference = tradeGL + openingGL − subledger`（D25 单一规则） | `packages/infra/src/storage/trade-reporting-reconciliation.ts:7-22` |
| 共享计算器明确拒绝库存类输入 | `packages/core/test/domain/trade-calculator.test.ts:376` |
| 现有迁移到 020；迁移文件名列表在一个共享文件里 | `packages/infra/src/storage/migrations.ts:85-106` |
| 连接在迁移检查之后才打开外键（推断：迁移执行时外键关闭） | `packages/infra/src/storage/sqlite.ts:196,202` |
| 贸易基准预算：读 p95 ≤ 1,000 ms，发票过账 p95 ≤ 2,000 ms | `packages/infra/bench/trade-http.ts:364,515` |
| 旧账映射只把 inventory 当作分类名，没有逐商品库存数据 | `design/legacy-import-mapping.md:20`；`design/source-analysis.md` 检索 `items\|inventory\|stock` 无结果 |
| 热点文件（> 800 行）：`packages/core/src/application/trade-documents.ts` 1064 行、`packages/core/src/domain/trade-documents.ts` 814 行 | `wc -l` @ `c87d0b2` |

政策依据：OQ-01（成本计算器先于交易编排，缺能力明确阻断，不落零成本）、OQ-04（首条实物流 FIFO，禁止负实物库存，重算不等于结算），见 `design/requirements.md:133,136`。

## 3. 领域模型

```mermaid
erDiagram
  trade_products ||--o{ inventory_movements : "type = stock"
  trade_document_lines ||--o| inventory_movements : "库存商品行"
  inventory_movements ||--o| inventory_layers : "receipt 产生"
  inventory_movements ||--o{ inventory_consumptions : "issue 消耗"
  inventory_layers ||--o{ inventory_consumptions : "被消耗"
  inventory_movements }o--|| journal_entries : "同一张发票凭证"
```

- **库存商品**：`trade_products` 的第三种类型 `stock`（D644）。必填存货科目（`INVENTORY` 控制科目）、销货成本科目（EXPENSE），以及收入科目（可销售）；不填费用科目。沿用现有的有效期、版本与配置历史。不设计量单位换算：数量的含义与现有发票行相同。
- **库存移动 `inventory_movements`**：库存的唯一原始记录，只插入。种类：`receipt`（采购入库）、`issue`（销售出库）、`receipt_reversal`、`issue_reversal`（取消发票）。每条有：商品、记账日期、全局顺序号、来源发票与行、数量（micros，> 0）、成本（会计币最小单位，≥ 0）、凭证号、被冲回的移动号。
- **成本层 `inventory_layers`**：每个 `receipt` 产生一层，记原始与剩余的数量和成本。只有剩余两列可改，由触发器限制，与 `open_items` 的做法相同（`010-trade-documents.sql:151`）。
- **消耗 `inventory_consumptions`**：每个 `issue` 按 FIFO 消耗的层、数量与成本，只插入。取消销售发票时按这些记录原样退回。
- **派生量**（不存表）：在库数量与金额 = 该商品剩余层之和；历史时点 = 截至该日的移动之和。

守恒不变量（INV-AC-3）：对每个商品，`Σ 入库 − Σ 出库 = Σ 层剩余`，数量和成本各自成立。

## 4. 成本方法：FIFO（D643）

**选择**：先进先出，按“法人 × 库存商品”一个成本池。

**理由**：

1. OQ-04 已把 FIFO 定为首条实物流（`design/requirements.md:136`），本决定把它落到 INV-A，不另开政策。
2. 通用：IFRS（IAS 2）允许 FIFO 与加权平均，不允许 LIFO；FIFO 对大多数小企业的实物流也最贴切。
3. 可追溯：每次出库都能指到具体的入库层与来源发票，适合教学模式逐层解释，也适合审计。
4. 确定、可重放：只要移动按日期不倒退（D646），成本只依赖移动序列，不需要事后重算，符合 FR-T03“可重建的逻辑状态”。

**备选与放弃理由**：

- 移动加权平均：计算同样简单，但每次入库都改变单位成本，倒记的入库会让此后所有出库成本都要重算；OQ-04 还要求移动平均把已出库份额的价差入差异科目，需要价差科目与发票价差流程，超出 INV-A。
- 标准成本：需要标准价版本与 PPV 科目，适合制造场景，小贸易企业维护负担大。
- LIFO：IFRS 不允许。

其他方法保留在 OQ-04 的比较范围，作为后续可选方法，不进 INV-A；同一法人不混用方法。

**计算契约**（纯函数，放在新文件 `packages/core/src/domain/inventory-fifo.ts`，INV-02）：

- `receive(layers, receipt)`：追加一层，数量 > 0，成本 ≥ 0。
- `consume(layers, quantityMicros)`：按顺序号从最早的剩余层开始扣；可用量不足时返回 `INSUFFICIENT_STOCK`（带可用量与需求量），不扣任何层，不允许负库存。
- 层内成本舍入（D650）：从剩余量为 `r`、剩余成本为 `c` 的层中扣 `q`：`q < r` 时取 `c × q / r`，按 half-up 舍入到最小单位；`q = r` 时取 `c`（该层最后一次消耗吃尽尾差）。中间用 BigInt 有理数，与共享计算器一致。
- `restore(layers, consumptions)`：按消耗记录原样退回（用于取消销售发票）。
- 同一张发票的多行同一商品：按行号顺序依次消耗。

## 5. 与总账过账的关系（D648）

库存动作是发票过账的一部分：在同一个 `BEGIN IMMEDIATE` 事务、同一张凭证里写入，失败全部回滚。不新增期间模块：沿用 `trade` 准入。`TRADE` 适配器登记 `INVENTORY`（`posting-adapters.ts:9`）；其他来源仍不能写存货控制科目。

| 业务 | 借 | 贷 | 金额 |
| --- | --- | --- | --- |
| 采购发票，库存商品行 | 存货科目 | 应付（控制科目，含整张发票） | 入库成本 = 行净额（商业折扣后，含应税费用）+ 不可抵扣税 |
| 同上，可抵扣税 | 进项税 | 应付 | 与现有发票相同 |
| 销售发票，库存商品行 | 应收 | 收入科目、销项税 | 与现有服务发票相同 |
| 同上，出库成本 | 销货成本科目 | 存货科目 | FIFO 成本 |
| 取消采购发票 | 与原分录相反 | | 仅当该行成本层未被消耗（D647） |
| 取消销售发票 | 与原分录相反（含成本行） | | 按消耗记录原样退回 |

- 金额为 0 的成本行不写入凭证（例如零价入库的层被消耗）；但消耗记录照写。这是真实的零成本，不是“缺成本”。
- 缺存货科目或销货成本科目时，配置校验阶段就拒绝该商品（主数据），不在过账时临时兜底。
- 订单匹配、已开票数量、未结项、核销都不变：库存只挂在发票行上。
- 库存商品行的贷项（`trade-action-credit*`）在 INV-A 中明确拒绝（错误码 `INVENTORY_CREDIT_UNSUPPORTED`），留给退货切片；不把仅贷项当作库存变化（FG-13）。

**日期链（D646）**：同一库存商品的新移动，记账日期不得早于该商品最近一次移动的记账日期；否则拒绝（`INVENTORY_DATE_ORDER`），提示最早可用日期。这样 FIFO 不需要回溯重算。代价：补录早于最近移动日期的单据须先取消后面的单据；小企业按时间顺序录单，影响可接受，并在教学模式中说明。

**取消（D647）**：

- 采购发票：其每个库存商品行的成本层剩余量等于原始量（未被消耗）时才可取消；否则拒绝并列出消耗它的销售发票。
- 销售发票：对它涉及的每个商品，它的出库必须是该商品最近的一次移动（最新优先，OQ-04）；否则拒绝并列出之后的移动。
- 取消产生 `*_reversal` 移动，不删除原记录。

## 6. 核对（D649）

存货控制科目使用与 AP/AR 相同的公式与报表行，不另起口径：

- `subledgerMinor` = 该存货科目下所有商品剩余层成本之和（历史时点 = 截至该日移动成本的带符号和）；
- `tradeGlMinor` = 该科目上 `TRADE` 来源的 GL；
- `openingGlMinor` = 0（INV-A 没有期初库存）；
- `otherSourceMinor = glMinor − tradeGlMinor − openingGlMinor`；`tradeDifferenceMinor` 必须为 0。

旧账迁移进来的存货余额（`LEGACY` 来源）会出现在 `otherSourceMinor`，单列显示，不自动抹平（FR-T08）。期初库存以后按 D25 的同一思路设计：导入为期初成本层，由 `openingGlMinor` 解释，不加模式开关；它需要旧账逐商品的数量与成本，现有旧账映射没有这类数据（§2），所以须与 M2 一起另行设计（§9）。

## 7. 迁移与 schema（D644）

新迁移（编号按合并顺序取下一个，见 §11；下称“库存迁移”）：

1. **重建 `trade_products`**，放宽类型检查并加两列。SQLite 不能修改已有的 `CHECK`，所以按 SQLite 官方的 12 步表重建：建新表 → 复制 → 删旧表 → 改名 → 重建索引 `trade_products_name`（`009-trade-master.sql:94`）。新约束：
   - `type IN ('expense','service','stock')`；
   - 新列 `inventory_account`、`cogs_account`（外键到 `accounts`）；`type='stock'` 当且仅当这两列都非空；
   - `type='expense'` 当且仅当 `expense_account` 非空（不变）；`type IN ('service','stock')` 当且仅当 `revenue_account` 非空。
2. 新表 `inventory_movements`、`inventory_layers`、`inventory_consumptions`，带只插入触发器与“只改剩余”触发器；索引：
   - `inventory_layers(company_id, product_id, sequence) WHERE remaining_quantity_micros > 0`（FIFO 取层）；
   - `inventory_movements(company_id, product_id, accounting_date, sequence)`（历史时点、日期链、移动账分页）。
3. 不改任何已有行；不回填数据。

**风险与证明**（交给 INV-01a 任务书，送审前在实际 base 上试跑）：

- 重建表时外键必须处于关闭状态（§2 推断）。任务书要求在 020 的库上（含 M1 夹具与 `legacy_import` 夹具）执行迁移后，`PRAGMA foreign_key_check` 与 `PRAGMA integrity_check` 原文为空 / `ok`，商品行与 `trade_config_history` 逐行不变。
- 若试跑证明执行器在外键开启下运行迁移，INV-01a 先补执行器对该迁移的外键处理，不改用其他 schema 方案。
- M2 目标库用最新迁移建库，库存迁移对其透明；M2-05 演练所用工具版本以执行时 main 为准（[S33 计划](tasks/S33.md)），不受影响。

## 8. 界面流程（D651）

沿用现有贸易页的组件、表格、对话框、地址栏规则、“刷新列表”、离开确认、中英文标签、红绿主题与教学模式开关；不引入新的设计语言。

1. **贸易主数据 · 商品**：类型下拉加“库存商品”。选中后显示存货科目（只列 `INVENTORY` 控制科目）、销货成本科目（只列 EXPENSE 科目）与收入科目，隐藏费用科目。
2. **采购发票**：库存商品行在预览中多一列“入库成本”；回执显示入库数量与成本。教学模式说明“存货 ↑、应付 ↑，进项税不可抵扣部分计入成本”。
3. **销售发票**：预览多两列“出库成本（FIFO）”“毛利”。库存不足时预览即报错，文案带商品、可用量与需求量，确认按钮不可用；日期早于该商品最近移动时报日期链错误，并给出最早可用日期。凭证预览显示销货成本行。
4. **库存页（新）** `#/inventory?company=`，导航放在贸易组：
   - 列表：商品、在库数量、在库金额、平均单位成本（只显示，不参与计算）；筛选：商品、截至日期 `asOf`（写入地址栏，规则同发票页）；keyset 分页 + “加载更多”；“刷新列表”。
   - 详情对话框（深链 `?product=`）：移动账（日期、来源发票链接、入 / 出数量、成本、结余数量、结余金额，分页）与剩余成本层表。教学模式逐层解释 FIFO。
5. **报表 · 核对**：存货控制科目与 AP/AR 一起出现在核对表中。

键盘：表格行可用 Tab 到达，Enter 打开详情，Esc 关闭对话框并把焦点还给触发行；筛选表单 Enter 应用。宽度：1440 与 390 两档，390 下页面不横向溢出（路线图 §5 证据清单 9）。新库存数据不自动发送给 AI（FR-T08）。

## 9. 后续（不在 INV-A）

按价值与依赖排序，INV-A 验收后再逐项设计：

1. **INV-B 库存退货与贷项**：采购退货按原层成本出、销售退货按原消耗成本回（OQ-04 / FG-13）。
2. **INV-C 盘点与调整**：须批准（OQ-04），盘盈盘亏科目。
3. **INV-D 期初库存**：按 D25 思路导入期初成本层；需要旧账逐商品数据，与 M2 一起设计。
4. **INV-E 物理收发分离与暂估**：收货 / 发货单、已收未票（GRNI）、三单匹配数量零容差（OQ-07）。
5. 仓库与库位、其他成本方法、外币采购成本（FEAT-03）。

## 10. 验收标准（INV-A 整体）

切片任务书从此表引用编号，按模板补证据类型、命令与核对人。

| 编号 | 验收 | 证据类型 | 平台 |
| --- | --- | --- | --- |
| INV-AC-1 | 库存迁移在 020 库（含 M1 与旧账导入夹具）上执行后，`foreign_key_check` 为空、`integrity_check` 为 `ok`，已有商品与配置历史逐行不变 | 集成测试 | Linux CI |
| INV-AC-2 | 库存商品缺存货科目或销货成本科目、或存货科目不是 `INVENTORY` 控制科目时，配置被拒绝；费用 / 服务商品的规则不变 | 单元 + HTTP 测试 | Linux CI |
| INV-AC-3 | FIFO 纯函数：入库、跨层出库、层尾吃尽、不足拒绝且不扣层、按消耗退回；任一随机确定性序列后守恒不变量成立 | 单元测试（含确定性生成的序列） | Linux CI |
| INV-AC-4 | 采购发票含库存商品行：同一凭证借存货（含不可抵扣税）、贷应付；生成一层；GL 借贷平衡 | 集成测试 | Linux CI |
| INV-AC-5 | 销售发票：同一凭证含收入、销项税与“借销货成本、贷存货”；成本等于 FIFO 结果；库存不足时拒绝且库、GL、未结项均不变 | 集成测试 | Linux CI |
| INV-AC-6 | 日期链：早于该商品最近移动日期的发票被拒绝，返回最早可用日期；预览与确认一致 | 集成测试 | Linux CI |
| INV-AC-7 | 取消：未被消耗的采购发票可取消；已被消耗的被拒绝并列出消耗方；销售发票只有最近移动可取消，取消后层的剩余量与成本恢复到逐字相同 | 集成测试 | Linux CI |
| INV-AC-8 | 库存商品行的贷项被拒绝（`INVENTORY_CREDIT_UNSUPPORTED`）；非库存贷项行为不变 | 集成测试 | Linux CI |
| INV-AC-9 | 核对：存货科目的 `tradeDifferenceMinor` 在任意过账 / 取消序列后为 0；旧账导入的存货余额只出现在 `otherSourceMinor`；AP/AR 行结果与改动前逐字相同 | 集成测试 | Linux CI |
| INV-AC-10 | 完整重放（重启后重建）得到相同的层、消耗与在库结果 | 集成测试 | Linux CI |
| INV-AC-11 | 库存页：列表、`asOf`、详情、深链与地址栏异常按模板逐参数处理；中英文、红绿主题、教学模式、键盘路径如 §8 | 组件测试 + 真实 Chrome | Linux CI；1440 与 390；中 / 英；两主题 |
| INV-AC-12 | 发票预览显示入库成本、出库成本与毛利；不足与日期链错误的提示可读且确认不可用 | 组件测试 + 真实 Chrome | 同上 |
| INV-AC-13 | 性能：按 §12 的工作量，库存列表与历史时点读 p95 ≤ 1,000 ms，含库存行的发票过账 p95 ≤ 2,000 ms；夹具确定性生成 | 基准 | main 每晚 Linux Bench（`.github/workflows/bench.yml:4-5`） |

## 11. 任务切片（D653）

每片一个分支、一个 PR，按冲突域划分。所有任务书照[任务书模板](tasks/TEMPLATE.md)写，**“可读性”一节必填**，口径只按[路线图 §5 可读性 ①–⑥](roadmap.md#5-团队流程)：

- 新逻辑放新文件，热点文件只加挂接点：`packages/core/src/application/trade-documents.ts`（1064 行）与 `packages/core/src/domain/trade-documents.ts`（814 行）每片净增 ≤ 100（③），任务书写明挂接点与新模块名；
- FIFO 计算、库存过账计划、核对查询、库存页各自一个模块，函数与嵌套按 ②；
- 错误码、预算、分页上限等数字用具名常量（⑤）；
- 测试夹具一律确定性生成（固定种子或枚举），不用 `Math.random`、当前时间或 `randomUUID`（R4，S32 起的做法）。

| 片 | 内容 | 依赖 | 冲突域（主要文件） | 验收 |
| --- | --- | --- | --- | --- |
| INV-01a | 库存迁移（§7）与存储层读写；不暴露行为 | — | 新迁移文件；`migrations.ts` 文件名列表（共享单文件）；新 `packages/infra/src/storage/inventory-*.ts` | AC-1 |
| INV-01b | 库存商品主数据：契约、校验、HTTP、主数据页 | 01a | `contracts/trade-master.ts`、`domain/trade-master*.ts`、`trade-master` HTTP、`TradeMaster.tsx` 与 `trade-master/`、`trade-labels.ts` | AC-2，AC-11 的主数据部分 |
| INV-02 | FIFO 纯函数（§4） | — | 新 `packages/core/src/domain/inventory-fifo.ts` 及其测试；不碰其他文件 | AC-3 |
| INV-03 | 采购入库过账与采购发票取消；`TRADE` 登记 `INVENTORY`；库存商品贷项拒绝 | 01a、01b、02 | 新 `core/application/trade-inventory-*.ts`；`posting-adapters.ts`；`application/trade-documents.ts` 挂接点（热点） | AC-4、AC-6（入库）、AC-7（采购）、AC-8 |
| INV-04 | 销售出库与销货成本、销售发票取消 | 03（同一挂接点，串行） | 同 03 | AC-5、AC-6（出库）、AC-7（销售）、AC-10 |
| INV-05 | 存货核对：报表行、历史时点 | 01a | `infra/src/storage/trade-reporting-*.ts`、报表领域类型、报表页核对节 | AC-9 |
| INV-06 | 库存页：只读 API 与页面 | 01a | 新 HTTP 路由文件与 `http/index.ts` 注册（共享单文件）；新 `packages/web/src/Inventory.tsx` 与 `inventory/`、新 `ui/inventory-labels.ts`；`App.tsx` 导航（共享单文件） | AC-11 |
| INV-07 | 发票页显示入库 / 出库成本、毛利与错误提示 | 03、04 | `packages/web/src/trade-invoices/`、发票预览契约（只加响应字段） | AC-12 |
| INV-08 | 库存基准与确定性夹具 | 04、06 | 新 `packages/infra/bench/inventory.ts`；`.github/workflows/bench.yml`（共享单文件） | AC-13 |

**并行**：01a 与 02 可同时开工；01a 合并后 01b、05、06 互不冲突；03 → 04 → 07 串行。共享单文件（`migrations.ts`、`http/index.ts`、`App.tsx`、`bench.yml`）按合并顺序串行，Sprint 泳道表的“共享单文件”列写明先后。

## 12. 性能计划（D652）

- **工作量假设**（产品选择，不是容量承诺）：一个法人 2,000 个库存商品、200,000 条库存移动、最多 20,000 个剩余层，叠加现有 100 万 GL 行基准（`packages/infra/bench/reconciliation.ts:56`）。依据：贸易小企业年千级商品、日百级单据的量级取上限。
- **预算**：沿用现有贸易预算，不另立数字：读（库存列表、历史时点、移动账一页、核对）p95 ≤ 1,000 ms（`trade-http.ts:364`）；含库存行的发票过账 p95 ≤ 2,000 ms（`trade-http.ts:515`）。
- **查询形态**：库存列表每页一条语句，聚合只覆盖当前页商品，走剩余层部分索引；历史时点走移动索引；出库取层按顺序号、只读需要的层；不逐行查询。
- **验证**：INV-08 在 main 每晚 Linux Bench 上跑，不进 PR 快速套件；INV-03/04 在 PR 上只跑功能测试。

## 13. 销售报价单能否作为 S34 第一个开发切片（D654）

**结论：可以**，作为 S34 的第一个开发切片（下称 QUO-01），与本设计的评审并行；条件如下。

理由：

1. **不碰会计不变量**：报价不过账、不建未结项、不动库存（FEAT-02），失败面只在报价本身。
2. **不在库存关键路径上**：INV-A 的 01a / 02 可同时开工，报价不阻塞任何 INV 切片，INV 也不阻塞报价。
3. **复用多、增量小**：行、伙伴、计算器与预览沿用订单（`TradeOrders.tsx` 136 行、`trade-orders/`），给 UI 泳道一个能在 Sprint 内交付、可 Demo 的成果。

条件：

- **共享单文件串行**：报价也要新迁移、新路由注册与导航，与 INV-01a / INV-06 共用 `migrations.ts`、`http/index.ts`、`App.tsx`。迁移编号按合并顺序取，谁先合并谁取下一个号；后合并者 rebase 后改号。泳道表写明顺序。
- **范围限于**：报价录入、列表、只读详情、转为销售订单（转换后报价只读，记录生成的订单号；同一报价只能转一次）。报价有效期到期后不能转换；有效期规则、编号规则与“转换时按当时的主数据与税率重算”须在任务书中写清。
- **不做库存检查**：报价可以选任何有效的商品类型（含将来的库存商品），不查在库、不预约；转成订单后照订单规则。
- 任务书同样按模板写“可读性”一节与设计阶段质量项。

## 14. 决定（D643–D654）

| 编号 | 决定 | 起因 | 落点 |
| --- | --- | --- | --- |
| D643 | 库存成本方法定为 FIFO，按法人 × 库存商品一个成本池；移动加权平均、标准成本、LIFO 不进 INV-A，留在 OQ-04 的比较范围；同一法人不混用方法 | PO 提出（TL 派发，M2 授权由 PO 与 TL 自定） | [§4](#4-成本方法fifod643) |
| D644 | 库存商品是 `trade_products` 的第三种类型 `stock`，必填存货科目（INVENTORY 控制科目）、销货成本科目与收入科目；用 12 步表重建放宽类型检查；新增库存移动、成本层、消耗三张表，只插入或只改剩余 | PO 提出 | [§3](#3-领域模型)、[§7](#7-迁移与-schemad644) |
| D645 | INV-A 采用“开票即收发”：采购发票过账即入库，销售发票过账即出库；物理收发分离与暂估留到 INV-E | PO 提出 | [§1](#1-范围)、[§9](#9-后续不在-inv-a) |
| D646 | 日期链：同一库存商品的新移动记账日期不得早于其最近一次移动，否则拒绝并提示最早可用日期；FIFO 因此无需回溯重算 | PO 提出 | [§5](#5-与总账过账的关系d648) |
| D647 | 取消：采购发票只在其成本层未被消耗时可取消；销售发票只在其出库是该商品最近一次移动时可取消，按消耗记录原样退回；库存商品行的贷项在 INV-A 中拒绝 | PO 提出 | [§5](#5-与总账过账的关系d648) |
| D648 | 库存与发票在同一事务、同一张凭证中过账；入库成本为行净额加不可抵扣税；出库借销货成本、贷存货；零金额成本行不写；`TRADE` 适配器登记 `INVENTORY`；沿用 `trade` 期间准入，不新增期间模块 | PO 提出 | [§5](#5-与总账过账的关系d648) |
| D649 | 存货控制科目用与 AP/AR 相同的核对公式与报表行，INV-A 的 `openingGlMinor` 为 0；旧账存货余额只进 `otherSourceMinor`，不抹平；期初库存按 D25 思路另行设计 | PO 提出 | [§6](#6-核对d649) |
| D650 | FIFO 层内成本：未扣完时按剩余成本 × 消耗量 / 剩余量 half-up 舍入，层的最后一次消耗吃尽尾差；中间值用 BigInt 有理数 | PO 提出 | [§4](#4-成本方法fifod643) |
| D651 | 界面流程：主数据加库存商品类型；采购 / 销售发票预览显示入库成本、出库成本与毛利，不足与日期链错误在预览即报；新增贸易组“库存”页（列表、`asOf`、详情深链、移动账与成本层）；核对表加存货科目；沿用现有组件与规则 | PO 提出 | [§8](#8-界面流程d651) |
| D652 | 性能工作量假设为每法人 2,000 库存商品、200,000 移动、≤ 20,000 剩余层，叠加 100 万 GL 行；预算沿用贸易读 p95 ≤ 1,000 ms、过账 p95 ≤ 2,000 ms；基准夹具确定性生成 | PO 提出 | [§12](#12-性能计划d652) |
| D653 | INV-A 切成 INV-01a、01b、02–08 九片，按冲突域并行（01a 与 02 先行，03 → 04 → 07 串行），共享单文件按合并顺序串行；每份任务书必填“可读性”一节，热点文件只加挂接点 | PO 提出 | [§11](#11-任务切片d653) |
| D654 | 销售报价单（FEAT-02）可作为 S34 第一个开发切片 QUO-01，与本设计评审并行；条件：共享单文件与迁移编号按合并顺序串行，范围限于录入、列表、详情、转订单，不做库存检查 | TL 派发的评估 | [§13](#13-销售报价单能否作为-s34-第一个开发切片d654) |

下一个可用编号 D655。
