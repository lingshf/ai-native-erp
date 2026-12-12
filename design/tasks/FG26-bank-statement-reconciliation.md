# FG26 银行对账单导入与自动对账

- Sprint：S65（迁移线，D1178）　依赖：无前置任务；三个切片 FG26-A → FG26-B → FG26-C **串行**，同一开发线，前一片合并后下一片才开工　建议分支：`fg26a-bank-statements`、`fg26b-bank-matching`、`fg26c-bank-adjustments`
- 需求来源：FG-26 / FR-126 / TC-126（[requirements.md:107](../requirements.md)、[test-cases.md:122](../test-cases.md)）；对账口径按 OQ-07（[requirements.md:139](../requirements.md)）；设计原则 D-BANK（[design.md:261](../design.md)）。
- 冲突域（逐个列文件）：见下文[冲突域](#冲突域)。
- **不涉及**：既有迁移 001–036；`/bank-reconciliation`（FA-6 余额调节表计算器，`packages/core/src/application/bank-reconciliation.ts`、`contracts/bank-reconciliation.ts`、✦ `bankReconciliation`）；`trade_payments` / `settlements`（迁移 011）与收付款流程；凭证规划器与更正链逻辑；FA/MA 教材目录与走查慢测；外币。
- 类型：业务功能（新增迁移、过账通道 adapter、新页面、新 ✦ 范围）
- 优先级：P1（M 路线图的端到端缺口里唯一的现金对账环节；TL 已排进 S65，D1178）

## 现状（main `35f6262`）

| # | 事实 | 来源 |
| --- | --- | --- |
| 1 | 现金科目只靠科目类别与报表组识别：`category='ASSET' AND report_group='cash'`；没有银行账户实体 | `packages/infra/migrations/sqlite/002-master-data.sql:17–19`；`packages/core/src/application/business-event-cash.ts:52` |
| 2 | 科目 `purpose` 取 general / control / clearing / suspense；控制科目必须 `manual_allowed=0`，`control_module` 可为 `BANK` | `002-master-data.sql:25–36` |
| 3 | 贸易收付款凭证的现金方来自贸易配置 `cashAccount`，`sourceRef` 为 `TRADE-PAY:<paymentId>` | `packages/core/src/contracts/trade-master.ts:44`；`packages/core/src/application/trade-settlement-journal.ts:60,112,125,129` |
| 4 | `trade_payments` / `settlements` 没有现金科目、银行参考号或币种列 | `packages/infra/migrations/sqlite/011-trade-settlements.sql`（`git grep -n -i -e bank -e cash -e currency -e "ref TEXT" -- packages/infra/migrations/sqlite/011-trade-settlements.sql` 退出码 1，无命中） |
| 5 | 凭证行没有行级摘要；凭证头有 `source_ref`、`memo`；`sourceRef` 须匹配 `^[ -~]{0,100}$`；行有 `accounting_date`、`period` 列，索引 `journal_lines_period_account(company_id,period,account_code)` | `004-journals.sql:17,29–30,58`；`packages/core/src/domain/journals.ts:173` |
| 6 | 过账 adapter 表：TRADE、LEGACY（含控制模块 BANK）、TAX、FX、JOBCOST、PROCCOST、ABCCOST；新模块须登记一行 | `packages/core/src/application/posting-adapters.ts:9–14` |
| 7 | 最新迁移为 036，迁移清单在 `migrations.ts` | `packages/infra/src/storage/migrations.ts:125,163,169` |
| 8 | HTTP 未设 `bodyLimit`，用 Fastify 默认 1 MiB | `git grep -n -c -F "bodyLimit" -- packages` 输出为空（0 处） |
| 9 | 总账与结账导航组已有 `/bank-reconciliation`（FA-6 计算器，标签 `shell.bankReconciliation`）；`/costing-postings` 是同类业务页先例 | `packages/web/src/app/navigation.ts:63,81`；`routes.ts:32,72`；`lazy-pages.ts:144` |
| 10 | `bank-reconciliation` 这个名字已被 FA-6 的契约子路径、✦ 范围与 `demo-textbook.ts` 占用 | `packages/core/package.json:42`；`contracts/ai-interpret.ts:70`；`contracts/demo-textbook.ts:30` |
| 11 | 没有通用审批机制；"批准"在本项中就是预览 + 指纹 + 显式确认（同 GL-COST-01） | `GL-COST-01-job-costing-posting.md` D1049 ⑥ |
| 12 | 浏览器端没有文件选择控件先例 | `git grep -n -F 'type="file"' -- packages/web/src` 退出码 1，无命中 |

## 设计决定（产品负责人）

总体设计记为 D1177，S65 迁移线范围记为 D1178（见[决定](#决定)）。下文 §1–§9 是开发依据；数字均由 [`fg26-verify.py`](#证据要求) 重放（规则 34）。

### §1 切片与顺序

| 切片 | 内容 | 迁移 | 页面 |
| --- | --- | --- | --- |
| FG26-A | 银行账户登记；规范 CSV v1 导入（校验、重复、连续性）；作废最近一张；列表与明细 | **037（全部表一次建好）** | 新增 `/bank-statements` |
| FG26-B | 自动匹配、人工选择、取消匹配；未达账项与待记账视图 | 无 | 同页明细加匹配栏 |
| FG26-C | 银行发起调整（手续费、利息、其他）与 1 分更正的预览 + 批准过账；完成对账；✦ `bankStatement`；GUI 端到端慢测 | 无 | 同页加调整与完成 |

ISO 20022 camt.053、BAI2、MT940 教学适配器放到以后的 FG26-D（OQ-07 允许分版本），本次只做规范 CSV。

### §2 银行账户

- 一个银行账户对应一个总账科目。登记条件：`category='ASSET'`、`report_group='cash'`、`purpose='general'`、`active=1`；不满足返回 `account_not_cash` / `account_inactive` / `account_purpose`。同一科目再登记返回 409 `account_taken`。
- 币种 = 公司记账本位币，公司币种小数位 ≠ 2 返回 `currency_scale`（同 D1049 ②）。外币银行账户不在本项。
- 字段：`id`（由公司 + `commandKey` 派生的 v4 形 id）、`accountCode`、`name`（1–80 字）、`createdAt`。登记后不可改不可删（教学账套用新科目新登记即可）。
- `reconcile_from` = 该账户第一张未作废对账单的开始日；它之前的总账发生额只以期初余额形式参与。

### §3 规范 CSV v1

- 编码 UTF-8，去掉开头 BOM；按 RFC 4180 解析；`\r\n` 统一为 `\n`，末尾补一个换行后的文本称为**规范文本**，其 SHA-256 用于判重。表头固定为 `date,amount,reference,description,bank_ref`（区分大小写，列序固定）。
- 每行：

  | 列 | 规则 | 错误码 |
  | --- | --- | --- |
  | `date` | `YYYY-MM-DD`，在对账单 `[startDate, endDate]` 内 | `line_date`、`line_date_range` |
  | `amount` | `-?(0\|[1-9]\d*)(\.\d{1,2})?`，非零，绝对值 ≤ 9,007,199,254,740,991 分；正数为存入，负数为支出；不接受千分位、货币符号、括号负数 | `line_amount` |
  | `reference` | ≤ 100 字符，可空 | `line_reference` |
  | `description` | ≤ 200 字符，可空；不含控制字符 | `line_description` |
  | `bank_ref` | 1–60 个可打印 ASCII，首字符非空格；文件内唯一 | `line_bank_ref`、`line_bank_ref_repeat` |

  列数不为 5 返回 `line_columns`（未加引号的千分位金额落在这里）。
- 文件：1–2,000 行（不含表头），原始字节 ≤ 400,000；超出分别返回 `line_count`、`too_large`，整份拒绝，不部分导入。
- 请求体以 JSON 文本字段 `csv` 发送。最坏情形每个字节在 JSON 中转义为 2 字节（`"`），400,000 × 2 = 800,000 < 1 MiB 默认上限（现状 8），不改 `bodyLimit`；控制字符已在校验中拒绝。
- 页面用 `<input type="file" accept=".csv,text/csv">` 读取为文本，不新增依赖；也可粘贴文本。
- 表单字段：银行账户、对账单号（1–40 个可打印 ASCII，同账户唯一）、开始日、结束日（开始 ≤ 结束）、期初余额、期末余额。

### §4 导入校验（预览与确认都跑同一函数）

按以下顺序收集错误，全部返回，前端按字段与行号展示：

1. 字段与每行（§3）。
2. `balance_mismatch`：期初 + Σ行金额 ≠ 期末。
3. 连续性：
   - 第一张：`opening_mismatch` 若期初 ≠ 总账该科目在开始日之前的余额；
   - 之后各张：`opening_mismatch` 若期初 ≠ 上一张（未作废、按开始日最近）的期末；`statement_gap` 若开始日 ≠ 上一张结束日 + 1 天；`statement_overlap` 若开始日 ≤ 上一张结束日。
4. 重复：`duplicate_file`（同账户未作废对账单中有相同规范文本 SHA-256）；`duplicate_bank_ref`（某行 `bank_ref` 已存在于同账户未作废对账单）；`duplicate_number`。
5. 确认时另核预览指纹，不同返回 409 `stale`；同 `commandKey` 重试返回原对账单（幂等，同 D1049 ⑥ 做法：先读已提交事实再核指纹）；同 `commandKey` 不同请求返回 409 `command_reused`。

作废：只能作废该账户最近一张，且它没有有效匹配与调整（否则 `void_blocked`）；作废写事件，不删行；作废后可重新导入同一文件。

### §5 匹配（FG26-B）

- **候选**：同一银行账户科目上、日期 ≥ `reconcile_from` 的凭证行；有符号金额 = 借 − 贷；已有有效匹配的行与 FG26-C 调整生成的行不再是候选。
- **参考号规范化**：NFKC → 大写 → 删除空白与 `- _ / . : #`。`inv - 0311` 与 `ＩＮＶ＃０３１１` 都规范为 `INV0311`。空串不参与参考号匹配。
- **自动匹配**（按钮触发，只对本对账单未匹配的行；确定性，与行序无关）：
  1. 参考号轮：边 = 金额相等、日期差 ≤ 3 天、规范化 `reference` 等于凭证规范化 `sourceRef` 或 `memo`；两端都唯一的边成立，规则 `reference`。
  2. 金额日期轮：在剩余行上，边 = 金额相等、日期差 ≤ 3 天；两端都唯一的边成立，规则 `amountDate`。
  3. 其余为未匹配；有 ≥ 2 个候选的标“有歧义”，由用户选择。
- **人工匹配**（规则 `manual`）：金额必须相等；日期差不限，但界面显示“相差 N 天”，N > 3 时加文字提醒（不是颜色）。理由：支票等常在 3 天以上才到银行，只按 3 天会让对账永远完不成。OQ-07 的“≤ 3 天”用于自动匹配（D1177 ④）。
- 一对一：一条对账单行最多一个有效匹配，一条凭证行最多一个有效匹配（迁移触发器保证，§7）。
- 取消匹配写 `bank_match_events(unmatched)`，对账单完成前都可取消；完成后拒绝 `statement_completed`。
- 匹配本身不生成凭证、不改总账（TC-126“不暗中记账”）。

### §6 调整与更正（FG26-C）

- 适用：没有对应凭证的银行发起项（手续费、利息、其他）。
- 方向：行金额为正 → 借银行科目 / 贷对方科目；为负 → 借对方科目 / 贷银行科目。金额 = |行金额|。凭证日期 = 行日期，期间须开放（否则 `period_closed`）。
- 对方科目：启用、`manual_allowed=1`、非控制、不是银行科目本身；类别按种类：`fee` 须 `EXPENSE`；`interest` 行为正须 `REVENUE`、为负须 `EXPENSE`；`other` 不限类别。违反返回 `counter_*` 错误码（`counter_inactive`、`counter_manual`、`counter_control`、`counter_self`、`counter_kind`）。
- **1 分更正**（规则 `correction`）：对账单行与某候选凭证行金额只差 1 分（公司最小单位）时，用户可选择该凭证行并批准一张 1 分更正凭证；差额 ≠ 1 分返回 `correction_amount`。匹配记录同时引用原凭证行与更正凭证。
- 预览返回凭证草稿与指纹；确认须带指纹与 `approve: true`，否则 `approval_required`。经 `JournalService.adapter("BANK")` 写入，`module = "BANK"`，`sourceRef` = `BANK:<statementId>:<lineNo>:adj` 或 `:corr`（最长约 50 字符，满足现状 5 的 100 字符上限）。写入后自动生成规则 `adjustment` / `correction` 的匹配。
- adapter：`posting-adapters.ts` 追加 `BANK: Object.freeze([] as const)`；不加子账期间模块。
- 调整不可取消；需要撤回时用既有凭证冲销，冲销后该对账单行回到未匹配（冲销凭证行也落在银行科目上，作为普通候选）。

### §7 完成对账（FG26-C）

前提：该账户所有更早的对账单已完成（否则 `previous_open`）；本对账单每行都有有效匹配（否则 `unmatched_lines`，列出行号）。再核恒等式：

```
期末余额 = B_end − T_out + T_ahead
B_end   = 总账银行科目截至结束日的余额
T_out   = 日期在 [reconcile_from, 结束日] 内、未与“本张及更早对账单”匹配的凭证行之和（未达账项）
T_ahead = 日期在结束日之后、已与“本张及更早对账单”匹配的凭证行之和
```

不等返回 `reconcile_difference`，附差额，不能完成。完成写 `bank_statement_events(completed)`，同时保存 `B_end`、`T_out`、`T_ahead` 快照；之后若总账变动使实时重算不等，明细页显示文字警告“完成后总账已变动”，不自动改状态。

**例题**（`fg26-verify.py` 原样输出见 PR 正文）：公司小数位 2，银行科目 1002，3 月 1 日前总账余额 50,000.00。

| 凭证行 | 日期 | 金额 | sourceRef / memo |
| --- | --- | --- | --- |
| B1 | 03-02 | 12,000.00 | `TRADE-PAY:p-r1` |
| B2 | 03-05 | -3,500.00 | `TRADE-PAY:p-p1` |
| B3 | 03-10 | -800.00 | memo `INV-0310` |
| B4 | 03-10 | -800.00 | memo `INV-0311` |
| B5 | 03-30 | 2,000.00 | `TRADE-PAY:p-r2` |
| B6 | 03-31 | -1,200.00 | `TRADE-PAY:p-p2` |
| B7 | 03-19 | -450.00 | memo `office rent` |
| B8 | 03-21 | -450.00 | memo `office rent` |
| B9 | 03-27 | 999.99 | `TRADE-PAY:p-r3` |
| B10 | 04-02 | 600.00 | `TRADE-PAY:p-r4` |

3 月对账单（2026-03-01 至 03-31，期初 50,000.00，期末 58,027.34）：

| 行 | 日期 | 金额 | reference | 结果 |
| --- | --- | --- | --- | --- |
| L1 | 03-03 | 12,000.00 | | 自动 `amountDate` → B1 |
| L2 | 03-05 | -3,500.00 | | 自动 `amountDate` → B2 |
| L3 | 03-11 | -800.00 | `INV-0311` | 自动 `reference` → B4 |
| L4 | 03-12 | -800.00 | | 自动 `amountDate` → B3（参考号轮后只剩 B3） |
| L5 | 03-20 | -450.00 | | 有歧义（B7、B8），人工选 B7 |
| L6 | 03-31 | -35.00 | `BANK FEE` | 无候选；`fee` 调整：借对方 / 贷 1002 35.00 |
| L7 | 03-31 | 12.34 | `INTEREST` | 无候选；`interest` 调整：借 1002 / 贷对方 12.34 |
| L8 | 03-28 | 1,000.00 | | 无等额候选；B9 差 1 分，`correction`：借 1002 / 贷对方 0.01 |
| L9 | 03-31 | 600.00 | | 自动 `amountDate` → B10（相差 2 天，跨月） |

完成核对：`B_end` 57,777.34，`T_out` 350.00（B5、B6、B8），`T_ahead` 600.00（B10），差额 0.00，可以完成。反例：

- 不批准 L6 手续费 → `unmatched_lines`，行号 [6]。
- 导入 3 月对账单后补记一张 2026-02-27、-200.00 的银行凭证（早于 `reconcile_from`）→ `B_end` 57,577.34，`reconcile_difference` 200.00。
- 期末写 58,027.33 → `balance_mismatch`；第一张期初写 49,999.99 → `opening_mismatch`。

4 月对账单（04-01 至 04-30，期初 58,027.34 = 3 月期末，期末 58,377.34）：L1 04-01 2,000.00 自动 → B5；L2 04-08 -1,200.00 人工 → B6（相差 8 天）；L3 04-09 -450.00 人工 → B8（相差 19 天）。完成核对 `B_end` 58,377.34，`T_out` 0.00，`T_ahead` 0.00，差额 0.00。开始日写 04-02 → `statement_gap`；写 03-31 → `statement_overlap`。

### §8 迁移 037

文件 `packages/infra/migrations/sqlite/037-bank-statements.sql`，登记在 `migrations.ts` 并导出 `bankStatementMigrationVersion`。风格同 036：公司复合键、文本 id、`*_minor` 整数、CHECK、`WITHOUT ROWID`、`RAISE(ABORT)` 不可变触发器。文件头写回滚说明（只能前进；回滚用 036 快照 `backup` / `restore`）。

| 表 | 主键 | 要点 |
| --- | --- | --- |
| `bank_accounts` | (company_id, id) | `account_code` 外键到 `accounts`，(company_id, account_code) 唯一 |
| `bank_statements` | (company_id, id) | bank_account_id、number、start_date、end_date、opening_minor、closing_minor、file_sha256、command_key、line_count；(company_id, bank_account_id, number) 唯一；CHECK start ≤ end、line_count 1–2000 |
| `bank_statement_lines` | (company_id, statement_id, line_no) | date、amount_minor（≠ 0）、reference、description、bank_ref；`bank_ref` 的账户内唯一由应用层按未作废对账单检查（作废后可重导） |
| `bank_matches` | (company_id, id) | statement_id、line_no、journal_entry_id、journal_line_no（调整为 NULL）、rule ∈ reference / amountDate / manual / adjustment / correction、adjustment_entry_id、created_at；BEFORE INSERT 触发器：同一对账单行或同一凭证行已有未取消的匹配时 ABORT |
| `bank_match_events` | (company_id, match_id, seq) | kind = unmatched |
| `bank_adjustments` | (company_id, id) | statement_id、line_no、kind ∈ fee / interest / other / correction、counter_account、entry_id、fingerprint |
| `bank_statement_events` | (company_id, statement_id, seq) | kind ∈ voided / completed；completed 存 b_end_minor、t_out_minor、t_ahead_minor |

全部表 UPDATE / DELETE 由触发器拒绝。索引：`bank_statements(company_id, bank_account_id, start_date)`；`bank_matches(company_id, journal_entry_id, journal_line_no)`；`bank_matches(company_id, statement_id, line_no)`。

迁移测试 `packages/infra/test/bank-statement-migration.test.ts`，五项同 036：(a) 注入失败时整体回滚；(b) 036 及之前数据不变；(c) CHECK 与唯一约束；(d) 不可变触发器；(e) 第二个有效匹配被拒。

### §9 接口

前缀 `/api/v1/companies/:company`（同 `costing-posting.ts:23`）。请求 schema 用 `z.strictObject`。

| 切片 | 方法与路径 | 说明 |
| --- | --- | --- |
| A | `POST /bank-accounts`、`GET /bank-accounts` | 登记 / 列表 |
| A | `POST /bank-statements/preview`、`POST /bank-statements` | 预览返回解析结果、错误与指纹；确认带 `commandKey` 与指纹 |
| A | `GET /bank-statements?bankAccount=&cursor=` | 每页 50，按 `(start_date DESC, id DESC)` 复合游标 |
| A | `GET /bank-statements/:id?page=` | 头与行；行每页 100 |
| A | `POST /bank-statements/:id/void` | §4 |
| B | `POST /bank-statements/:id/auto-match` | 返回新增匹配数与有歧义行 |
| B | `GET /bank-statements/:id/lines/:lineNo/candidates` | 等额候选，含日期差 |
| B | `POST /bank-matches`、`POST /bank-matches/:id/unmatch` | 人工匹配 / 取消 |
| B | `GET /bank-statements/:id/reconciliation` | `B_end`、`T_out`、`T_ahead`、差额、未达账项列表（每页 100） |
| C | `POST /bank-adjustments/preview`、`POST /bank-adjustments` | §6 |
| C | `POST /bank-statements/:id/complete` | §7 |

### §10 ✦ `bankStatement`（FG26-C）

- 新范围 `bankStatement`（不用 `bankReconciliation`，现状 10）。非计算范围：上下文来自账簿记录。
- 请求 `{ kind: "bankStatement", statementId }`，严格 schema；服务端读库构造上下文。
- 上下文白名单：状态（open / completed / voided）、行数、按规则的匹配数、未匹配数、有歧义数、期初、期末、存入合计、支出合计、`B_end`、`T_out`、`T_ahead`、差额。**不发送**：银行账户名、科目代码与名称、对账单号、行的 reference / description / bank_ref、凭证 id、往来单位。
- 演示回答三态（已平 / 有未匹配 / 有差额）× 中英 × 教学开关。D990 守护按规则 33 非计算范围：每类最宽上下文 + ≥ 500 个种子随机记录 + 结构上界，四种组合都 ≤ 1200 字符；最宽金额串 `-90,071,992,547,409.91`（22 字符），最宽计数 `2,000`（5 字符）。PR 正文贴最大长度。
- `journalEntry` ✦ 对 BANK 凭证沿用，不加字段。

### §11 页面

- `/bank-statements`，导航“总账与结账”组，放在 `/bank-reconciliation` 之后；标签 `shell.bankStatements`：“银行对账单” / “Bank statements”。FA-6 计算器标签不变。
- 主路径：选银行账户（没有时显示登记表单）→ 对账单列表 → “导入”打开表单（文件或粘贴、六个字段）→ “预览”显示行表与错误 → “确认导入” → 明细。
- 明细：头部（期间、期初、期末、状态）；行表列为 行号、日期、金额、reference、匹配状态（文字 + 图标：已匹配 / 有歧义 / 未匹配）、操作；每页 100。B 加“自动匹配”按钮、行内“选择凭证”对话（候选表：凭证日期、金额、sourceRef、相差天数）。C 加“调整”“更正”“完成对账”与对账汇总（`B_end`、未达账项、`T_ahead`、差额）。
- 跳转全部用路由器 `Link` / `navigate`（D677）。
- 教学模式开：汇总下方显示恒等式与每项来由；关：不显示。
- 用户可见变化：新增“银行对账单”导航项与页面；FA-6 页面不变。

## 导航与历史

只新增一个路由与列表 → 明细的路由跳转（`navigate`），不加 `popstate` / `hashchange` / `beforeunload` 监听。导入表单未提交时离开不拦截（可接受的限制：输入丢失；文件可重选）。

## R3 对话框

不适用：不使用 `alert` / `confirm` / `prompt` / `beforeunload`；“选择凭证”“调整预览”是页面内对话层（DOM），不是浏览器对话框。取证仍按 `scripts/r3/dialogs.mjs` 调 `watchDialogs`，每步期待 0 次，收尾 `close()`。

## 夹具时间与 ID

适用：新增种子 `seedBankStatements(db, { today, nextId })`（`packages/infra/test/support/bank-statement-seed.ts`），由测试传固定日期与计数器；对账单、匹配、调整 id 都由 `nextId` 或命令标识派生，不用 `randomUUID` / `Date.now()`。PR 正文附同参数两次生成的账套哈希，两者相同。幂等键与临时目录名属于例外“被测请求的幂等键、临时目录名”。

## 范围

FG26-A、B、C 三片，见 §1–§11。

## 入口参数与异常

| 参数 | 情形 | 表现（文案键） | 恢复路径 |
| --- | --- | --- | --- |
| `company` | 不在已加载列表 | 沿用应用外壳对未知公司的既有处理，本页不另写 | 外壳提供的公司切换 |
| `:id`（对账单） | 格式非法 | 400，页面新键 `bankStatement.invalidId` | 返回列表 `Link` |
| `:id` | 不存在 | 404，新键 `bankStatement.notFound` | 返回列表 `Link` |
| `page` | 非正整数或超出 | 回到第 1 页 / 最后一页 | 自动 |
| `bankAccount` | 未登记 | 显示登记表单 | 登记 |
| — | 只有一个银行账户 | 自动选中，选择框仍可操作 | — |
| — | 其他失败 | 新键 `bankStatement.loadFailed` | “重试”按钮 |

**工具输入边界**（✦）：请求 schema 严格，多余字段 400；`statementId` 不存在返回 `invalid`，不调用模型；作废的对账单返回 `invalid`；上下文只有计数与金额，没有条目列表，不需要截断上限。负向测试各一条。

## 不在范围

- ISO 20022 / BAI2 / MT940（FG26-D）；外币银行账户；一对多、多对一匹配（拆单、合并到账）。
- 开始对账时已存在的未达账项：第一张对账单期初须等于总账余额（D1177 ②）。教学账套从余额一致的日子开始。
- 给 `trade_payments` 补现金科目或银行参考号；银行子账 FG-25。
- 从 FA-6 计算器页跳转或预填。
- 撤销“完成”。

## 验收标准

| AC | 切片 | 验收 | 证据类型 | 平台 | 来源 |
| --- | --- | --- | --- | --- | --- |
| 1 | A | §3 每个错误码一条负向用例；2,000 行接受、2,001 行 `line_count`；400,001 字节 `too_large`；BOM / CRLF 与无 BOM / LF 的规范文本 SHA-256 相同 | 单元 | Linux CI | 新增 `core/test/bank-statement-csv.test.ts` |
| 2 | A | §4：`balance_mismatch`、`opening_mismatch`（第一张与后续）、`statement_gap`、`statement_overlap`、`duplicate_file`、`duplicate_bank_ref`、`duplicate_number`、`stale`、`command_reused` 各一条；同 `commandKey` 重试返回同一 id；作废后同一文件可重导；`void_blocked` | HTTP 测试 | Linux CI | 新增 `infra/test/http/bank-statements.test.ts` |
| 3 | A | §2 四个登记错误码与 `currency_scale` | HTTP 测试 | Linux CI | 同上 |
| 4 | A | 迁移 037 五项（§8 a–e）；文件头含回滚说明 | 集成 | Linux CI | 新增 `infra/test/bank-statement-migration.test.ts`；`grep -n "restore" .../037-bank-statements.sql` |
| 5 | B | §7 例题 3 月 L1–L4、L9 的自动结果与规则逐条相等；L5 标有歧义；打乱行序结果相同 | 单元 | Linux CI | 新增 `core/test/bank-matching.test.ts` |
| 6 | B | 人工匹配：金额不等拒绝；日期差 8 天、19 天接受并返回相差天数；第二个有效匹配被拒；取消后可重配；完成后取消返回 `statement_completed`；匹配前后总账凭证数不变 | HTTP 测试 | Linux CI | 新增 `infra/test/http/bank-matching.test.ts` |
| 7 | C | §6：方向、对方科目五个错误码、`period_closed`、`approval_required`、`correction_amount`；凭证 `module = "BANK"`、`sourceRef` 形式；重试幂等 | 核心单测与 HTTP | Linux CI | 新增 `core/test/bank-adjustment.test.ts`、`infra/test/http/bank-adjustments.test.ts` |
| 8 | C | §7 例题：3 月 `B_end` 57,777.34、`T_out` 350.00、`T_ahead` 600.00 可完成；三个反例错误码与差额 200.00；4 月三项为 58,377.34 / 0.00 / 0.00；先完成 4 月返回 `previous_open` | 场景测试 | Linux CI | 新增 `infra/test/scenarios/fg26-bank-reconciliation.test.ts` |
| 9 | C | 恒等式性质：≥ 500 个种子随机账本，全部行匹配时差额恒为 0 | 单元 | Linux CI | `core/test/bank-matching.test.ts` |
| 10 | C | ✦ `bankStatement`：上下文键集与 §10 白名单 `toEqual` 全等；不发送清单逐项断言不出现；D990 四组合 ≤ 1200，PR 贴最大长度 | 单元 | Linux CI | 新增 `core/test/ai-interpret-bank-statement.test.ts`；演示回答测试 |
| 11 | A–C | GUI 慢测：全键盘完成登记 → 导入（预览错误一次再改正）→ 自动匹配 → 人工选择 → 调整 → 更正 → 完成；中英、红绿主题；1440 与 390 px；≤ 60 s | 真实 Chrome | Linux CI | A 新增 `infra/test/http/bank-statements-gui.slow.test.ts`，B、C 逐片追加步骤 |
| 12 | C | 教学模式开显示恒等式说明，关不显示 | 组件测试 | Linux CI | 新增 |
| 13 | 全部 | `/bank-reconciliation` 与 FA-6 走查不变 | `git diff` + 慢测 | Linux CI | `git diff --stat origin/main -- packages/web/src/BankReconciliation* packages/core/src/application/bank-reconciliation.ts` 为空 |
| 14 | 全部 | 新测试文件都有分片权重 | 命令 | 本机 + CI | `node scripts/ci.ts weights-check` |
| 15 | 全部 | bundle 按[预期 bundle 增长](#预期-bundle-增长)；超出停下报 TL | bundle-measure | Linux CI（`Bundle measure` 工作流） | PR 正文 |

改变控件可用状态的操作（规则 29）：选账户、预览成功 / 失败、确认导入、自动匹配、选择凭证、取消匹配、调整、完成；PR 正文按“操作 → 测试 `path:line`”逐项对应。

页面中有成立条件的句子（规则 30）：“可以完成对账”“差额 X”“完成后总账已变动”“相差 N 天（超过 3 天）”各从 `reconcileStatus`、`dateGap` 两个判定函数取结果，各有一条反例断言不显示。规则 33：两个判定函数在 `packages/web/src/` 中的调用点 PR 正文附 `git grep -n` 输出，每次渲染只算一次。

## 性能考虑

- **规模**：每张对账单 ≤ 2,000 行；候选凭证行取银行科目在 `[开始日 − 3 天, 结束日 + 3 天]`（人工匹配时 `[reconcile_from, 今天]`）。
- **读写路径与索引**：候选查询按 `journal_lines_period_account` 覆盖的期间范围 + 日期过滤（`004-journals.sql:58`），不新增凭证表索引；037 自带 §8 三个索引。
- **查询次数**：自动匹配每次固定 3 次查询（行、候选、已有匹配），内存中按（金额，日期）分桶匹配，O(n log n)；不允许逐行查询。完成核对固定 3 次聚合查询。
- **分页**：列表 50、行 100、未达账项 100，keyset。
- **事务**：导入、自动匹配、调整、完成各一个写事务。
- **前端**：明细每页一次请求；预览只渲染前 100 行与全部错误。
- **预算**：不设新的耗时阈值；AC5 另有一条 2,000 行 × 2,000 候选的用例，须在默认超时内完成并在 PR 正文贴耗时；既有 Full / Bench 不应退化。

### 预期 bundle 增长

估算按规则 9 分组成，A 开工前在实际 base 上跑一次 `bundle-measure`，实测超出即停下报 TL。

| 切片 | 首屏 | 路由 `src/BankStatements.tsx` | 共用面板与 `InterpretButton` | 共享契约块 | 自动加载闭包 |
| --- | --- | --- | --- | --- | --- |
| A | ≤ +130 B（导航一项 + 路由登记 + 懒加载入口 + 两个标签 ≈ 110 B + 余量 20 B） | 新路由 ≤ 20,480 B（表单与校验 ≈ 6 KB、行表与分页 ≈ 4 KB、中英文案 ≈ 5 KB，余量约 5 KB） | 不适用：A 不引入 ✦ | 新契约 `contracts/bank-statement*` 只被本路由加载，计入路由 | 无 |
| B | ±0 | +12,288 B | 不适用 | 同上 | 无 |
| C | ±0 | +12,288 B | 首次静态引入 `InterpretButton`，共用 `_interpret-button.js` 整块计入（D864 ⑬）；面板 ≤ +450 B | 同上 | 无 |

参数示例（C）：`--first-screen <base 实测 + 0> --route src/BankStatements.tsx=+12288 --chunk src/BankStatements.tsx=+12288 --chunk _interpret-panel.js=+450`；具体键名以 base manifest 为准，PR 正文附完整输出。

## 可读性

- 热点：`packages/web/src/ui/labels.ts`（256 行），只加两行；`navigation.ts`、`routes.ts`、`lazy-pages.ts` 各一行；`posting-adapters.ts` 一行。
- 结构：解析与校验 `core/src/application/bank-statement-csv.ts`；匹配 `bank-matching.ts`；调整 `bank-adjustment.ts`；完成核对 `bank-reconcile.ts`；HTTP `infra/src/http/bank-statements.ts`（超过 250 行时按切片拆 `bank-matching.ts`、`bank-adjustments.ts`）；页面 `web/src/BankStatements.tsx` + `web/src/bank-statement/`。
- 新文件 ≤ 250 行，函数 ≤ 80 行，嵌套 ≤ 3 层（路线图 §5 可读性）。

## 设计阶段质量项

- **UI**（applicable）：§11；沿用 `/costing-postings` 的表格、预览与确认布局；空（无账户 / 无对账单）、加载、错误（字段旁 + 行号列表）、禁用（预览前确认禁用）四态；1440 与 390 px；全键盘；中英；红绿主题下状态用文字与图标；教学模式开关。
- **功能边界**（applicable）：core 纯函数（解析、匹配、核对）→ application 服务（读写仓储、调 `JournalService`）→ HTTP → 页面。总账只经 BANK adapter 写入；匹配与对账单表只由本模块写。
- **性能计划**（applicable）：见“性能考虑”。
- **类型**（applicable）：TS 原生类型。

## 证据要求

- 每片 PR 正文：迁移测试（A）、`schema_migrations` 前后版本（A）、036 快照还原演练（A）、vitest 汇总行与目标文件耗时、`bundle-measure` 完整输出、`weights-check` 输出、断言 → `file:line` 表、规则 29 / 30 / 33 对照。
- 真实 Chrome：AC11，390 px 每步断言 `document.documentElement.scrollWidth <= window.innerWidth`；行表遮挡用 `packages/infra/test/support/ai-interpret-layout.ts` 的 `expectFrameClear`（1440 px），390 px 用 `expectOverlay` + `expectNoOverflow` + `expectWordsWhole`（D1169 规则 18 先例）。
- 例题数字：PR 正文贴 `fg26-verify.py` 的原样输出（脚本附在本任务书 PR 正文）。
- 独立 QA 在合并前于候选 head 上验收：A 的 AC2、AC4、AC11；B 的 AC5、AC6、AC11；C 的 AC7–AC11。R3 必需（新增迁移、adapter、不可变表）。
- 合并后检查：首个覆盖合并提交的 main Full 由 TL 在 PR 评论记录；合并前门槛是证据计划完整（D585）。
- Demo：迁移线不与 Demo 窗口并行（D480）。

## 冲突域

- **专属文件**：`core/src/contracts/bank-statement*.ts`、`core/src/application/bank-*.ts`（不含既有 `bank-reconciliation.ts`）；`infra/src/http/bank-*.ts`；`infra/src/demo-ai-bank-statement.ts`；037 迁移与其仓储；`web/src/BankStatements.tsx`、`web/src/bank-statement/`；上列新测试文件与 `test/support/bank-statement-seed.ts`。
- **共享文件**（只追加；前一项合并后 rebase 并重新 grep）：`posting-adapters.ts`；`migrations.ts`；`navigation.ts`、`routes.ts`、`lazy-pages.ts`；`ui/labels.ts`；`contracts/ai-interpret.ts` 与范围目录、演示回答登记、`demo-answer-cases.ts`；`packages/core/package.json` exports 与 `package-exports.test.ts`、`scripts/check-boundaries-data.mjs` 的 `applicationContracts`（新契约子路径）；`scripts/test-shard-weights.json`；`docs/ai.md` 范围总数（后合并者改）。
- **受影响的 e2e 断言**：`git grep -n "nav-group-ledger" -- packages` 只命中 `packages/web/src/app/navigation.ts:56` 一处，无测试按组 id 断言；导航项总数类断言开发者按规则 28 检索后在 PR 列出。
- **受影响的文档**：`docs/` 用户文档新增一节“银行对账单”，合并后由 Knowledge Lead 在 S65 RC 清单修改；`design/tasks/FAMA-teaching-scenarios.md:44,78` 与 `S64.md` 的 FG-26 状态本 PR 已改。
- **不碰**：见文首“不涉及”。

## 决定

| 决定 | 内容 | 类别 | 依据 |
| --- | --- | --- | --- |
| D1177 | FG-26 设计：<br>① 分 FG26-A（银行账户 + 规范 CSV v1 导入，迁移 037 一次建全部表）、B（匹配）、C（调整 / 更正 / 完成 / ✦ / GUI）三片串行；ISO 20022、BAI2、MT940 留给 FG26-D；<br>② 银行账户 = 一个 ASSET / cash / general / 启用的总账科目，币种为本位币、小数位 2；第一张对账单期初须等于总账余额，不支持开始时已有的未达账项；<br>③ CSV 表头 `date,amount,reference,description,bank_ref`，带符号金额，1–2,000 行、≤ 400,000 字节，JSON 文本提交，不改 `bodyLimit`；整份校验，出错不部分导入；判重按规范文本 SHA-256、`bank_ref`、对账单号；连续性要求首尾相接、期初接上期末；只能作废最近一张且无匹配与调整；<br>④ 自动匹配两轮（参考号、金额日期），两端唯一才成立，日期差 ≤ 3 天（OQ-07）；人工匹配金额须相等、日期差不限但显示并提醒 > 3 天；一对一，触发器保证；匹配不记账；<br>⑤ 银行发起项与 1 分更正经预览 + 指纹 + 显式批准，由新 adapter `BANK: []` 记账，`sourceRef` 为 `BANK:<statementId>:<lineNo>:adj` / `:corr`；<br>⑥ 完成须更早对账单已完成、每行有匹配、且 期末 = `B_end` − `T_out` + `T_ahead`，否则 `reconcile_difference`；完成保存快照，之后总账变动只提示；<br>⑦ 新页面 `/bank-statements`（“银行对账单”），FA-6 `/bank-reconciliation` 不变；新 ✦ 非计算范围 `bankStatement`，只发计数与金额 | 设计（PO 提议） | 本文；OQ-07；D-BANK；GL-COST-01（D1049） |
| D1178 | S65 迁移线范围：FG26-A → B → C 串行占一条开发线，迁移 037 只在 A；S65 其他项不得新增迁移，非迁移项可按共享文件规则并行；放宽 S64 D1171 ③ 中“不与计算器线并行”。排期经 TL 批准（常规产品决定），不再等用户确认 | 范围（TL 批准，PO 记录） | TL 消息；D1171 ③；D480 |
