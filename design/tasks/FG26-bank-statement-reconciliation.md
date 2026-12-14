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
  | `reference` | ≤ 100 字符，可空；不含控制字符 | `line_reference` |
  | `description` | ≤ 200 字符，可空；不含控制字符 | `line_description` |
  | `bank_ref` | 1–60 个可打印 ASCII，首字符非空格；文件内唯一 | `line_bank_ref`、`line_bank_ref_repeat` |

  列数不为 5 返回 `line_columns`（未加引号的千分位金额落在这里）。字段内不得含换行（控制字符），所以一行就是一条记录。
- 文件：1–2,000 行（不含表头），原始字节 ≤ 400,000。原始字节 = JSON 解析后 `csv` 字符串的 UTF-8 长度（含 BOM 与 CR，规范化之前）。两个门槛**独立判定**：只超行数返回 `line_count`，只超字节返回 `too_large`，都超时两个都返回；整份拒绝，不部分导入。例：2,000 行短文件 50,043 字节接受；2,001 行短文件只 `line_count`；2,000 行宽文件 580,043 字节只 `too_large`（`fg26-verify.py`）。
- **金额总量**（`amount_total`）：期初、期末、存入合计、支出合计的绝对值都须 ≤ 9,007,199,254,740,991 分（下称 MAX）；用 BigInt 精确计算后判定，不用浮点。例：2,000 行交替 ±MAX 时存入、支出合计各 90,071,992,547,409,910.00，返回 `amount_total`。
- 请求体以 JSON 文本字段 `csv` 发送，页面用 `JSON.stringify`（非 ASCII 原样发送）。各列都拒绝控制字符，所以转义只发生在换行、`"`、`\`，每字节最多变 2 字节：400,000 字节最坏约 800,011 字节 < 1 MiB 默认上限（现状 8），不改 `bodyLimit`。其他客户端若发来超过 1 MiB 的原始请求，由 Fastify 在解析前返回 413，页面按 `too_large` 显示。
- 页面用 `<input type="file" accept=".csv,text/csv">` 读取为文本，不新增依赖；也可粘贴文本。
- 表单字段：银行账户、对账单号（1–40 个可打印 ASCII，同账户**永久**唯一，含已作废的）、开始日、结束日（开始 ≤ 结束）、期初余额、期末余额。

### §4 导入校验（预览与确认都跑同一函数）

按以下顺序收集错误，全部返回，前端按字段与行号展示：

1. 字段与每行（§3），以及 `amount_total`。
2. `balance_mismatch`：期初 + Σ行金额 ≠ 期末。
3. 连续性：
   - 第一张：`opening_mismatch` 若期初 ≠ 总账该科目在开始日之前的余额；
   - 之后各张：`opening_mismatch` 若期初 ≠ 上一张（未作废、按开始日最近）的期末；`statement_gap` 若开始日 ≠ 上一张结束日 + 1 天；`statement_overlap` 若开始日 ≤ 上一张结束日。
4. 重复：`duplicate_file`（同账户未作废对账单中有相同规范文本 SHA-256）；`duplicate_bank_ref`（某行 `bank_ref` 已存在于同账户未作废对账单）；`duplicate_number`（同账户任何对账单，**含已作废的**，已用该单号）。
5. 确认时另核预览指纹，不同返回 409 `stale`；同 `commandKey` 重试返回原对账单（幂等，同 D1049 ⑥ 做法：先读已提交事实再核指纹）；同 `commandKey` 不同请求返回 409 `command_reused`。

作废：只能作废该账户最近一张、状态为未完成、且没有有效匹配与有效调整的对账单（已完成返回 `statement_completed`，须先按 §7 重新打开；其余返回 `void_blocked`）。作废写事件，不删行，终态不可恢复。

作废后重导（纠错）：同一文件可以重导，但必须用**新单号**（如 `2026-03-R1`），因为单号永久占用（迁移中的唯一约束不分状态）；`bank_ref` 仍保留银行原始流水号，可追溯。业务影响：系统单号可能与银行打印单号不同，页面在明细头显示“替代已作废的 `<原单号>`”（导入时可选填被替代的单号，只作显示）。原 `commandKey` 重试仍返回原（已作废）对账单；重导必须用新 `commandKey`。

### §5 匹配（FG26-B）

- **候选**：同一银行账户科目上、日期 ≥ `reconcile_from` 的凭证行；有符号金额 = 借 − 贷。以下不是候选：已有有效匹配的行；`module = 'BANK'` 的凭证行（调整、更正及其冲销）；已被冲销、替换或重分类的原凭证（在 `journal_corrections.original_id` 中）及其更正输出中 `role='reversal'` 的凭证行。它们照常按日期计入 §7 的 `B_end`、`T_out`。
- **参考号规范化**：NFKC → 大写 → 删除空白与 `- _ / . : #`。`inv - 0311` 与 `ＩＮＶ＃０３１１` 都规范为 `INV0311`。空串不参与参考号匹配。
- **自动匹配**（按钮触发，只对本对账单未匹配的行；确定性，与行序无关）：
  1. 参考号轮：边 = 金额相等、日期差 ≤ 3 天、规范化 `reference` 等于凭证规范化 `sourceRef` 或 `memo`；两端都唯一的边成立，规则 `reference`。
  2. 金额日期轮：在剩余行上，边 = 金额相等、日期差 ≤ 3 天；两端都唯一的边成立，规则 `amountDate`。
  3. 其余为未匹配，按 3 天内候选再分三类：**有歧义**（≥ 2 个候选）；**争用**（恰 1 个候选，但该凭证行也是本对账单另一未匹配行的候选，即凭证端度数 ≥ 2）；**无候选**。三类都由用户处理，页面用文字区分。例：两条 03-15、-100.00 的对账单行与唯一一条 03-15、-100.00 凭证行，自动匹配都不配，两行都标“争用”；人工把其中一行配上后，另一行变为“无候选”。
- **人工匹配**（规则 `manual`）：金额必须完全相等，否则 `amount_mismatch`（例：L8 1,000.00 不能人工配 B9 999.99，只能走 §6 一分更正）。日期差 ≤ 3 天直接接受；> 3 天须请求带 `confirmCrossPeriod: true`（界面勾选“确认跨期”），否则 `cross_period_unconfirmed`。匹配记录保存日期差 `day_gap`、`cross_period_confirmed` 与 `actor`（单用户，固定 `LOCAL`，同现有审计列 `002-master-data.sql:52`）。界面始终显示“相差 N 天”，N > 3 时显示勾选框与文字提醒（不是颜色）。理由：支票、在途款常在 3 天以上才到银行，只按 3 天会让对账永远完不成。这是 OQ-07“日期差最多 3 天”的例外，TL 已批准（D1177 ④；`requirements.md` OQ-07 已加注）。边界用例：差 3 天不勾选接受；差 4 天不勾选 `cross_period_unconfirmed`；差 4 天勾选接受并记录。
- 一对一：一条对账单行最多一个有效匹配，一条凭证行最多一个有效匹配（迁移触发器保证，§8）。
- **有效匹配**：没有 `unmatched` 事件，且所引用的凭证（`journal_entry_id`：原凭证；`adjustment_entry_id`：调整或更正凭证）都未出现在 `journal_corrections.original_id` 中。这条判定只定义一次，即迁移 037 的视图 `bank_valid_matches`（§8）；触发器、候选、完成核对、明细页与 ✦ 都读这个视图，不各自实现。原凭证、调整或更正凭证事后被冲销、替换或重分类时，匹配自动**失效**，该行按未匹配处理，不写事件。因为 `journal_corrections` 只增不删（`004-journals.sql:98–99`），失效后不会恢复成有效，所以可直接重配。已被更正的凭证不能再被匹配（触发器拒绝，候选也排除）。
- 取消匹配写 `bank_match_events(unmatched)`，对账单未完成时可取消；已完成时拒绝 `statement_completed`。规则为 `adjustment` / `correction` 的匹配不能取消（`reverse_required`，037 触发器拒绝写事件），只能按 §6 冲销其 BANK 分录，这样取消匹配不会留下有效的 BANK 分录。
- 匹配本身不生成凭证、不改总账（TC-126“不暗中记账”）。

### §6 调整与更正（FG26-C）

- 适用：没有对应凭证的银行发起项（手续费、利息、其他）。
- 方向：行金额为正 → 借银行科目 / 贷对方科目；为负 → 借对方科目 / 贷银行科目。金额 = |行金额|。**凭证日期**：行日期所在期间为 `open` 时 = 行日期；否则（`frozen` / `closed`，过账要求期间为 `open`，`packages/core/src/domain/journals.ts:228`）默认取行日期之后最早一个开放期间的第一天，用户也可在请求中指定任一开放期间内、不早于行日期的日期；没有可用日期返回 `period_closed`。不重新打开已关闭期间（`closed` 不可逆，`packages/core/src/domain/master-data.ts:203`）。凭证日期与行日期相差 > 3 天时须 `confirmCrossPeriod`，同人工匹配；匹配记录照常保存 `day_gap`。
- 对方科目：启用、`manual_allowed=1`、非控制、不是银行科目本身；类别按种类：`fee` 须 `EXPENSE`；`interest` 行为正须 `REVENUE`、为负须 `EXPENSE`；`other` 不限类别。违反返回 `counter_*` 错误码（`counter_inactive`、`counter_manual`、`counter_control`、`counter_self`、`counter_kind`）。
- **1 分更正**（规则 `correction`）：对账单行与某候选凭证行金额只差 1 分（公司最小单位）时，用户可选择该凭证行并批准一张更正凭证。更正金额 c = 对账单行带符号金额 − 原凭证行带符号金额，只能是 +1 或 −1 分，否则 `correction_amount`。c > 0：借银行 / 贷对方；c < 0：借对方 / 贷银行。更正凭证日期同调整（行日期；期间未开放时取之后最早开放期间的第一天或用户指定日期）。原凭证与对账单行的日期窗口同人工匹配（> 3 天须 `confirmCrossPeriod`）。匹配记录同时引用原凭证行与更正凭证行；§7 中两行**各按自己的日期**计入：日期 ≤ 结束日的进 `B_end`，> 结束日的进 `T_ahead`，两者都不进 `T_out`，所以合计恰为对账单行金额，不漏不重。例（`fg26-verify.py`）：03-31 的 500.00 对 04-01 的 500.01，更正 −0.01（03-31），`B_end` −0.01、`T_ahead` 500.01，差额 0；对 04-01 的 499.99，更正 +0.01，`T_ahead` 499.99，差额 0；对 03-29 的 499.99，两行都在期内，差额 0。
- 预览返回凭证草稿与指纹；确认须带指纹与 `approve: true`，否则 `approval_required`。经 `JournalService.adapter("BANK")` 写入，`module = "BANK"`，`sourceRef` 按 [D1194](#决定) 编号：一行的第 1 笔 BANK 调整或更正为 `BANK:<statementId>:<lineNo>:adj` 或 `:corr`；同一行后续各笔加序号 `:adj:N` / `:corr:N`，N = 该行已有的 `bank_adjustments` 笔数 + 1（调整与更正共用同一计数，含已冲销的）。原因：`receipts_source` 为 UNIQUE(company_id, source_ref)（`packages/infra/migrations/sqlite/004-journals.sql:7`），同一行冲销后再调整（例：A6 → A6c、K8 → K8b）若沿用原 ref 会冲突。带序号后最长约 55 字符，仍满足现状 5 的 100 字符上限；不加迁移，不改接口。写入后自动生成规则 `adjustment` / `correction` 的匹配。
- adapter：`posting-adapters.ts` 追加 `BANK: Object.freeze([] as const)`；不加子账期间模块。
- **冲销调整或更正**：`POST /bank-adjustments/:id/reverse`，同样预览 + 指纹 + `approve: true`，经 BANK adapter 走既有 reverse 更正链（写 `journal_corrections`）。BANK 凭证只能由 BANK adapter 更正（`packages/core/src/domain/journal-plan-corrections.ts:34` 要求原凭证 `module` 与 adapter 相同），所以普通凭证页面不能冲销它们，冲销只有这一入口。只在对账单未完成时允许，已完成返回 `statement_completed`（须先重新打开）。`sourceRef` 沿用被冲销调整的序号（[D1194](#决定)）：第 1 笔为 `BANK:<statementId>:<lineNo>:rev`，第 N 笔为 `:rev:N`，因此同一行多次冲销也不冲突；`bank_adjustment_reversals` 把冲销凭证连到原调整，原调整又连着原对账单与行号，所以冲销始终能追溯到原对账。
  - **冲销日期**：采用 TL 的建议，见 D1177 ⑤。原调整日期所在期间为 `open` 时，默认与原调整同日；否则默认取原调整日期之后最早一个开放期间的第一天，即在当前开放期间记账，不重新打开已关闭期间。用户可指定任一开放期间内的日期，但不得早于更正链最新日期（既有规则 `packages/core/src/domain/journal-plan-corrections.ts:56–60`，违反时沿用既有错误 `journalError("date", "correction")`，不另造错误码）；没有可用日期返回 `period_closed`。
  - **计入方式**：冲销后该调整的匹配失效，行回到未匹配。原调整与冲销都不是候选，但仍是银行科目的凭证行，与其他凭证行一样**各按自己的日期**计入 §7：日期 ≤ 结束日的进 `B_end`，且因未被有效匹配而进 `T_out`；日期 > 结束日的都不计入（未匹配行不进 `T_ahead`）。所以**这两笔分录对 `B_end − T_out` 的净贡献为 0**：同日冲销时二者都在本期两项中相抵；跨截止日时，原调整在本期 `B_end` 与 `T_out` 中自身相抵，冲销进入下一期，在下一期两项中相抵。**但差额会变**：原调整失效使该行失去有效匹配，原来由它提供的调节贡献被移除，差额（对账单期末余额 − 调整后账面余额，§7）变为原差额加上该行带符号金额（L6 原差额 0、行金额 −35.00，变为 −35.00），完成返回 `unmatched_lines`。用户再做一次调整（日期规则同上）后差额回到原差额（本例为 0）。明细页把这类行放在“已冲销或已更正（无需银行对应）”分组，不列为待到账。
  - **遗留 BANK 分录**：一行的 BANK 调整或更正分录只要未被冲销，就视为该行“在账”。匹配失效（例如更正所引用的原凭证被其所属模块冲销）时，该分录仍有效，所以对该行的任何新匹配（人工、调整、更正）都被拒绝 `reverse_required`（037 触发器检查同行未冲销的 `bank_adjustments.entry_id`），响应列出须先冲销的调整 id；完成时该行仍未匹配，`unmatched_lines` 中同时标注 `reverse_required`。这样不会出现原有分录未冲销又再记一笔的多记。例（`fg26-verify.py` SQL 重放）：L9 500.00 与 B11 499.99 做更正 K9 +0.01；B11 被贸易模块冲销后，再调整 +500.00 与人工配替代凭证 B11b 500.00 都返回 `reverse_required`；冲销 K9 后人工配 B11b 成功，该行相关总账净额 B11b + K9 + RK9 = 500.00，等于行金额。另例：L8 1,000.00、B9 999.99，更正 K8 被冲销后人工配 B9 返回 `amount_mismatch`；再做一分更正 K8b 后成功，净额 B9 + K8 + RK8 + K8b = 1,000.00。
  - 例 1（同截止日，期间开放）：3 月 L6 手续费 A6 被冲销（R6，03-31）后：`B_end` 57,812.34、`T_out` 350.00、`T_ahead` 600.00，差额 −35.00，完成返回 `unmatched_lines` [6]；再做一次 −35.00 调整后 `B_end` 57,777.34、`T_out` 350.00、`T_ahead` 600.00，差额 0。
  - 例 2（跨截止日，`fg26-verify.py`）：3 月已完成，3 月总账期间已关闭，4 月对账单未完成。重新打开 3 月，冲销 L6 调整 A6，得 R6x：04-01、+35.00。只冲销时 `B_end` 57,777.34、`T_out` 315.00、`T_ahead` 600.00，差额 −35.00，返回 `unmatched_lines` [6]；再调整 L6，得 A6c：04-01、−35.00、`day_gap` 1。3 月为 `B_end` 57,777.34、`T_out` 315.00（B5、B6、B8、A6）、`T_ahead` 565.00（B10、A6c），差额 0，可以再次完成；4 月为 `B_end` 58,377.34、`T_out` 0.00（A6 与 R6x 相抵）、`T_ahead` 0.00，差额 0。

### §7 完成对账（FG26-C）

前提：该账户所有更早的未作废对账单已完成（否则 `previous_open`），且都没有失效匹配（否则 `previous_invalid`，列出单号与行号）；本对账单每行都有有效匹配（否则 `unmatched_lines`，列出行号）。再核恒等式：

```
期末余额 = B_end − T_out + T_ahead
B_end   = 总账银行科目截至结束日的余额
T_out   = 日期在 [reconcile_from, 结束日] 内、未与“本张及更早对账单”有效匹配的银行科目凭证行之和（未达账项；含不作候选的被更正原凭证与冲销行，§6）
T_ahead = 日期在结束日之后、已与“本张及更早对账单”匹配的凭证行之和
```

“已匹配”只算有效匹配（视图 `bank_valid_matches`）；失效匹配的凭证行按未匹配计。不等返回 `reconcile_difference`，附差额，不能完成。完成写 `bank_statement_events(completed)`，同时保存 `B_end`、`T_out`、`T_ahead` 快照。

**金额范围**（`amount_range`）：`B_end`、`T_out`、`T_ahead`、差额用 SQLite 整数求和（int64，溢出时 SQLite 报错）或 BigInt 精确计算，任一绝对值 > MAX 或求和溢出都返回 422 `amount_range`（响应体按 [D1186](FG27-cash-forecast.md#决定)：`UNPROCESSABLE` / `api.error.unprocessable` / `params.reason` = `amount_range`），对账汇总、完成与 ✦ 都不继续，不用浮点近似。对账单侧数值已由 `amount_total` 限在 MAX 内，所以合法汇总里每个金额都 ≤ MAX。例：总账两笔 MAX 与 1 分使 `B_end` = MAX + 1 → `amount_range`；期末 MAX、`B_end` −MAX 使差额 2 × MAX → `amount_range`。

**完成后失效与恢复**：

- 已完成对账单出现失效匹配（原凭证事后被冲销、替换或重分类）时，实时重算按 `bank_valid_matches` 把该凭证行计入 `T_out`（日期 ≤ 结束日）或移出 `T_ahead`（日期 > 结束日），通常会出现差额。但差额可能被其他总账变动抵消，也指不出是哪一行，所以不以差额作判定，而是按“有效匹配”逐行实时判定：明细页显示文字警告“完成后有 N 行匹配已失效”并列出行号，状态显示“已完成（有失效）”；后续对账单完成返回 `previous_invalid`。
- 之后若只是总账变动使实时重算不等（无失效匹配），显示“完成后总账已变动”，不阻断后续。
- **重新打开**：`POST /bank-statements/:id/reopen`，带原因（1–200 字），写 `bank_statement_events(reopened)`；只允许该账户**最近一张已完成**的对账单（否则 `reopen_not_latest`），要恢复更早的一张须从最新一张起逐张重新打开。重新打开后：可取消匹配、重配、冲销调整；再次完成写新的 `completed` 事件与新快照，旧快照保留在事件中。
- 例（`fg26-verify.py`）：3 月完成后，B1 在 04-05 被贸易模块冲销（R1），L1 失效；实时重算 `B_end` 57,777.34、`T_out` 12,350.00（B1 计入）、`T_ahead` 600.00，差额 12,000.00；4 月完成返回 `previous_invalid`。（若仍把 L1 → B1 当作有效，差额为 0.00，这就是不能各处各算有效性的原因。）重新打开 3 月，补记收款 B1b（04-05），L1 人工配 B1b（相差 33 天，勾选确认跨期）：`B_end` 57,777.34、`T_out` 12,350.00（B5、B6、B8、B1）、`T_ahead` 12,600.00（B10、B1b），差额 0.00，可以再次完成。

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
| `bank_statements` | (company_id, id) | bank_account_id、number、start_date、end_date、opening_minor、closing_minor、file_sha256、command_key、line_count、replaces_number（可空，只作显示）；(company_id, bank_account_id, number) 唯一（不分状态，作废后单号仍占用）；CHECK start ≤ end、line_count 1–2000、`abs(opening_minor)`、`abs(closing_minor)` ≤ MAX |
| `bank_statement_lines` | (company_id, statement_id, line_no) | date、amount_minor（≠ 0）、reference、description、bank_ref；`bank_ref` 的账户内唯一由应用层按未作废对账单检查（作废后可重导） |
| `bank_matches` | (company_id, id) | statement_id、line_no、journal_entry_id、journal_line_no（调整为 NULL）、rule ∈ reference / amountDate / manual / adjustment / correction、adjustment_entry_id、day_gap（整数 ≥ 0）、cross_period_confirmed（0/1，CHECK day_gap ≤ 3 或为 1）、actor（CHECK = 'LOCAL'）、created_at；BEFORE INSERT 触发器 `bank_matches_one_valid`：同一对账单行或同一凭证行在 `bank_valid_matches` 中已有记录，或新记录引用的凭证已出现在 `journal_corrections.original_id` 时 ABORT（已失效的旧匹配不挡重配）；同一对账单行存在未冲销的 BANK 分录（`bank_adjustments.entry_id` 不在 `journal_corrections.original_id`，且不是本记录的 `adjustment_entry_id`）时 ABORT `reverse_required`（§6 遗留 BANK 分录） |
| `bank_match_events` | (company_id, match_id, seq) | kind = unmatched；BEFORE INSERT 触发器：所指匹配规则为 `adjustment` / `correction` 时 ABORT（`reverse_required`，§5） |
| 视图 `bank_valid_matches` | — | `bank_matches` 中满足以下两条的记录：没有 `unmatched` 事件；且 `journal_corrections` 中没有 `original_id` 等于本记录 `journal_entry_id` 或 `adjustment_entry_id` 的行（同公司）。这是“有效匹配”的唯一定义（§5），触发器与应用读模型共用 |
| `bank_adjustments` | (company_id, id) | statement_id、line_no、kind ∈ fee / interest / other / correction、counter_account、entry_id、fingerprint |
| `bank_adjustment_reversals` | (company_id, adjustment_id) | reversal_entry_id、fingerprint；一项调整最多冲销一次 |
| `bank_statement_events` | (company_id, statement_id, seq) | kind ∈ voided / completed / reopened；completed 存 b_end_minor、t_out_minor、t_ahead_minor（CHECK 绝对值 ≤ MAX）；reopened 存 reason |

全部表 UPDATE / DELETE 由触发器拒绝。索引：`bank_statements(company_id, bank_account_id, start_date)`；`bank_matches(company_id, journal_entry_id, journal_line_no)`；`bank_matches(company_id, statement_id, line_no)`。

迁移测试 `packages/infra/test/bank-statement-migration.test.ts`，五项同 036：(a) 注入失败时整体回滚；(b) 036 及之前数据不变；(c) CHECK 与唯一约束；(d) 不可变触发器；(e) 有效性与重配（`fg26-verify.py` 在 SQLite 上执行同一视图与两个触发器，并配合应用层金额检查断言总账净额）：同行或同凭证行的第二个有效匹配被拒；普通匹配取消后可重配，调整 / 更正匹配取消被拒 `reverse_required`；原凭证被冲销后同一行可重配替代凭证（L1 → B1b，净额 12,000.00）；调整冲销后再调整（L6，净额 −35.00）；更正凭证被冲销后人工配非等额原凭证返回 `amount_mismatch`，再做一分更正成功（L8，净额 1,000.00）；更正的原凭证被冲销后，未冲销遗留更正分录时再调整或重配都被拒 `reverse_required`，冲销后重配成功（L9，净额 500.00）。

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
| B | `POST /bank-matches`、`POST /bank-matches/:id/unmatch` | 人工匹配（可带 `confirmCrossPeriod`）/ 取消 |
| B | `GET /bank-statements/:id/reconciliation` | `B_end`、`T_out`、`T_ahead`、差额、未达账项列表（每页 100） |
| C | `POST /bank-adjustments/preview`、`POST /bank-adjustments` | §6 |
| C | `POST /bank-adjustments/:id/reverse` | §6 冲销（预览与确认同一路径，按 `approve` 区分） |
| C | `POST /bank-statements/:id/complete`、`POST /bank-statements/:id/reopen` | §7 |

### §10 ✦ `bankStatement`（FG26-C）

- 新范围 `bankStatement`（不用 `bankReconciliation`，现状 10）。非计算范围：上下文来自账簿记录。
- 请求 `{ kind: "bankStatement", statementId }`，严格 schema；服务端读库构造上下文。
- 上下文白名单：状态（open / completed / voided）、是否有失效匹配、行数、按规则的匹配数、未匹配数、有歧义数、争用数、失效数、期初、期末、存入合计、支出合计、`B_end`、`T_out`、`T_ahead`、差额。汇总返回 `amount_range` 时不构造上下文、不调用模型，页面显示该错误。**不发送**：银行账户名、科目代码与名称、对账单号、行的 reference / description / bank_ref、凭证 id、往来单位。
- 演示回答三态（已平 / 有未匹配 / 有差额）× 中英 × 教学开关。D990 守护按规则 33 非计算范围：每类最宽上下文 + ≥ 500 个种子随机记录 + 结构上界，四种组合都 ≤ 1200 字符。**按槽的结构上界**（规则 35，按渲染器实际引用的原文宽度与引用次数计）：由于 `amount_total` 与 `amount_range`，每个合法金额槽绝对值 ≤ MAX；上下文金额由 `minorText` 格式化、无千分位，最宽 `-90071992547409.91`（18 字符）；计数槽 ≤ 2,000，最宽 `2000`（4 字符）。白名单有 8 个金额槽（期初、期末、存入合计、支出合计、`B_end`、`T_out`、`T_ahead`、差额）与 10 个计数槽，但演示回答实际引用 9 处金额（8 个金额槽，差额在恒等式句与结论句各一次）与 6 处计数（行数、未匹配、多个候选、争用、失效，以及结论句里的未匹配；按规则的匹配数不引用）；状态与“是否有失效”是枚举，计入固定文字。满槽为 18 × 9 + 4 × 6 = 186 字符，所以每种组合的固定文字须 ≤ 1,014 字符。（原稿按 22 / 5 字符、含千分位 × 8 / 10 槽估 226 字符、固定文字 ≤ 974，比实际渲染宽，结论不变；#973 实现后按规则 18 更正。）最大上下文取合法极值：2,000 行全部未匹配、存入 = 支出 = MAX、期初 = 期末 = −MAX、差额 −MAX（负值槽为 18 字符，正的存入 / 支出 MAX 为 17 字符；上界 186 按每槽 18 字符保守计，合法实测见实现 PR）；“期初 = 期末 = 0”也合法但较窄；超出 MAX 的上下文（如 `B_end` = MAX + 1）不会到达演示回答，另有一条测试断言返回 `amount_range` 且不调用模型。PR 正文贴最大长度与按槽计算。
- `journalEntry` ✦ 对 BANK 凭证沿用，不加字段。

### §11 页面

- `/bank-statements`，导航“总账与结账”组，放在 `/bank-reconciliation` 之后；标签 `shell.bankStatements`：“银行对账单” / “Bank statements”。FA-6 计算器标签不变。
- 主路径：选银行账户（没有时显示登记表单）→ 对账单列表 → “导入”打开表单（文件或粘贴、六个字段）→ “预览”显示行表与错误 → “确认导入” → 明细。
- 明细：头部（期间、期初、期末、状态）；行表列为 行号、日期、金额、reference、匹配状态（文字 + 图标：已匹配 / 有歧义 / 争用 / 无候选 / 已失效）、操作；每页 100。B 加“自动匹配”按钮、行内“选择凭证”对话（候选表：凭证日期、金额、sourceRef、相差天数；相差 > 3 天时显示“确认跨期”勾选框，未勾选时确认按钮禁用）。C 加“调整”“更正”“冲销调整”“完成对账”“重新打开”与对账汇总（`B_end`、未达账项、`T_ahead`、差额）。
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
- 撤销已作废；重新打开非最近一张已完成的对账单（须从最新一张起逐张打开）。

## 验收标准

| AC | 切片 | 验收 | 证据类型 | 平台 | 来源 |
| --- | --- | --- | --- | --- | --- |
| 1 | A | §3 每个错误码一条负向用例（含 `reference` 控制字符）；2,000 行短文件接受；2,001 行短文件只返回 `line_count`；≤ 2,000 行但 400,001 字节只返回 `too_large`；两者都超时两个都返回；`amount_total`（2,000 行交替 ±MAX）与合法极值（存入 = 支出 = MAX）接受；BOM / CRLF 与无 BOM / LF 的规范文本 SHA-256 相同 | 单元 | Linux CI | 新增 `core/test/bank-statement-csv.test.ts` |
| 2 | A | §4：`balance_mismatch`、`opening_mismatch`（第一张与后续）、`statement_gap`、`statement_overlap`、`duplicate_file`、`duplicate_bank_ref`、`duplicate_number`、`stale`、`command_reused` 各一条；同 `commandKey` 重试返回同一 id（作废后重试仍返回原、已作废的记录）；作废后同一文件用新单号与新 `commandKey` 可重导，用原单号返回 `duplicate_number`；`void_blocked`；已完成对账单作废返回 `statement_completed`；超过 1 MiB 的原始请求返回 413 | HTTP 测试 | Linux CI | 新增 `infra/test/http/bank-statements.test.ts` |
| 3 | A | §2 四个登记错误码与 `currency_scale` | HTTP 测试 | Linux CI | 同上 |
| 4 | A | 迁移 037 五项（§8 a–e）；文件头含回滚说明 | 集成 | Linux CI | 新增 `infra/test/bank-statement-migration.test.ts`；`grep -n "restore" .../037-bank-statements.sql` |
| 5 | B | §7 例题 3 月 L1–L4、L9 的自动结果与规则逐条相等；L5 标有歧义；§5 争用例两行都不自动配、都标争用，人工配一行后另一行为无候选；被冲销的原凭证、冲销行与 BANK 凭证不出现在候选中；打乱行序结果相同 | 单元 | Linux CI | 新增 `core/test/bank-matching.test.ts` |
| 6 | B | 人工匹配：金额不等返回 `amount_mismatch`（L8 1,000.00 对 B9 999.99）；差 3 天不勾选接受；差 4 天不勾选 `cross_period_unconfirmed`；差 4 天勾选接受，记录 `day_gap` 4、`cross_period_confirmed` 1、`actor` LOCAL；4 月 8 天、19 天勾选后接受；第二个有效匹配被拒；普通匹配取消后可重配；调整 / 更正匹配取消返回 `reverse_required`；原凭证被所属模块冲销后同一行可重配、被冲销凭证不能再配；完成后取消返回 `statement_completed`；匹配前后总账凭证数不变 | HTTP 测试 | Linux CI | 新增 `infra/test/http/bank-matching.test.ts` |
| 7 | C | §6：方向、对方科目五个错误码、`period_closed`、`approval_required`、`correction_amount`；更正 +1 与 −1 分两个方向，以及原凭证在结束日之后（进 `T_ahead`）各一条，差额为 0；冲销调整的两个状态都要断言：只冲销时差额 −35.00 且 `unmatched_lines` [6]（例 1：`B_end` 57,812.34；例 2：`B_end` 57,777.34、`T_out` 315.00），再调整后差额 0；更正凭证被冲销后须再更正（L8）；更正的原凭证被冲销后，遗留更正分录未冲销时再调整或重配返回 `reverse_required`，冲销后可重配，且该行总账净额等于行金额（L9 500.00）；完成后冲销返回 `statement_completed`；跨截止日冲销（§6 例 2）：期间已关闭时冲销与再调整默认日期为 04-01，3 月为 57,777.34 / 315.00 / 565.00、4 月为 58,377.34 / 0.00 / 0.00，差额都为 0；冲销日期早于更正链最新日期返回既有更正日期错误（字段 `date`），无开放期间返回 `period_closed`；凭证 `module = "BANK"`、`sourceRef` 形式；重试幂等 | 核心单测与 HTTP | Linux CI | 新增 `core/test/bank-adjustment.test.ts`、`infra/test/http/bank-adjustments.test.ts` |
| 8 | C | §7 例题：3 月 `B_end` 57,777.34、`T_out` 350.00、`T_ahead` 600.00 可完成；三个反例错误码与差额 200.00；4 月三项为 58,377.34 / 0.00 / 0.00；先完成 4 月返回 `previous_open`；§7 完成后失效例：L1 标已失效，实时差额 12,000.00，4 月完成返回 `previous_invalid`，重新打开非最近一张返回 `reopen_not_latest`，重新打开 3 月并重配后三项为 57,777.34 / 12,350.00 / 12,600.00 可再次完成；`amount_range` 两例 | 场景测试 | Linux CI | 新增 `infra/test/scenarios/fg26-bank-reconciliation.test.ts` |
| 9 | C | 恒等式性质：≥ 500 个种子随机账本，全部行匹配时差额恒为 0 | 单元 | Linux CI | `core/test/bank-matching.test.ts` |
| 10 | C | ✦ `bankStatement`：上下文键集与 §10 白名单 `toEqual` 全等；不发送清单逐项断言不出现；D990 四组合 ≤ 1200（含合法极值上下文），PR 贴最大长度与按槽上界；`amount_range` 时不调用模型 | 单元 | Linux CI | 新增 `core/test/ai-interpret-bank-statement.test.ts`；演示回答测试 |
| 11 | A–C | GUI 慢测：全键盘完成登记 → 导入（预览错误一次再改正）→ 自动匹配 → 人工选择 → 调整 → 更正 → 完成；中英、红绿主题；1440 与 390 px；≤ 60 s | 真实 Chrome | Linux CI | A 新增 `infra/test/http/bank-statements-gui.slow.test.ts`，B、C 逐片追加步骤 |
| 12 | C | 教学模式开显示恒等式说明，关不显示 | 组件测试 | Linux CI | 新增 |
| 13 | 全部 | `/bank-reconciliation` 与 FA-6 走查不变 | `git diff` + 慢测 | Linux CI | `git diff --stat origin/main -- packages/web/src/BankReconciliation* packages/core/src/application/bank-reconciliation.ts` 为空 |
| 14 | 全部 | 新测试文件都有分片权重 | 命令 | 本机 + CI | `node scripts/ci.ts weights-check` |
| 15 | 全部 | bundle 按[预期 bundle 增长](#预期-bundle-增长)；超出停下报 TL | bundle-measure | Linux CI（`Bundle measure` 工作流） | PR 正文 |

改变控件可用状态的操作（规则 29）：选账户、预览成功 / 失败、确认导入、自动匹配、选择凭证、勾选确认跨期、取消匹配、调整、冲销调整、完成、重新打开；PR 正文按“操作 → 测试 `path:line`”逐项对应。

页面中有成立条件的句子（规则 30）：“可以完成对账”“差额 X”“完成后总账已变动”“相差 N 天（超过 3 天）”“完成后有 N 行匹配已失效”各从 `reconcileStatus`、`dateGap` 两个判定函数取结果，各有一条反例断言不显示。规则 33：两个判定函数在 `packages/web/src/` 中的调用点 PR 正文附 `git grep -n` 输出，每次渲染只算一次。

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
| B | ±0，按 [D1193](#决定) 至多 +4 B（若 B 先于 FG27-A 合并、带入 D1186 的 422 码与标签，按 [D1188](FG27-cash-forecast.md#决定) 至多 +64 B） | +12,288 B | 不适用 | 同上 | 无 |
| C | ±0，按 [D1196](#决定) 至多 +3 B | +12,288 B | 首次静态引入 `InterpretButton`，共用 `_interpret-button.js` 整块计入（D864 ⑬）；面板 ≤ +450 B | 同上 | 无 |

B 的其余未改动路由与 chunk 原按 ±0；若仅因首屏 index chunk 的 zod 导出由 61 增至 63、压缩导出别名重排而变化，按 [D1191](#决定) 各自至多 ±30 B gzip，PR 正文须附导出数、一例别名 diff 和最终 head 的最大/最小增量。首屏按 [D1193](#决定) 至多 +4 B gzip（FG27-A 已先合并带入 D1186，D1188 的 +64 B 不再适用；原因同上导出增加，另加 BankStatements 懒加载路由的一个预加载索引，B 代码不进入 index chunk）；`src/BankStatements.tsx` 的预算不变。

C 的首屏按 [D1196](#决定) 至多 +3 B gzip（实测 +2 B：152,650 → 152,652，Bundle 49081305954）：唯一原因是 BankStatements 懒加载路由的 `__vite__mapDeps` 增加一个指向 `interpret-button-*.js` 的预加载索引，使该页出现 ✦；C 代码与样式不进入 index chunk。PR 正文须附最终 head 的首屏增量，并说明增量原因仍只有这一个索引；原因不同或超过 +3 B 仍算超预算。

参数示例（C）：`--first-screen <base 实测 + 3> --route src/BankStatements.tsx=+12288 --chunk src/BankStatements.tsx=+12288 --chunk _interpret-panel.js=+450`；具体键名以 base manifest 为准，PR 正文附完整输出。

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
| D1177 | FG-26 设计：<br>① 分 FG26-A（银行账户 + 规范 CSV v1 导入，迁移 037 一次建全部表）、B（匹配）、C（调整 / 更正 / 完成 / ✦ / GUI）三片串行；ISO 20022、BAI2、MT940 留给 FG26-D；<br>② 银行账户 = 一个 ASSET / cash / general / 启用的总账科目，币种为本位币、小数位 2；第一张对账单期初须等于总账余额，不支持开始时已有的未达账项；<br>③ CSV 表头 `date,amount,reference,description,bank_ref`，带符号金额，1–2,000 行、≤ 400,000 字节，JSON 文本提交，不改 `bodyLimit`；整份校验，出错不部分导入；判重按规范文本 SHA-256、`bank_ref`、对账单号；连续性要求首尾相接、期初接上期末；期初、期末、存入合计、支出合计及对账汇总各项绝对值 ≤ 2^53 − 1 分，否则 `amount_total` / `amount_range`；只能作废最近一张未完成且无有效匹配与调整的对账单；单号永久唯一（含已作废），纠错重导须换单号；<br>④ 自动匹配两轮（参考号、金额日期），两端唯一才成立，日期差 ≤ 3 天（OQ-07）；未配行分有歧义、争用、无候选；人工匹配与更正金额须完全相等（更正为 ±1 分），日期差 > 3 天须勾选“确认跨期”，记录日期差与 actor——OQ-07 的例外，TL 批准；一对一；“有效匹配”只定义一次（037 视图 `bank_valid_matches`），触发器与读模型共用；所引用凭证被冲销、替换或重分类后匹配失效，可重配；但同行仍有未冲销的 BANK 分录时拒绝重配（`reverse_required`），调整 / 更正匹配不能取消、只能冲销；匹配不记账；<br>⑤ 银行发起项与 1 分更正经预览 + 指纹 + 显式批准，由新 adapter `BANK: []` 记账，`sourceRef` 为 `BANK:<statementId>:<lineNo>:adj` / `:corr` / `:rev`；更正 = 行金额 − 原凭证行金额，两行各按日期计入；调整与更正只在未完成时经本模块冲销；行日期或原调整所在期间未开放时，调整、更正与冲销都记在之后最早开放期间的第一天，也可由用户指定开放日期，不重新打开已关闭期间（TL 建议）；冲销经 `bank_adjustment_reversals` 连到原对账行；原调整与冲销各按日期进入 `B_end` / `T_out`；<br>⑥ 完成须更早对账单已完成且无失效匹配、每行有有效匹配、且 期末 = `B_end` − `T_out` + `T_ahead`，否则 `reconcile_difference`；完成保存快照，之后总账变动只提示，出现失效匹配则阻断后续完成；只可重新打开最近一张已完成的；<br>⑦ 新页面 `/bank-statements`（“银行对账单”），FA-6 `/bank-reconciliation` 不变；新 ✦ 非计算范围 `bankStatement`，只发计数与金额 | 设计（PO 提议；④ 跨期例外与 ⑤ 关闭期间冲销由 TL 批准） | 本文；OQ-07；D-BANK；GL-COST-01（D1049） |
| D1178 | S65 迁移线范围：FG26-A → B → C 串行占一条开发线，迁移 037 只在 A；S65 其他项不得新增迁移，非迁移项可按共享文件规则并行；放宽 S64 D1171 ③ 中“不与计算器线并行”。排期经 TL 批准（常规产品决定），不再等用户确认 | 范围（TL 批准，PO 记录） | TL 消息；D1171 ③；D480 |
| D1184 | FG26-A bundle 豁免：Rollup 导入重排造成的 ±1 B 噪声（原始字节不变、gzip +1 B），覆盖 `_job-costing.js` 与 CostingPostings、JobCosting 两条路由；**只适用于 FG26-A PR**，其他 PR 仍按 ±0 | 豁免（TL 决定） | [Actions run 49053277520](https://github.com/lingshf/ai-native-erp/actions/runs/49053277520)；规则 8；规则 17（开发 PR 不改决定表，故记在本文） |
| D1191 | FG26-B bundle 别名噪声：B 新增 zod 导出使首屏 index chunk 的导出由 61 增至 63，压缩后的导出别名重排（同 [D782](S36.md) 形态）；不含 B 代码与样式的其他已有路由/chunk 允许各自 ±30 B gzip 的别名噪声，超过 30 B 或 B 代码、样式进入这些 chunk 仍算超预算；PR 正文须附导出数、一例别名 diff 与最终 head 的最大/最小增量；首屏（[D1188](FG27-cash-forecast.md#决定)）与 BankStatements 路由预算不变；**只适用于 FG26-B PR** | 豁免（TL 决定） | B 切片 bundle 预算（见上文预算表后说明）；[D782](S36.md) |
| D1193 | FG26-B 首屏 +4 B：FG27-A 先合并并带入 D1186 的 422 码与标签，B 的首屏预算按 [D1188](FG27-cash-forecast.md#决定) 为 ±0；B 使首屏 index chunk 的导出由 61 增至 63（契约的 zod 构造函数），并为 BankStatements 懒加载路由增加一个预加载索引，首屏因此允许至多 +4 B gzip，条件同 D1191：B 代码与样式不得进入 index chunk，PR 正文须附导出数、一例别名 diff 与最终 head 的首屏增量；超过 +4 B 仍算超预算；BankStatements 路由预算不变；**只适用于 #964（FG26-B）** | 豁免（TL 决定） | B 切片 bundle 预算（见上文预算表后说明）；D1191；D1188 |
| D1194 | FG26-C 任务书修正（§6 BANK 凭证 `sourceRef`）：`receipts_source` 为 UNIQUE(company_id, source_ref)，同一行第二笔 BANK 分录（A6 → A6c、K8 → K8b）沿用原 ref 会冲突。一行的第 1 笔调整或更正保留 `BANK:<statementId>:<lineNo>:adj` / `:corr`；后续各笔为 `:adj:N` / `:corr:N`，N = 该行调整笔数 + 1（调整与更正共用计数，含已冲销的）；冲销沿用被冲销调整的序号：`:rev` / `:rev:N`；ref ≤ 100 字符；不加迁移，不改接口 | 修正（TL 决定） | 上文“冲销调整或更正”与 BANK 凭证说明；`packages/infra/migrations/sqlite/004-journals.sql:7` |
| D1196 | FG26-C 首屏 +3 B：C 的首屏预算为 ±0；BankStatements 懒加载路由的 `__vite__mapDeps` 增加一个指向 `interpret-button-*.js` 的预加载索引（使该页出现 ✦），首屏因此允许至多 +3 B gzip（实测 +2 B：152,650 → 152,652，Bundle 49081305954）。形态同 D1193：C 代码与样式不得进入 index chunk；最终 head 的 bundle 测量须显示增量且原因相同；原因不同或超过 +3 B 仍算超预算；其他预算不变；**只适用于 FG26-C 的 PR** | 豁免（TL 决定） | C 切片 bundle 预算（见上文预算表后说明）；D1193 |
