# 库存与成本设计（FEAT-01）

状态：**设计草案**，待独立评审（[FEAT-01](tasks/backlog/FEAT.md)，D641）。评审通过前不派发开发；切片任务书在 S34 计划中按本文写出。基线：main `c87d0b2`（v0.22.0 已发布）。决定 D643–D657 见文末。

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

- **库存商品**：`trade_products` 的第三种类型 `stock`（D644）。必填存货科目（`INVENTORY` 控制科目）、销货成本科目（EXPENSE），以及收入科目（可销售）；不填费用科目。沿用现有的有效期、版本与配置历史。不设计量单位换算：数量的含义与现有发票行相同。类型在任何配置版本间都不能改入或改出 `stock`（D655）；存货科目、销货成本科目可以在新版本中改，只影响此后的新入库与新出库（见下文“科目固化”）。
- **库存移动 `inventory_movements`**：库存的唯一原始记录，只插入。种类：`receipt`（采购入库）、`issue`（销售出库）、`receipt_reversal`、`issue_reversal`（取消发票）。每条有：商品、记账日期、全局顺序号、来源发票与行、数量（micros，> 0）、成本（会计币最小单位，≥ 0）、凭证号、被冲回的移动号。一张发票的全部移动在同一事务中写入，按“发票”成组（下称“发票组”）。
- **成本层 `inventory_layers`**：每个 `receipt` 产生一层，记原始与剩余的数量和成本，以及入库时借记的存货科目 `inventory_account`（固化，此后不变，D655）。只有剩余两列可改，由触发器限制，与 `open_items` 的做法相同（`010-trade-documents.sql:151`）。
- **消耗 `inventory_consumptions`**：每个 `issue` 按 FIFO 消耗的层、数量、成本，以及该层固化的存货科目，只插入。取消销售发票时按这些记录原样退回。
- **派生量**（不存表）：在库数量与金额 = 该商品剩余层之和；历史时点 = 截至该日的移动之和。

守恒不变量（INV-AC-3）：对每个“商品 × 存货科目”，数量和成本各自满足

`Σ receipt − Σ receipt_reversal − Σ issue + Σ issue_reversal = Σ 层剩余`

其中出库与出库冲回按消耗记录归到所耗层的科目。重放必须覆盖全部四种移动。

## 4. 成本方法：FIFO（D643）

**选择**：先进先出，按“法人 × 库存商品”一个成本池。

**理由**：

1. OQ-04 已把 FIFO 定为首条实物流（`design/requirements.md:136`），本决定把它落到 INV-A，不另开政策。
2. 通用：IFRS（IAS 2）允许 FIFO 与加权平均，不允许 LIFO；FIFO 对大多数小企业的实物流也最贴切。
3. 可追溯：每次出库都能指到具体的入库层与来源发票，适合教学模式逐层解释，也适合审计。
4. 确定、可重放：移动按日期不倒退（D646），成本只依赖移动序列，不需要事后重算，符合 FR-T03“可重建的逻辑状态”。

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
| 采购发票，库存商品行 | 存货科目（发票日有效配置，固化到新层） | 应付（控制科目，含整张发票） | 入库成本 = 行净额（商业折扣后，含应税费用）+ 不可抵扣税 |
| 同上，可抵扣税 | 进项税 | 应付 | 与现有发票相同 |
| 销售发票，库存商品行 | 应收 | 收入科目、销项税 | 与现有服务发票相同 |
| 同上，出库成本 | 销货成本科目（发票日有效配置），按科目与维度合计 | 所耗各层固化的存货科目，按科目与维度合计 | FIFO 成本；每张发票每个科目与维度组一行（D662），层明细只在消耗记录中 |
| 取消（任一方向） | 原凭证的逐行反向（现有取消机制，`trade-action-cancel.ts:44-47`） | | 规则见下表 |

- 金额为 0 的成本行不写入凭证（例如零价入库的层被消耗）；但消耗记录照写。这是真实的零成本，不是“缺成本”。
- 缺存货科目或销货成本科目时，配置校验阶段就拒绝该商品（主数据），不在过账时临时兜底。
- 订单匹配、已开票数量、未结项、核销都不变：库存只挂在发票行上。
- 库存商品行的贷项（`trade-action-credit*`）在 INV-A 中明确拒绝（错误码 `INVENTORY_CREDIT_UNSUPPORTED`），留给退货切片；不把仅贷项当作库存变化（FG-13）。

**科目固化（D655）**：层记住入库时的存货科目；出库按所耗层的科目贷记，冲回原样反向。因此商品在新配置版本中改绑存货科目后，旧层的余额仍归原科目，直到被消耗；两科目的 GL 与子账各自勾稽（§6）。

**日期链与取消（D646、D647）**：一条规则表，定义后不由任务书另补。

| 规则 | 内容 |
| --- | --- |
| R1 日期高水位 | 商品的高水位 = 该商品**全部**移动（含冲回）的最大记账日期 |
| R2 新移动 | 任何新移动（发票过账或取消产生的冲回）的记账日期 ≥ 其涉及的每个商品的高水位，否则拒绝 `INVENTORY_DATE_ORDER`，返回最早可用日期 |
| R3 不补录 | INV-A **始终不允许**早于高水位补录，取消也不会降低高水位；更早日期的业务只能按当前日期录入。理由：历史时点读数是移动序列的前缀，每个前缀都是当时真实校验过的非负状态，不会出现历史负库存 |
| R4 冲回记账日 | 冲回移动的记账日期 = 取消动作的记账日期（与反向凭证同日），受 R2 约束 |
| R5 有效发票组 | 商品的有效序列 = 未取消的发票组按顺序号排列；已取消的发票组不计 |
| R6 可取消 | **附加条件**，不取代现有门槛：现有取消检查（未结项未被结算、未撤销过、发票没有贷项，`trade-action-cancel.ts:19-28`）照旧先行；在此之上，对它涉及的每个商品，它都必须是有效序列中的**最后一个发票组**（同一发票的多行同商品作为一组整体判断），否则拒绝并列出之后的发票。采购发票满足 R6 时其层必然未被消耗（之后无有效出库），实现仍断言剩余 = 原始 |
| R7 连续逆序取消 | 取消最后一组后，前一组成为最后一组，可继续取消；按此可逐张倒退 |
| R8 冲回内容 | 取消销售发票：按消耗记录把数量与成本原样退回各层；取消采购发票：该层剩余归零。原记录不删 |
| R9 重复取消 | 沿用现有拒绝（已有撤销记录，`trade-action-cancel.ts:19-23`），不产生第二组冲回 |

示例（商品 P）：6/1 入库 10；6/3 出库 4；6/5 取消 6/3 的出库（冲回日 6/5）。此后高水位为 6/5，6/2 的补录被拒绝，最早可用日期 6/5；6/1 的采购发票此时是有效序列最后一组，可于 ≥ 6/5 取消。历史时点：截至 6/4 在库 6，截至 6/5 在库 10。

**事务、引用与预览过期（D656）**：

- **写入顺序**：在同一 `BEGIN IMMEDIATE` 事务内**先写父记录、再写库存**：发票与发票行、凭证（`journals.commit`）、未结项与发票状态 → 库存移动 → 成本层 → 消耗。库存移动以普通（非延迟）外键引用发票行与凭证，写入时父记录已存在；不用延迟外键。任何一步失败整笔回滚，提交只发生在库存写入之后。
- **确认时重算**：确认沿用现有流程，在事务内先按最新的层重新准备，再比较指纹（`packages/core/src/application/trade-documents.ts:341-344,894-896`）。库存部分写入指纹的是**FIFO 计划**：每行的入库成本，以及出库所耗的层号、数量与成本；不含可用量。结果分三种：

| 情况 | 结果 | 界面 |
| --- | --- | --- |
| C1 重算可出库、计划不变（例如 B 只消耗了 A 用不到的余量） | 确认成功，成本与预览一致 | 正常回执 |
| C2 重算可出库、计划已变（所耗层、数量或成本不同） | 拒绝 `fingerprint stale`，不写任何东西 | “库存成本已变化，请重新预览”，并刷新预览 |
| C3 重算已不足 | 拒绝 `INSUFFICIENT_STOCK`（带可用量与需求量），在指纹比较之前返回，不写任何东西 | 与预览时的不足提示相同，确认不可用 |


## 6. 核对（D649）

存货控制科目使用与 AP/AR 相同的公式与报表行，不另起口径：

- `subledgerMinor` = **层固化科目**为该科目的剩余层成本之和（不看商品当前配置）；历史时点 = 截至该日、归到该科目的移动成本带符号和（入库、出库冲回为正，出库、入库冲回为负，出库类按消耗记录的层科目归属）；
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
2. 新表 `inventory_movements`、`inventory_layers`（含固化的 `inventory_account`，外键到 `accounts`）、`inventory_consumptions`（含层科目），带只插入触发器与“只改剩余”触发器；索引：
   - `inventory_layers(company_id, product_id, sequence) WHERE remaining_quantity_micros > 0`（FIFO 取层）；
   - `inventory_movements(company_id, product_id, accounting_date, sequence)`（历史时点、日期链、移动账分页）。
3. 不改任何已有行；不回填数据。

**风险与证明**（交给 INV-01a 任务书，送审前在实际 base 上试跑）：

- 重建表时外键必须处于关闭状态（§2 推断）。
- **前序以实际 base 为准**（D657）：库存迁移的编号与紧邻前序在 INV-01a 送审时按实际 base 确定；若 QUO-01 已先合并，前序就是报价迁移，不是 020。证据须覆盖两条路径：
  1. **全链升级**：用 020 版本建的库（含 M1 夹具与 `legacy_import` 夹具）依次升级到含库存迁移的最新版本，中间经过实际 base 上已有的全部迁移（含报价迁移）；
  2. **紧邻升级**：用实际 base 最新版本建的库（含报价夹具，若已合并）只执行库存迁移。
  两条路径之后都附 `PRAGMA foreign_key_check`（空）与 `PRAGMA integrity_check`（`ok`）原文；`trade_products`、`trade_config_history` 逐行不变；所有以外键引用商品的表（订单行、发票行，以及报价行若存在）的行数与 `product_id` 逐行不变。
- 同一规则反过来也适用：若 INV-01a 先合并，QUO-01 按自己的实际前序出同样两条路径的证据。
- 若试跑证明执行器在外键开启下运行迁移，INV-01a 先补执行器对该迁移的外键处理，不改用其他 schema 方案。
- M2 目标库用最新迁移建库，库存迁移对其透明；M2-05 演练所用工具版本以执行时 main 为准（[S33 计划](tasks/S33.md)），不受影响。

## 8. 界面流程（D651）

沿用现有贸易页的组件、表格、对话框、地址栏规则、“刷新列表”、离开确认、中英文标签、红绿主题与教学模式开关；不引入新的设计语言。

1. **贸易主数据 · 商品**：类型下拉加“库存商品”；已保存的商品，类型下拉对 `stock` 的改入改出不可选（D655）。选中后显示存货科目（只列 `INVENTORY` 控制科目）、销货成本科目（只列 EXPENSE 科目）与收入科目，隐藏费用科目。
2. **采购发票**：库存商品行在预览中多一列“入库成本”；回执显示入库数量与成本。教学模式说明“存货 ↑、应付 ↑，进项税不可抵扣部分计入成本”。
3. **销售发票**：预览多两列“出库成本（FIFO）”“毛利”。库存不足时预览即报错，文案带商品、可用量与需求量，确认按钮不可用；日期早于该商品的日期高水位时报日期链错误，并给出最早可用日期（教学模式说明 INV-A 不允许补录的原因）。确认时的三种结果与提示按 §5 的 C1–C3 表。凭证预览显示销货成本行：每个销货成本科目与每个层科目（及维度组）各一行（D662），逐层明细在库存页的消耗记录中。取消被 R6 拒绝时，提示列出之后的发票并链接过去。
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
| INV-AC-1 | 库存迁移按 §7 的两条路径（全链升级、紧邻升级，前序以实际 base 为准，含先合并的报价迁移）执行后，`foreign_key_check` 为空、`integrity_check` 为 `ok`；商品、配置历史逐行不变；所有引用商品的表行数与 `product_id` 逐行不变 | 集成测试 | Linux CI |
| INV-AC-2 | 库存商品缺存货科目或销货成本科目、或存货科目不是 `INVENTORY` 控制科目时，配置被拒绝；任何新版本把类型改入或改出 `stock` 被拒绝；费用 / 服务商品的规则不变 | 单元 + HTTP 测试 | Linux CI |
| INV-AC-3 | FIFO 纯函数：入库、跨层出库、层尾吃尽、不足拒绝且不扣层、按消耗退回；任一确定性生成的、含四种移动的序列后，§3 的有符号守恒式按“商品 × 科目”成立 | 单元测试（确定性序列） | Linux CI |
| INV-AC-4 | 采购发票含库存商品行：同一凭证借存货（含不可抵扣税）、贷应付；生成一层并固化存货科目；GL 借贷平衡 | 集成测试 | Linux CI |
| INV-AC-5 | 销售发票：同一凭证含收入、销项税与“借销货成本、贷所耗层科目”；成本等于 FIFO 结果；同一发票多行同商品按行号依次消耗；库存不足时拒绝且库、GL、未结项均不变 | 集成测试 | Linux CI |
| INV-AC-6 | 日期链按 R1–R4：早于高水位的过账与取消被拒绝并返回最早可用日期；取消之后高水位不降低，补录仍被拒绝（§5 示例原样作用例）；历史时点在示例各日期上的数量与金额与示例一致；预览与确认结果一致 | 集成测试 | Linux CI |
| INV-AC-7 | 取消按 R5–R9：现有门槛（已结算、有贷项、已撤销）仍各自拒绝；同一发票多行同商品整组判断；非最后一组被拒绝并列出之后的发票；三张发票（入、出、出）连续逆序取消：每取消一张销售发票，它涉及的层的剩余数量与成本与**该发票原过账之前**的快照逐字相同；取消采购发票后其层剩余数量与成本为 0、层记录保留；每步未涉及的层逐字不动；重复取消被拒绝且不产生移动 | 集成测试 | Linux CI |
| INV-AC-8 | 库存商品行的贷项被拒绝（`INVENTORY_CREDIT_UNSUPPORTED`）；非库存贷项行为不变 | 集成测试 | Linux CI |
| INV-AC-9 | 核对：任意过账 / 取消序列后各存货科目 `tradeDifferenceMinor` 为 0；改绑用例：入库借 A → 新版本改绑 B → 入库借 B → 一次出库跨两层，分别贷 A 与 B → 取消该出库；在每一步的日期上，A、B 按科目、按时点的核对均为 0；旧账导入的存货余额只出现在 `otherSourceMinor`；AP/AR 行结果与改动前逐字相同 | 集成测试 | Linux CI |
| INV-AC-10 | 完整重放（重启后重建）得到相同的层、消耗与在库结果，序列含四种移动 | 集成测试 | Linux CI |
| INV-AC-11 | 库存页：列表、`asOf`、详情、深链与地址栏异常按模板逐参数处理；中英文、红绿主题、教学模式、键盘路径如 §8 | 组件测试 + 真实 Chrome | Linux CI；1440 与 390；中 / 英；两主题 |
| INV-AC-12 | 发票预览显示入库成本、出库成本与毛利；不足、日期链、预览过期、取消被拒的提示如 §8，确认不可用或重新预览 | 组件测试 + 真实 Chrome | 同上 |
| INV-AC-13 | 性能，按 §12 的工作量与场景：S1 100 行库存发票预览、S2 同规模确认（单独计时，含校验、事务与持久提交），各 p95 ≤ 2,000 ms；S3 库存列表一页、S4 历史时点列表一页、S5 移动账一页、S6 含存货行的核对，各 p95 ≤ 1,000 ms；夹具确定性生成 | 基准 | main 每晚 Linux Bench（`.github/workflows/bench.yml:4-5`） |
| INV-AC-14 | 主数据页：库存商品类型、存货科目只列 `INVENTORY` 控制科目、销货成本只列 EXPENSE、已保存商品的类型锁定；中英文、红绿主题、键盘 | 组件测试 + 真实 Chrome | 同 AC-11 |
| INV-AC-15 | 事务回滚：按 D656 的顺序，在父记录与库存三表都已写入之后、提交之前注入失败（测试替身让最后一次库存写入之后的步骤抛错），采购与销售各一例；之后库存三表、凭证、未结项、发票与发票状态与事务前逐行相同；另证明正常过账时 `PRAGMA foreign_key_check` 为空；同一幂等键重试成功且只产生一组 | 集成测试 | Linux CI |
| INV-AC-16 | 预览与确认分开时，按 D656 的 C1–C3 各一例：先预览 A，再确认 B，然后确认 A。C1：B 只消耗 A 用不到的余量，A 确认成功且成本等于预览；C2：B 消耗了 A 计划的层但余量仍足，A 返回 `fingerprint stale`；C3：B 使余量不足，A 返回 `INSUFFICIENT_STOCK`；C2、C3 不写任何东西，界面提示与 §5 表一致 | 集成测试 | Linux CI |

## 11. 任务切片（D653）

每片一个分支、一个 PR，按冲突域划分。所有任务书照[任务书模板](tasks/TEMPLATE.md)写，**“可读性”一节必填**，口径只按[路线图 §5 可读性 ①–⑥](roadmap.md#5-团队流程)：

- 新逻辑放新文件，热点文件只加挂接点：`packages/core/src/application/trade-documents.ts`（1064 行）与 `packages/core/src/domain/trade-documents.ts`（814 行）每片净增 ≤ 100（③），任务书写明挂接点与新模块名；
- FIFO 计算、库存过账计划、核对查询、库存页各自一个模块，函数与嵌套按 ②；
- 错误码、预算、分页上限等数字用具名常量（⑤）；
- 测试夹具一律确定性生成（固定种子或枚举），不用 `Math.random`、当前时间或 `randomUUID`（R4，S32 起的做法）。

| 片 | 内容 | 依赖 | 冲突域（主要文件；“写”= 本片唯一写入者） | 验收 |
| --- | --- | --- | --- | --- |
| INV-01a | 库存迁移（§7）与库存三表的存储读写；不暴露行为；不改商品映射 | 实际 base 上的最新迁移（可能是报价迁移） | 写：新迁移文件、`migrations.ts` 文件名列表（共享单文件）、新 `packages/infra/src/storage/inventory-*.ts` | AC-1 |
| INV-01b | 库存商品主数据：契约、校验、存储映射、HTTP、主数据页 | 01a | 写：`contracts/trade-master.ts`、`domain/trade-master*.ts`、**`packages/infra/src/storage/trade-master.ts`**（商品 `type` 与科目的编解码，现有于 `:43-45,104-106`）、`trade-master` HTTP、`TradeMaster.tsx` 与 `trade-master/`、`trade-labels.ts` | AC-2、AC-14 |
| INV-02 | FIFO 纯函数（§4） | — | 写：新 `packages/core/src/domain/inventory-fifo.ts` 及其测试；不碰其他文件 | AC-3 |
| INV-03 | 采购入库过账与采购发票取消；`TRADE` 登记 `INVENTORY`；库存商品贷项拒绝；指纹含入库成本 | 01a、01b、02 | 写：新 `core/application/trade-inventory-*.ts`；`posting-adapters.ts`；`application/trade-documents.ts` 挂接点（热点）；**`contracts/trade-documents.ts` 预览与回执的库存字段：定义整体结构与入库字段** | AC-4、AC-6（入库）、AC-7（采购）、AC-8、AC-15（采购） |
| INV-04 | 销售出库与销货成本、销售发票取消、指纹含所耗层 | 03（同一挂接点与契约，串行） | 写：同 03；**`contracts/trade-documents.ts` 的出库成本与毛利字段** | AC-5、AC-6（出库）、AC-7（销售与逆序）、AC-10、AC-15（销售）、AC-16 |
| INV-05 | 存货核对：按层科目的报表行、历史时点 | 01a、04（出库与冲回的数据形态） | 写：`infra/src/storage/trade-reporting-*.ts`、报表领域类型、报表页核对节 | AC-9 |
| INV-06 | 库存页：只读 API 与页面 | 01a | 写：新 HTTP 路由文件与 `http/index.ts` 注册（共享单文件）；新 `packages/web/src/Inventory.tsx` 与 `inventory/`、新 `ui/inventory-labels.ts`；`App.tsx` 导航（共享单文件） | AC-11 |
| INV-07 | 发票页显示入库 / 出库成本、毛利与各类错误提示 | 03、04 | 写：`packages/web/src/trade-invoices/`；**只读消费** 03/04 定义的响应字段，不改契约 | AC-12 |
| INV-08 | 库存基准与确定性夹具 | 04、05、06 | 写：新 `packages/infra/bench/inventory.ts`；`.github/workflows/bench.yml`（共享单文件） | AC-13 |

**并行**：01a 与 02 可同时开工；01a 合并后 01b、06 互不冲突；03 → 04 → 05 / 07 串行（05 与 07 互不冲突，可并行）。契约文件 `contracts/trade-documents.ts` 只由 03、04 依次写入，07 只读。共享单文件（`migrations.ts`、`http/index.ts`、`App.tsx`、`bench.yml`）按合并顺序串行，Sprint 泳道表的“共享单文件”列写明先后。

## 12. 性能计划（D652）

- **工作量假设**（产品选择，不是容量承诺）：一个法人 2,000 个库存商品、200,000 条库存移动、最多 20,000 个剩余层，叠加现有 100 万 GL 行基准（`packages/infra/bench/reconciliation.ts:56`）。依据：贸易小企业年千级商品、日百级单据的量级取上限。
- **预算**：沿用现有数字，不另立：
  - S1 预览、S2 确认：100 行库存发票（销售，每行一个商品、各跨至少两层），预览与确认**各自单独计时**，确认含校验、事务与持久提交，不扣除排队与锁等待，各 p95 ≤ 2,000 ms（`design/product-guidelines.md:40`；`trade-http.ts:515`）；
  - S3 库存列表一页、S4 历史时点列表一页、S5 移动账一页、S6 含存货行的核对：各 p95 ≤ 1,000 ms（`trade-http.ts:364`）。
  - 验收 AC-13 与这六个场景一一对应。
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
- **迁移证据跟着实际前序走**（D657）：后合并的一方按 §7 的两条路径出证据——全链升级从 020 起、经过先合并的那份迁移；紧邻升级从实际 base 的最新版本起；并核对所有引用商品的表（含报价行）行数与 `product_id` 不变。
- **范围限于**：报价录入、列表、只读详情、转为销售订单（转换后报价只读，记录生成的订单号；同一报价只能转一次）。报价有效期到期后不能转换；有效期规则、编号规则与“转换时按当时的主数据与税率重算”须在任务书中写清。
- **不做库存检查**：报价可以选任何有效的商品类型（含将来的库存商品），不查在库、不预约；转成订单后照订单规则。
- 任务书同样按模板写“可读性”一节与设计阶段质量项。

## 14. 决定（D643–D657）

| 编号 | 决定 | 起因 | 落点 |
| --- | --- | --- | --- |
| D643 | 库存成本方法定为 FIFO，按法人 × 库存商品一个成本池；移动加权平均、标准成本、LIFO 不进 INV-A，留在 OQ-04 的比较范围；同一法人不混用方法 | PO 提出（TL 派发，M2 授权由 PO 与 TL 自定） | [§4](#4-成本方法fifod643) |
| D644 | 库存商品是 `trade_products` 的第三种类型 `stock`，必填存货科目（INVENTORY 控制科目）、销货成本科目与收入科目；用 12 步表重建放宽类型检查；新增库存移动、成本层、消耗三张表，只插入或只改剩余 | PO 提出 | [§3](#3-领域模型)、[§7](#7-迁移与-schemad644) |
| D645 | INV-A 采用“开票即收发”：采购发票过账即入库，销售发票过账即出库；物理收发分离与暂估留到 INV-E | PO 提出 | [§1](#1-范围)、[§9](#9-后续不在-inv-a) |
| D646 | 日期链：商品的日期高水位取其全部移动（含冲回）的最大记账日期；新的过账与冲回不得早于高水位，否则拒绝并提示最早可用日期；INV-A 始终不允许补录，取消不降低高水位；冲回记账日 = 取消动作日（§5 R1–R4） | PO 提出 | [§5](#5-与总账过账的关系d648) |
| D647 | 取消按发票组：一张发票只有在它涉及的每个商品的有效序列（未取消的发票组）中都是最后一组时才可取消，可连续逆序取消；销售按消耗记录原样退回，采购层剩余归零；重复取消沿用现有拒绝；库存商品行的贷项在 INV-A 中拒绝（§5 R5–R9） | PO 提出 | [§5](#5-与总账过账的关系d648) |
| D648 | 库存与发票在同一事务、同一张凭证中过账；入库成本为行净额加不可抵扣税；出库借销货成本、贷存货；零金额成本行不写；`TRADE` 适配器登记 `INVENTORY`；沿用 `trade` 期间准入，不新增期间模块 | PO 提出 | [§5](#5-与总账过账的关系d648) |
| D649 | 存货控制科目用与 AP/AR 相同的核对公式与报表行，INV-A 的 `openingGlMinor` 为 0；旧账存货余额只进 `otherSourceMinor`，不抹平；期初库存按 D25 思路另行设计 | PO 提出 | [§6](#6-核对d649) |
| D650 | FIFO 层内成本：未扣完时按剩余成本 × 消耗量 / 剩余量 half-up 舍入，层的最后一次消耗吃尽尾差；中间值用 BigInt 有理数 | PO 提出 | [§4](#4-成本方法fifod643) |
| D651 | 界面流程：主数据加库存商品类型；采购 / 销售发票预览显示入库成本、出库成本与毛利，不足与日期链错误在预览即报；新增贸易组“库存”页（列表、`asOf`、详情深链、移动账与成本层）；核对表加存货科目；沿用现有组件与规则 | PO 提出 | [§8](#8-界面流程d651) |
| D652 | 性能工作量假设为每法人 2,000 库存商品、200,000 移动、≤ 20,000 剩余层，叠加 100 万 GL 行；预算沿用贸易读 p95 ≤ 1,000 ms、过账 p95 ≤ 2,000 ms；基准夹具确定性生成 | PO 提出 | [§12](#12-性能计划d652) |
| D653 | INV-A 切成 INV-01a、01b、02–08 九片，按冲突域并行（01a 与 02 先行；03 → 04 → 05 / 07），表中标明每个文件的唯一写入者：商品存储映射归 01b，发票预览 / 回执契约由 03 定义结构与入库字段、04 加出库字段、07 只读；共享单文件按合并顺序串行；每份任务书必填“可读性”一节，热点文件只加挂接点 | PO 提出 | [§11](#11-任务切片d653) |
| D654 | 销售报价单（FEAT-02）可作为 S34 第一个开发切片 QUO-01，与本设计评审并行；条件：共享单文件与迁移编号按合并顺序串行，范围限于录入、列表、详情、转订单，不做库存检查 | TL 派发的评估 | [§13](#13-销售报价单能否作为-s34-第一个开发切片d654) |
| D655 | 存货科目在入库时固化到成本层；出库按所耗层的科目贷记，冲回原样反向；核对按层科目汇总，不看商品当前配置；商品可在新版本改绑存货 / 销货成本科目（只影响此后的新移动），但类型不能改入或改出 `stock` | 评审 #491 要求定义改绑后的核对 | [§3](#3-领域模型)、[§5](#5-与总账过账的关系d648)、[§6](#6-核对d649) |
| D656 | 同一事务内先写父记录（发票、凭证、未结项与状态）再写库存，普通外键，不用延迟外键；确认先重算再比较指纹，指纹只含 FIFO 计划（入库成本、所耗层、数量与成本），结果分三种：计划不变则成功、计划变化则 `fingerprint stale`、已不足则 `INSUFFICIENT_STOCK`；R6 是现有取消门槛之上的附加条件 | 评审 #491 要求定义回滚与预览过期 | [§5](#5-与总账过账的关系d648) |
| D657 | 库存迁移与报价迁移谁后合并，谁按实际前序出迁移证据：从 020 起的全链升级（经过先合并的迁移）与从实际 base 最新版本起的紧邻升级，并核对所有引用商品的表行数与 `product_id` 不变 | 评审 #491 要求覆盖 QUO-01 先合并 | [§7](#7-迁移与-schemad644)、[§13](#13-销售报价单能否作为-s34-第一个开发切片d654) |
| D662 | 销货成本与存货的分录按科目与必要维度（发票行显式维度与主数据默认维度）合计，每张发票每组一行，不按发票行或成本层分行；层明细只留在库存移动与消耗记录中；取消整张冲回原凭证，随之按组冲回。原因：逐行写法下 100 行应税发票只要一行跨两个存货科目就有 501 行，超过 `TRADE` 凭证 500 行上限 | M2 决定（评审 #498） | [§5](#5-与总账过账的关系d648)、[§8](#8-界面流程d651) |

编号指针已移到 [S34 期间决定](tasks/S34.md#s34-期间决定)，D658–D661、D663–D674 补记在该表。


## 15. INV-B 库存退货与贷项（D696–D707）

INV-A 拒绝库存商品行的贷项（D647 R9，`INVENTORY_CREDIT_UNSUPPORTED`）。INV-B 让采购、销售发票上的库存商品行可以做**实物退货贷项**：退货随贷项在同一事务、同一张凭证中过账，并且可以随贷项取消冲回。任务书：[INVB-DES](tasks/INVB-DES-inventory-returns-design.md)。本节不改核对公式，也不改任何已有的库存移动记录（S36 砍项线），新增的只是移动种类和外键列。

现状（`9d19c98`）：
- 贷项命令为 `{kind:"credit", invoiceId, revision, lines:[{sourceLineId, quantity}]}`（`packages/core/src/contracts/trade-documents.ts:350-355`）；
- `prepareCredit` 遇到库存商品行，经 `assertNoInventoryCredit` 拒绝（`packages/core/src/application/trade-inventory-credit.ts:8-18`）；
- 金额按累计配额舍入（`trade-action-credit-line.ts:64-105`）；
- 动作确认的写入顺序是：凭证 → 未结项与来源（`trade_item_sources`）→ 动作 → 库存 → 审计（`application/trade-documents.ts:350-378`）。

### 15.1 退货与仅价格贷项（D696）

- 贷项行新增可选字段 `movement`，目前唯一取值是 `"return"`，表示实物退货。
- 库存商品行必须带 `movement:"return"`。不带时视为仅价格贷项（折让），仍按 `INVENTORY_CREDIT_UNSUPPORTED` 拒绝，INV-AC-8 不变，旧客户端行为不变。
- 非库存行带 `movement` 时，按形状错误拒绝（路径 `lines.<i>.movement`）。
- 同一行不能既退货又折让：退货的数量就是贷项数量，金额仍按 FR-T07 由数量推出。
- 界面对库存商品行固定发送 `return`，并显示只读标签“实物退货”。

理由：保持命令向后兼容；仅价格贷项涉及成本层重估，会改动已有层，属于砍项线。

否决的方案：
- 库存商品行默认按退货处理：旧客户端会悄悄改变行为。
- 现在就支持折让并重估成本层：要改已有层，越过砍项线，留到 INV-C 或之后再议。

### 15.2 采购退货成本与上限（D697）

- 新增移动种类 `purchase_return`。
- 只从源发票行入库时形成的那一个成本层扣减，不扫描 FIFO，也不动其他层。
- 成本按 D650 的层内规则计算：未扣完时取 `round_half_up(剩余成本 × 退货量 / 剩余量)`；扣完时吃尽尾差。
- 写入一条 `inventory_consumptions`，层取源入库层；同时扣减该层的剩余量与剩余成本。

上限：
1. 退货量不超过可贷数量（沿用现有贷项数量校验与错误）。
2. 退货量不超过该层剩余量。超出时报新错误 `INVENTORY_RETURN_LAYER_SHORT`，参数为 `product`、`available`（层剩余量）、`required`（退货量）。

不改别的层，也不允许出现负库存。

理由：退回的是哪批货是确定的，取它的入库成本最直观；层已被出库消耗的部分不能再退。

否决的方案：
- 按 FIFO 从最旧的层扣：会把别批货的成本当成退货成本。
- 层不够时从其他层补足：同上，而且会掩盖实物差异。

### 15.3 销售退货成本、拆分、舍入与新层（D698）

- 新增移动种类 `sales_return`。成本取原出库的消耗记录，**按消耗的逆序**（先退最后消耗的那部分）分配退货量。
- 舍入用累计配额：设原出库对层 c 消耗了数量 `qty_c`、成本 `cost_c`，截至本次（含本次）从 c 累计退回 `r_c`，则累计退货成本为 `round_half_up(cost_c × r_c / qty_c)`；本次成本 = 本次后的累计值 − 本次前的累计值。
  - 结果只取决于未取消退货的累计数量，与退货的分次方式无关；最后一次退完时恰好等于 `cost_c`。
  - 规则与贷项金额的 `creditAmounts` 一致，不需要另建“已退状态”表。
- 每个涉及的存货科目各生成一条 `sales_return` 移动，并以该移动为主键建一个新成本层（层主键 = 移动）。新层的科目就是原消耗的层科目（D655）。新层排在 FIFO 的最新位置。
- 累计退货量不超过原出库量，这已由可贷数量保证。

与 D650 的差异：D650 按“剩余量”计算，必须知道每个消耗已经退回了多少，需要新增一张状态表；累计配额不需要，所以这里不沿用。

否决的方案：
- 按消耗比例拆分每次退货：分次退货时尾差无法收敛。
- 恢复原成本层的剩余量：原层可能已被后续出库消耗，会破坏层的单调性与 R6 的逆序约束。
- 新增 `inventory_return_sources` 表记录已退状态：多一张表、多一条写入路径，而累计配额已足够。

### 15.4 种类、schema 与迁移 023（D699、D700）

**D699 种类与列**

- `inventory_movements.kind` 增加四种：`purchase_return`、`sales_return`、`purchase_return_reversal`、`sales_return_reversal`。
- 新列 `credit_id`：引用 `trade_item_sources(company_id,item_id)`，即贷项的动作 id。当且仅当种类是退货或退货冲回时必填。
- 新列 `source_sequence`：引用 `inventory_movements(sequence)`，当且仅当种类是退货时必填。
  - 采购退货指向源行的 `receipt`，销售退货指向源行的 `issue`；
  - 被指向的移动必须是**同一公司**（`company_id`）、同一商品、同一 `document_id` 与 `line_id`。`source_sequence` 是单列外键，只证明目标行存在；发票号、商品号与行号在不同公司可以相同，所以同公司由触发器检查，不靠外键。
- `document_id`、`line_id` 仍填原发票与原行，所以“按发票读移动”的索引照常可用。
- 冲回仍用 `reverses_sequence`，触发器 `reversal_source` 的 CASE 扩展为：`*_reversal` 对应去掉后缀的种类。
- 成本层触发器放宽：`sales_return` 也可以建层，但其科目必须是源出库某条消耗的科目，且初始剩余 = 原始量。
- 消耗触发器放宽：`purchase_return` 也可以写消耗，但层必须是 `source_sequence` 指向的入库层。
- 新增索引：
  - `(company_id,credit_id,sequence) WHERE credit_id IS NOT NULL`，用于取消时按贷项找退货；
  - `(company_id,source_sequence) WHERE source_sequence IS NOT NULL`，用于计算销售退货的累计量。

**D700 迁移 023 与两条升级路径**

- 迁移 023（`packages/infra/migrations/sqlite/023-inventory-returns.sql`）按 SQLite 12 步重建 `inventory_movements`：
  1. 先删除引用该表的层与消耗触发器（`inventory_layers_receipt`、`inventory_consumptions_issue`）。否则在 `legacy_alter_table` 关闭时，改名会因触发器引用已删除的表而失败；
  2. 建新表，按原 `sequence` 原样复制；
  3. 删旧表、改名；
  4. 重建两个索引与全部触发器，再建新的层与消耗触发器。
- 期间外键由迁移执行器处理：`rebuildingParent`（`packages/infra/src/storage/migrations.ts:480-500`）现在只对 021 和 `trade_products` 生效（`:117`、`:510-511`），INV-09 把它泛化为“迁移文件 → 被重建的父表”的映射，023 对应 `inventory_movements`。
- 结构核对的对象名单（`inventoryNames`，`:118`）与 `filenames`（`:110-111`）同步加入 023 的新索引与触发器。
- `inventory_layers`、`inventory_consumptions` 只替换触发器，不重建。
- 按 D657 出两条升级证据，断言不同（020 时三张库存表还不存在，021 才创建）：
  - **从 020 起的全链升级**（经过 021、022 到 023）：业务与外键断言——020 种子中引用商品的表（含报价行）行数与 `product_id` 不变，三张库存表以 023 结构存在，`PRAGMA foreign_key_check` 为空；
  - **从 022 起的紧邻升级**：种子含非空库存数据（收货、出库、冲回，及其层与消耗），做保真断言——三表行数不变，每行 `sequence`、`kind`、`quantity_micros`、`cost_minor` 不变，`PRAGMA foreign_key_check` 为空。
- S36 只有这一个迁移，只由 INV-09 写（D685）。

迁移草案与 021 的逐项对照：

| 约束 | 021 | 023 草案 |
| --- | --- | --- |
| 种类 | `CHECK(kind IN ('receipt','issue','receipt_reversal','issue_reversal'))` | 再加 `'purchase_return','sales_return','purchase_return_reversal','sales_return_reversal'` |
| 冲回 | `CHECK((kind IN (两种冲回))=(reverses_sequence IS NOT NULL))` | `CHECK((kind IN (四种冲回))=(reverses_sequence IS NOT NULL))` |
| 贷项 | 无 | `credit_id TEXT`；`CHECK((kind IN (四种退货相关))=(credit_id IS NOT NULL))`；`FOREIGN KEY(company_id,credit_id) REFERENCES trade_item_sources(company_id,item_id)` |
| 退货来源 | 无 | `source_sequence INTEGER REFERENCES inventory_movements(sequence)`；`CHECK((kind IN ('purchase_return','sales_return'))=(source_sequence IS NOT NULL))` |
| 来源一致 | 无 | 触发器 `inventory_movements_return_source`：来源必须与新行同 `company_id`、同商品、同 `document_id`/`line_id`；`purchase_return` 的来源是 `receipt`，`sales_return` 的来源是 `issue` |
| 冲回来源 | CASE：`receipt_reversal`→`receipt`，否则→`issue`；被冲回行须同公司（021:63） | CASE 覆盖全部四种冲回；同公司约束原样保留；冲回行的 `credit_id` 必须等于被冲回行的 `credit_id`（`IS`） |
| 不可改、不可删 | 两个触发器 | 原样保留 |
| 其他列、外键与两个索引 | 见 021:38-57 | 原样保留，另加两个部分索引 |
| 层的初始化 | 仅允许 `receipt`，初值等于移动 | 允许 `receipt` 或 `sales_return`；`sales_return` 的科目必须属于源出库的消耗 |
| 消耗 | 仅允许 `issue` | 允许 `issue`；或 `purchase_return` 且层等于 `source_sequence` |

```sql
-- 023 草案（INV-09 以此为起点，最终以迁移文件与测试为准）
CREATE TABLE inventory_movements_new (
  sequence INTEGER PRIMARY KEY,
  company_id TEXT NOT NULL REFERENCES ledger_companies(company_id),
  kind TEXT NOT NULL CHECK(kind IN ('receipt','issue','receipt_reversal','issue_reversal',
    'purchase_return','sales_return','purchase_return_reversal','sales_return_reversal')),
  product_id TEXT NOT NULL,
  accounting_date TEXT NOT NULL CHECK(length(accounting_date)=10),
  document_id TEXT NOT NULL,
  line_id TEXT NOT NULL,
  quantity_micros INTEGER NOT NULL CHECK(typeof(quantity_micros)='integer' AND quantity_micros>0),
  cost_minor INTEGER NOT NULL CHECK(typeof(cost_minor)='integer' AND cost_minor>=0),
  journal_id TEXT NOT NULL,
  reverses_sequence INTEGER UNIQUE REFERENCES inventory_movements(sequence),
  credit_id TEXT,
  source_sequence INTEGER REFERENCES inventory_movements(sequence),
  CHECK((kind IN ('receipt_reversal','issue_reversal','purchase_return_reversal','sales_return_reversal'))=(reverses_sequence IS NOT NULL)),
  CHECK((kind IN ('purchase_return','sales_return','purchase_return_reversal','sales_return_reversal'))=(credit_id IS NOT NULL)),
  CHECK((kind IN ('purchase_return','sales_return'))=(source_sequence IS NOT NULL)),
  FOREIGN KEY(company_id,product_id) REFERENCES trade_products(company_id,code),
  FOREIGN KEY(company_id,document_id,line_id) REFERENCES trade_document_lines(company_id,document_id,line_id),
  FOREIGN KEY(company_id,journal_id) REFERENCES journal_entries(company_id,id),
  FOREIGN KEY(company_id,credit_id) REFERENCES trade_item_sources(company_id,item_id)
);
INSERT INTO inventory_movements_new(sequence,company_id,kind,product_id,accounting_date,document_id,line_id,
  quantity_micros,cost_minor,journal_id,reverses_sequence)
SELECT sequence,company_id,kind,product_id,accounting_date,document_id,line_id,
  quantity_micros,cost_minor,journal_id,reverses_sequence FROM inventory_movements;
-- 删旧表、改名，重建 021 的两个索引与全部触发器（冲回 CASE 扩展到四种），再加：
CREATE INDEX inventory_movements_credit ON inventory_movements(company_id,credit_id,sequence) WHERE credit_id IS NOT NULL;
CREATE INDEX inventory_movements_source ON inventory_movements(company_id,source_sequence) WHERE source_sequence IS NOT NULL;
```

否决的方案：
- 另建 `inventory_returns` 表，不改移动表：核对、历史、重放就要从两处取数，§6 的核对查询也得改结构。
- 退货移动的 `document_id` 填贷项 id：贷项不是 `trade_document_lines` 的行，外键无法成立。

### 15.5 日期链（D701）

- 退货移动的记账日 = 贷项日期，按 R2 校验：不得早于该商品的日期高水位，否则报 `INVENTORY_DATE_ORDER`，并给出最早可用日期。
- 贷项取消产生的退货冲回，记账日 = 取消动作日，按 R4 校验。
- 退货与冲回都会推高高水位（D646 口径不变）。

否决的方案：允许退货日期早于后续出库——这需要重放 FIFO，与 INV-A 不补录的原则冲突。

### 15.6 过账（D703）

D703 只覆盖退货部分；贷项本身的收入、税和往来分录沿用 FR-T07。

**采购退货**（AP 贷项）：
- 借 AP（不变）；
- 贷存货（层科目），金额 = 层成本（§15.2）；
- 贷可抵扣进项税（不变）。
- 价格口径的贷项费用（净额 + 税 − 可抵扣税）与层成本只差舍入尾差（层成本本身就是“净额 + 不可抵扣税”按比例取得）。尾差记入商品在原发票日配置的销货成本科目；为 0 时不写。

**销售退货**（AR 贷项）：
- 收入、销项税、AR 三类分录不变；
- 另加“借存货（新层科目）/ 贷销货成本（原发票日的销货成本科目与行维度）”。

共同规则：
- 分组规则同 D662：按科目与必要维度合计，每张贷项每组一行。
- 零金额的成本行不写，但移动、层、消耗照写（D648）。
- 全部进同一张贷项凭证，`TRADE` 适配器已登记 `INVENTORY`（`posting-adapters.ts:9`），不需新增。

否决的方案：
- 退货成本另开一张凭证：两张凭证失去原子性，取消时也要成对冲回。
- 尾差改记存货层：要改已有层的成本，越过砍项线。

### 15.7 取消与依赖（D702）

- 贷项取消时，按 `credit_id` 找出全部退货移动，逐条写冲回：
  - `purchase_return_reversal`：把消耗量、成本加回原层；
  - `sales_return_reversal`：把退货层的剩余量与剩余成本清零，前提是该层剩余仍等于原始值，否则说明已被后续出库消耗，由 R6 拒绝。
- R5、R6 的“发票组”扩展为**带类型的单据组**：
  - 发票组 = (`document`, `document_id`)，只含原始过账移动（`kind IN ('receipt','issue') AND credit_id IS NULL`）；
  - 贷项组 = (`credit`, `credit_id`)，含该贷项的退货移动。
  - 退货移动的 `document_id` 仍是原发票，所以不能再用 `document_id` 单独判断“自身”。
- **原发票取消只取原始过账移动**。`inventoryMovementsOfDocument`（`packages/infra/src/storage/inventory-reads.ts:12-22`）按 `document_id` 读，会一并读到同一发票已冲回的退货与退货冲回；`planInventoryCancel`（`packages/core/src/application/trade-inventory-cancel.ts:37`、`:47-51`）遇到非 `receipt`/`issue` 会报错。INV-11 在读出后只保留 `credit_id IS NULL` 且种类为 `receipt`/`issue` 的移动；`assertNoInventoryCredit`（`trade-inventory-credit.ts:13`）同样只看原始移动。
- **后续单据查询按带类型的自身组排除**（`packages/infra/src/storage/inventory-repository.ts:30-42`，INV-09）：
  - 端口参数 `documentId` 改为 `self: {kind:"document"|"credit", id}`；
  - 候选移动只限原始过账与两种退货：`m.kind IN ('receipt','issue','purchase_return','sales_return')`，再用现有 `NOT EXISTS` 剔除已被冲回的行。四种冲回行本身永远不是候选（它们的 `credit_id` 与被冲回的退货相同，若留作候选，逆序取消 R2 后，R2 的冲回行仍会形成“贷项组 R2”，取消 R1 仍被挡住）；按 `coalesce(credit_id, document_id)` 分组；
  - 自身排除：发票取消用 `NOT (m.credit_id IS NULL AND m.document_id=?)`；贷项取消用 `m.credit_id IS NOT ?`。现有的 `m.document_id<>?` 不能原样用于贷项：它会把同一发票的其他（后续）贷项也当成自身排除掉。
  - 被拒绝时，参数 `laterDocuments` 列出后续发票，新增参数 `laterCredits` 列出后续贷项。贷项没有深链页面，界面以纯文本显示。
- 发票只要还有未取消的贷项，就仍不能取消（沿用现有门槛）；先逆序取消贷项，再取消发票。
- 例：同一发票先后两次退货 R1、R2。先取消 R1 被拒（`laterCredits` = R2）；先取消 R2 再取消 R1 均成功；之后原发票可以取消（退货已全部冲回，不再计入后续组）。
- 文件分配：查询与端口签名归 INV-09；`planInventoryCancel` 的过滤、调用方传 `self` 归 INV-11。

否决的方案：取消贷项时只冲 GL、不冲库存——子账与 GL 会出现差额。

### 15.8 指纹与 C1–C3（D704）

- 退货计划进入 `ctx.dependencies` 与预览：每条退货的层（或消耗）、数量、成本。
- 确认时先重算，再比较指纹（D656）：
  - **C1**：计划不变，成功；
  - **C2**：计划变化（例如期间其他单据改变了层剩余成本），报 `fingerprint stale`；
  - **C3**：层剩余已不足，在比较指纹之前报 `INVENTORY_RETURN_LAYER_SHORT`。

### 15.9 核对、历史与重放（D705）

- 子账查询（`packages/infra/src/storage/trade-reporting-inventory.ts`）的两个分支：
  - **层分支**（`receipt` +、`receipt_reversal` −）加入 `sales_return` +、`sales_return_reversal` −；
  - **消耗分支**（`issue` −、`issue_reversal` +）加入 `purchase_return` −、`purchase_return_reversal` +。
- §6 的核对公式不变。
- 守恒不变式：对每个层，`原始 − Σ消耗 + Σ消耗冲回 = 剩余`，对退货同样成立。
- 历史余额（`asOf`）与重放测试覆盖新种类。

### 15.10 不支持的情形（D706）

| 情形 | 处理 | 验收 |
| --- | --- | --- |
| 库存商品行的仅价格贷项（不带 `movement`） | 拒绝，`INVENTORY_CREDIT_UNSUPPORTED`（文案改为“请选择实物退货”） | INV-AC-26(a) |
| 非库存行带 `movement` | 形状错误，路径 `lines.<i>.movement` | INV-AC-26(b) |
| 期初未结项的贷项（D30） | 沿用现有拒绝 | INV-AC-26(c) |
| 已取消发票的贷项 | 沿用现有拒绝（源移动已冲回时不会到达退货计划） | INV-AC-26(d) |
| 采购退货超过层剩余 | `INVENTORY_RETURN_LAYER_SHORT` | INV-AC-18 |
| 早于高水位的退货 | `INVENTORY_DATE_ORDER` | INV-AC-24 |

### 15.11 界面（D707）

- 沿用贸易调整页（`packages/web/src/trade-adjustments/`），不新增路由，不新增页面。
- **库存行的识别来源**：调整页现在由用户手填 `sourceLineId`，`ActionView`（`action-fields.tsx:6-12`）只带草稿与未结项列表，没有行的库存类型。不新增请求，改为扩展已有的未结项分页响应（`GET /api/v1/trade/open-items`，`use-action-entry.ts:84-100`）：
  - 发票未结项新增字段 `stockLines: string[]`，列出该发票有原始库存移动（`receipt`/`issue` 且 `credit_id IS NULL`）的行 id；非发票项为空数组。这与服务端判定“库存商品行”的口径相同（`assertNoInventoryCredit` 读移动表），所以是可信来源。
  - 服务端每页一次批读：`inventory_movements` 按 `(company_id, document_id IN (…))` 走现有索引 `inventory_movements_document`（`021-inventory.sql:57`），不逐项查询。
  - 页面判定：所选未结项的 `itemId`（即贷项命令的 `invoiceId`，`action-commands.ts:84`）对应行的 `stockLines` 含该行的 `sourceLineId` 时，带 `movement:"return"` 并显示标签；否则不带。每次渲染从当前草稿重新判定，换发票或改行号后不沿用旧类型。
  - 所选发票不在已加载的页中（例如恢复的草稿）时不带 `movement`；若该行实际是库存行，服务端按 `INVENTORY_CREDIT_UNSUPPORTED` 拒绝且无写入，提示用户在列表中重新选择发票。
  - 契约与存储归 INV-11，页面归 INV-12。
- 分配页签：库存商品行的数量输入框旁显示只读标签“实物退货 / Physical return”。
- 结果页签：`CreditLinesTable` 增加“退货成本 / Return cost”与“毛利影响 / Margin effect”两列，只在有库存行时显示。毛利影响 = 销售为 −(净额 − 退货成本)，采购为空。凭证预览照常显示新增的存货与销货成本行。
- 拒绝信息：经 `inventoryRejection` 渲染，`INVENTORY_RETURN_LAYER_SHORT` 显示商品、可退量与需要量；`INVENTORY_CANCEL_ORDER` 在 `laterDocuments` 链接之外，以纯文本列出 `laterCredits`。

线框（分配页签，采购贷项）：

```text
┌ 贷项 · 发票 PI-0007 ───────────────────────────────────────┐
│ 源行            商品     可贷数量   退货数量   类型          │
│ 1 钢管 Φ20      P-001    10         [ 4    ]   [实物退货]   │
│ 2 运费          —        1          [ 0    ]                │
├ 预览 ──────────────────────────────────────────────────────┤
│ 源行  数量  净额     税额   退货成本  毛利影响              │
│ 1     4     400.00   52.00  400.00    —                     │
│ 凭证：借 AP 452.00 / 贷 存货 400.00 / 贷 进项税 52.00      │
└────────────────────────────────────────────────────────────┘
```

新增与修改的文案键（`packages/web/src/ui/trade-labels.ts` 与 `inventory-labels.ts`，中英同时登记）：

| 键 | en | zh |
| --- | --- | --- |
| `tadj.returnTag`（新） | Physical return | 实物退货 |
| `tadj.returnCost`（新） | Return cost | 退货成本 |
| `tadj.marginEffect`（新） | Margin effect | 毛利影响 |
| `tinv.issue.inventoryReturnLayerShort`（新） | Only {available} of {product} remain in the receipt layer; {required} requested. | 入库成本层中 {product} 仅剩 {available}，需要退 {required}。 |
| `tinv.inventory.laterCredits`（新） | Later credits | 后续贷项 |
| `tinv.issue.inventoryCreditUnsupported`（改，en `:258`、zh `:518`） | Stock lines can only be credited as a physical return. | 库存商品行只能按实物退货做贷项。 |
| `tadj.boundary`（改，en `:3-4`、zh `:280-281`） | 删除 “not … physical returns” | 删除“不执行…实物退货” |
| `tadj.teaching`（改） | 补一句：stock lines return at layer / original issue cost | 补一句：库存商品退货按入库层或原出库成本冲回存货 |
| `inv.kind.purchase_return` 等四个（新，`inventory-labels.ts`） | Purchase return / Sales return / … reversed | 采购退货 / 销售退货 / 采购退货冲回 / 销售退货冲回 |

教学模式：
- 教学提示沿用 `TradeAdjustments.tsx:146-148` 的位置与开关，只扩展文案，不新增组件；
- 教学关闭时不显示，验收写入 R3。

键盘与主题：
- 新增的只有只读标签与表格列，没有新的可聚焦控件，Tab 顺序不变；
- 标签用现有 `Badge` 组件，专业红、专业绿两种主题沿用其样式。产品只有这两种主题（`packages/web/src/ui/preferences.ts:3` `Theme = "red" | "green"`），没有暗色主题。

预期 bundle 增长（按 PROC-11 第 2 项）：
- **首屏**：±0。调整页是懒加载路由（`packages/web/src/App.tsx:26-27`），`ui/labels.ts` 与 `trade-labels.ts` 只被懒加载的路由模块导入（`TradeAdjustments.tsx`、`TradeInvoices.tsx` 等），不进入口 chunk。
- **TradeAdjustments 路由 chunk**：≤ 600 B gzip。估算方法：两列表格加标签约 40 行 TSX，参照 TORD-09 每十余行 +25 B 的实测（D683）放大。
- **共享文案 chunk**：≤ 500 B gzip。估算方法：约 10 个中英键约 1.2 KB 原文，gzip 压缩比按约 0.4 计。
- **库存页 chunk**：≤ 100 B gzip。
- 用 `scripts/bundle-measure.mjs` 实测；任何一项超出即停下报 TL，不得事后调预算。

### 15.12 性能（S7–S9）

依据：
- `design/product-guidelines.md:38-40`：不超过 100 行的预览与确认，p95 各不超过 2 秒；
- `packages/infra/bench/inventory.ts:26-27`：`POSTING_BUDGET_MS=2_000`。

在 INV-08 的 `packages/infra/bench/inventory.ts` 中追加三个场景，沿用其夹具（D652 工作量）：

| 场景 | 内容 | 预算 |
| --- | --- | --- |
| S7-P / S7-S | 100 行库存商品贷项预览：采购发票（AP）一组、销售发票（AR）一组，各自 100 行 | 各自 p95 ≤ 2,000 ms |
| S8-P / S8-S | 同方向的贷项确认 | 各自 p95 ≤ 2,000 ms |
| S9-P / S9-S | 同方向的贷项取消 | 各自 p95 ≤ 2,000 ms |

- 一条贷项命令只接受一个 `invoiceId`（`trade-documents.ts:350-355`），所以采购、销售不混在一张贷项里，两种方向各出一组样本、各算 p95，不合并，避免快路径掩盖慢路径。
- 夹具：采购、销售各一张 100 个库存行的发票，在计时外建立。
- 复位：预览无写入，不需复位；每个确认样本之后做一次不计时的取消；每个取消样本之前做一次不计时的确认。取消把采购层加回、把销售新层清零，同一日期重复执行不违反日期链。

为什么有界：
- 采购退货按主键读源层，不扫描 FIFO；
- 销售退货读源出库的消耗（单行有界），累计量走 `inventory_movements_source` 索引；
- 取消走 `inventory_movements_credit` 索引；
- 后续单据查询仍走 `product_date` 索引。

实测数字由 INV-13 给出，在此之前记为“待实测”。

### 15.13 文档与 CHANGELOG

- `docs/user/inventory.md`：新增“§ 退货”一节（采购退货、销售退货、成本、取消顺序、拒绝情形）；§8 已知限制删去“无库存商品贷项”（`:58`），改为“库存商品行只能按实物退货做贷项，不支持仅价格折让”。
- `CHANGELOG.md` `[Unreleased]` 草稿：`- 库存商品行支持实物退货贷项：采购退货按入库层成本、销售退货按原出库成本生成新层；可随贷项取消冲回（INV-B）。` 不改 0.23.0 段（`:79`）。

### 15.14 影响与热点

| 文件 | 现行行数 | 预计净增 | 说明 |
| --- | --- | --- | --- |
| `packages/core/src/contracts/trade-documents.ts` | 831 | ~+15 | `movement` 字段、预览中的退货成本 |
| `packages/core/src/domain/trade-documents.ts` | 868 | ~+10 | 规则名 `inventoryReturnLayerShort` |
| `packages/core/src/application/trade-documents.ts` | 1102 | ~+5 | 把 `prepared.inventory` 泛化为“取消计划或退货计划” |
| `trade-action-credit.ts` / `trade-action-cancel.ts` | 147 / 54 | 各 ≤ +30 | 只加挂接点，计划逻辑放新文件 |

- 退货成本计算是纯函数，放在 `packages/core/src/domain/inventory-returns.ts`，与 `inventory-fifo.ts` 同级；
- 应用层编排放新文件 `application/trade-inventory-return.ts`；
- 错误码登记在 `trade-inventory-errors.ts`，文案键集中登记在 `trade-labels.ts`；
- 每个 PR 的热点净增 ≤ 100 行；新函数 ≤ 80 行，嵌套 ≤ 3 层。

### 15.15 验收（INV-AC-17 起）

| 编号 | 验收 | 证据类型 | 平台 |
| --- | --- | --- | --- |
| INV-AC-17 | 采购退货只扣源入库层，成本按 D650 舍入，最后一次吃尽尾差；其他层不变 | 领域单测 + 集成 | 全平台 |
| INV-AC-18 | 退货量超过可贷数量时报现有错误；超过层剩余时报 `INVENTORY_RETURN_LAYER_SHORT`（含 product/available/required），无写入 | 集成 | 全平台 |
| INV-AC-19 | 销售退货按消耗逆序、累计配额取成本；每个科目一个新层，层科目 = 原消耗科目，新层在 FIFO 最新位置 | 领域单测 + 集成 | 全平台 |
| INV-AC-20 | 同一出库行分多次退货，累计成本与一次退完相同，最后一次恰好等于原成本 | 领域单测（性质测试） | 全平台 |
| INV-AC-21 | 过账：采购 借 AP / 贷 存货（层成本）/ 贷 进项税，尾差记销货成本；销售另加 借 存货 / 贷 销货成本；按 D662 分组；零行不写但移动照写；同一张凭证 | 集成 | 全平台 |
| INV-AC-22 | 存货核对差额为 0；`asOf` 历史与重放包含新种类；守恒不变式成立 | 集成 | 全平台 |
| INV-AC-23 | 贷项取消冲回退货（采购加回层、销售清零新层）；有后续单据组时 `INVENTORY_CANCEL_ORDER` 含 `laterCredits`；有未取消贷项的发票不可取消；同发票两次退货，先取消早一笔被拒；逆序取消两笔后原发票可取消 | 集成 | 全平台 |
| INV-AC-24 | 退货早于高水位时报 `INVENTORY_DATE_ORDER`；冲回日按 R4 | 集成 | 全平台 |
| INV-AC-25 | C1 成功、C2 `fingerprint stale`、C3 先报 `INVENTORY_RETURN_LAYER_SHORT` | 集成 | 全平台 |
| INV-AC-26 | §15.10 的 (a)–(d) 各有一条测试，拒绝且无写入 | 集成 | 全平台 |
| INV-AC-27 | 调整页显示“实物退货”标签、退货成本与毛利影响；库存行识别来自未结项 `stockLines`：同一发票的库存行带 `movement`、非库存行不带，更换发票或行号后不沿用旧类型；中英拒绝文案；教学开/关；专业红、专业绿两种主题（产品无暗色主题）；键盘 Tab 顺序不变；按 PROC-10 在一个 D442 时段跑 R3 | e2e + R3 截图 | Linux CI + Windows R3 |
| INV-AC-28 | bundle 实测不超过 §15.11 的估算；首屏 ±0 | `bundle-measure.mjs` 输出 | Linux |
| INV-AC-29 | S7–S9 按采购、销售两个方向各 100 行分别计时，六个 p95 各 ≤ 2,000 ms；复位方式按 §15.12 | bench | Linux CI |
| INV-AC-30 | 迁移 023：D657 两条升级路径——020 全链做业务与外键断言，022 紧邻用非空库存做保真断言（行数与关键列不变）；`foreign_key_check` 为空；新约束有正、负各一条测试；跨公司同编号（同发票号、商品号、行号）的来源被拒 | 迁移测试 | 全平台 |
| INV-AC-31 | 用户文档与 CHANGELOG `[Unreleased]` 按 §15.13 更新 | 文档评审 | — |

### 15.16 切片

| 切片 | 范围 | 依赖 | 写入域 | 迁移 | 新测试文件（分片权重） | D442 时段 | 与 REFAC-44/45 并行 |
| --- | --- | --- | --- | --- | --- | --- | --- |
| [INV-09](tasks/INV-09-inventory-returns-schema.md) | 迁移 023 与执行器；存储写入；后续单据查询；子账查询 | — | `packages/infra/` | 023（唯一） | 1 个迁移测试、1 个存储测试（改权重） | 否 | 可 |
| [INV-10](tasks/INV-10-inventory-returns-domain.md) | 纯函数 `domain/inventory-returns.ts` | — | `packages/core/src/domain/` | 否 | 1 个单测（改权重） | 否 | 可 |
| [INV-11](tasks/INV-11-inventory-returns-application.md) | 契约字段、退货计划、过账、取消、错误码、未结项 `stockLines` | 09、10 | `packages/core/src/contracts/`、`application/`；`packages/infra/src/storage/trade-document-open-items.ts` | 否 | 1–2 个集成测试（改权重） | 否 | 可 |
| [INV-12](tasks/INV-12-inventory-returns-ui.md) | 调整页、拒绝文案、用户文档、CHANGELOG | 11 | `packages/web/`、`docs/user/`、`CHANGELOG.md` | 否 | 1 个 e2e（改权重） | 是（R3） | 可 |
| [INV-13](tasks/INV-13-inventory-returns-bench.md) | `packages/infra/bench/inventory.ts` S7–S9 | 11 | `packages/infra/bench/` | 否 | 否 | 否 | 可 |

- INV-09 与 INV-10 可并行；
- INV-12 与 INV-13 可并行；
- 凡修改 `scripts/test-shard-weights.json` 的切片，按合并顺序串行，后合并者 rebase 后重算权重。

### 15.17 与 S36 基线 1–8 的对照

| S36 基线（[S36.md:87-94](tasks/S36.md)） | 本节 | 验收 |
| --- | --- | --- |
| 1 采购退货按层成本，受可贷与层剩余限制 | §15.2 | INV-AC-17、18 |
| 2 销售退货按原消耗成本、新层、尾差收敛 | §15.3 | INV-AC-19、20 |
| 3 过账、INV-05、历史与重放 | §15.6、§15.9 | INV-AC-21、22 |
| 4 取消冲回与逆序规则 | §15.7 | INV-AC-23 |
| 5 不支持情形各有测试 | §15.10 | INV-AC-26 |
| 6 界面、文案、主题、键盘、教学、R3 | §15.11 | INV-AC-27、28 |
| 7 性能场景 | §15.12 | INV-AC-29 |
| 8 迁移 023 与 D657 两条路径 | §15.4 | INV-AC-30 |

### 15.18 决定（D696–D707）

| 编号 | 决定 | 起因 | 落点 |
| --- | --- | --- | --- |
| D696 | 贷项行加可选 `movement:"return"`；库存商品行必须带，否则仍报 `INVENTORY_CREDIT_UNSUPPORTED`；非库存行带它是形状错误；不支持仅价格折让 | INVB-DES 问题 1 | [§15.1](#151-退货与仅价格贷项d696) |
| D697 | 采购退货 `purchase_return` 只扣源入库层，按 D650 舍入；超过层剩余报 `INVENTORY_RETURN_LAYER_SHORT` | 问题 2 | [§15.2](#152-采购退货成本与上限d697) |
| D698 | 销售退货 `sales_return` 按消耗逆序、累计配额舍入取成本；每个科目一个新层，排在 FIFO 最新；不新增已退状态表 | 问题 3 | [§15.3](#153-销售退货成本拆分舍入与新层d698) |
| D699 | 移动加四种种类与 `credit_id`、`source_sequence` 两列及配套检查、触发器、部分索引；`document_id`/`line_id` 填原发票行；退货来源须同公司（触发器检查） | 问题 4 | [§15.4](#154-种类schema-与迁移-023d699d700) |
| D700 | 迁移 023 以 12 步重建移动表，层与消耗只换触发器；按 D657 出 020 全链与 022 紧邻两条证据 | 问题 4 | [§15.4](#154-种类schema-与迁移-023d699d700) |
| D701 | 退货记在贷项日、按 R2 校验；退货冲回按 R4 | 问题 5 | [§15.5](#155-日期链d701) |
| D702 | 贷项取消按 `credit_id` 冲回退货；R5/R6 扩为带类型的单据组，按自身组排除；原发票取消只取原始过账移动；拒绝参数加 `laterCredits`（纯文本） | 问题 7 | [§15.7](#157-取消与依赖d702) |
| D703 | 退货成本进同一张贷项凭证：采购贷存货、尾差记销货成本；销售借存货、贷销货成本；按 D662 分组，零行不写 | 问题 6 | [§15.6](#156-过账d703) |
| D704 | 退货计划进指纹与预览；C1 成功、C2 过期、C3 先报层不足 | 问题 8 | [§15.8](#158-指纹与-c1c3d704) |
| D705 | 子账查询纳入新种类，核对公式不变，守恒不变式覆盖退货 | 问题 9 | [§15.9](#159-核对历史与重放d705) |
| D706 | 不支持情形：仅价格贷项、非库存行带 `movement`、期初项、已取消发票，各有验收 | 问题 10 | [§15.10](#1510-不支持的情形d706) |
| D707 | 界面沿用调整页：库存行由未结项响应的 `stockLines` 识别（不加请求）；只读“实物退货”标签、退货成本与毛利影响两列、拒绝文案与教学文案；首屏 ±0，各 chunk 增长按 §15.11 估算，超出即报 TL | 问题 11 | [§15.11](#1511-界面d707) |

[S36 期间决定](tasks/S36.md#s36-期间决定) 注明 D696–D707 以本节为准；下一个可用编号见该表之后的指针。
