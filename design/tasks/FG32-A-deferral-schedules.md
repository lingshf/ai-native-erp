# FG32-A 预付费用与递延收益摊销计划

- S66 候选（TL 派发到空闲开发位），设计决定 D1197（PO 提议，TL 授权决定号）。
- 派发条件：FG26-C（#973）或 FAMA-56（#974）合并、空出开发位之后。**含迁移 038**：开工时 main 上不得有其他在途迁移；若届时已有别的任务占用 038，停下报 TL 改号，不并行抢号（D480、D1041）。
- 基线：main `9ae3f26`。凡描述现有代码的句子都附基线上核对过的 `path:line`（规则 18）；开工与 rebase 时都重核，不符时停下报 PO。
- 需求来源：FG-32 / FR-132 / TC-132（[requirements.md:113](../requirements.md)、[test-cases.md:128](../test-cases.md)）；方法口径按 OQ-08 中“四类调整有来源/执行/冲回，月均摊与日摊可选”（[requirements.md:140](../requirements.md)）；期间规则按 OQ-03（[requirements.md:135](../requirements.md)）。
- 类型：业务功能（新增迁移、过账通道 adapter、新页面、新 ✦ 范围）。独立 QA：**需要**。R3：**必需**（新增迁移、adapter、不可变表）。
- 规则 1–37 适用（规则 35–37 自 S65 起，D1180）；DoD 沿用 [S65](S65.md) 的“DoD”节，S66 计划另有更新时以 S66 为准。
- 开工前 PR 正文第一行写“任务书：`design/tasks/FG32-A-deferral-schedules.md` @ `<main 上的提交>`”（规则 22）。

## 来由

期末调整是会计循环里学员最常出错的一步：预付的保险、租金要按受益期间逐月转入费用；预收的年费要按服务期间逐月确认收入。教材把它列为四类调整（预付费用、递延收益、应计费用、应计收入）。现在系统只能靠 TASK01 / TASK03 的手工凭证演示（[project.md:162](../project.md) “部分：TASK01/03手工预付/应计及调整”），没有计划、没有逐期执行记录，也不能防止重复摊销或漏摊。FR-132 要求“正常总额守恒、跨期可追；重复运行、关闭期、冲回无来源拒绝”，并明确“原手工示例不等同计划模块”。

**为什么选 FG-32 而不是 FG27-B**：FG27-B 只把现金预测页的假设存下来，教学增量小；FG-32 补的是会计循环本身缺的一环，且能复用 GL-COST-01 / FG26 已经验证过的“预览 + 指纹 + 显式确认 + 专用 adapter + 不可变表”整套做法。

**与 OQ-08 的关系**：OQ-08 中仍等用户的是固定资产卡片、折旧与租赁过账的默认口径（[S65.md:20](S65.md) “阻塞、不可排”所指，[FAMA-teaching-scenarios.md:81](FAMA-teaching-scenarios.md)）。本项只用 OQ-08 中关于四类调整的一句，而那一句本身不定默认值：“月均摊与日摊可选”。本项要求用户每次显式选择方法、**不设默认**，不碰固定资产、折旧、租赁与资本化（先例：FAMA-32 只做不依赖 OQ-08 的部分，D1047）。若 TL 认为仍须用户确认，本项改为阻塞，不影响其他候选。

## 现状（main `9ae3f26`）

| # | 事实 | 来源 |
| --- | --- | --- |
| 1 | 期间按公历月，`periods(company_id, month)`，状态 open / frozen / closed | `packages/infra/migrations/sqlite/002-master-data.sql:39–45` |
| 2 | 过账要求凭证日期所在月的期间为 `open`，否则 `journalError("date","period")` | `packages/core/src/domain/journals.ts:228–229` |
| 3 | `sourceRef` 为 0–100 个可打印 ASCII；回执表 `(company_id, source_ref)` 唯一 | `journals.ts:173`；`004-journals.sql:3–7` |
| 4 | 凭证头、凭证行与更正链表 | `004-journals.sql:23,43,68` |
| 5 | 过账 adapter 表：TRADE、LEGACY、TAX、FX、JOBCOST、PROCCOST、ABCCOST；成本类为 `[]`（不许出现控制科目）；新模块须登记一行 | `packages/core/src/application/posting-adapters.ts:9–16` |
| 6 | 最新迁移为 037，清单末项与版本导出 | `packages/infra/src/storage/migrations.ts:126,179` |
| 7 | 036 的回滚说明写法（只能前进，用上一版快照 `restore`） | `036-costing-postings.sql:3–4` |
| 8 | 科目元数据：`category`、`reportGroup`（含 `prepayments`、`otherLiabilities`、`sales`、`otherRevenue`、`costOfSales`、`operatingExpense`、`otherExpense`）、`purpose`、`controlModule`、`contraOf`、`manualAllowed` | `packages/core/src/contracts/master-data.ts:35–63` |
| 9 | “总账与结账”导航组；`/costing-postings` 为同类业务页先例，在组末 | `packages/web/src/app/navigation.ts:57,86`；`routes.ts:76`；`lazy-pages.ts:152` |
| 10 | ✦ 范围在请求联合中登记；`journalEntry`、`costingPosting` 为账簿类先例 | `packages/core/src/contracts/ai-interpret.ts:85,144` |
| 11 | 检索 `deferral-schedule` / `deferralSchedule` / `deferral_schedule` 在 `packages scripts` 内 0 行；`/deferred-tax`（✦ `deferredTax`）是所得税计算器，与本项无关、不复用其名字 | `git grep -n -i -e deferral-schedule -e deferralSchedule -e deferral_schedule -- packages scripts` 退出码 1；`navigation.ts:68` |

## 设计（产品负责人，D1197）

数字均由 [`fg32a-verify.py`](#证据要求) 用精确分数重放（规则 34）。

### §1 切片

| 切片 | 内容 | 迁移 |
| --- | --- | --- |
| **FG32-A（本项）** | 预付费用摊销与递延收益确认：建计划（带来源凭证）→ 逐期预览 + 确认过账 → 冲销最近一期后可重过；新页面 `/deferral-schedules`；✦ `deferralSchedule` | **038** |
| FG32-B（以后，仅提纲） | 应计费用与应计收入：本期计提、下期第一天自动冲回，冲回必须有来源（FR-132“冲回无来源拒绝”）；沿用 038 的思路另加表或另开迁移，届时定 | 届时定 |

### §2 计划

| 字段 | 规则 | 错误码 |
| --- | --- | --- |
| `kind` | `prepaid`（预付费用：借费用、贷预付）或 `deferred`（递延收益：借递延收益、贷收入），必填 | `kind` |
| `method` | `monthly`（按月均摊）或 `daily`（按日摊，ACT 实际天数），**必填、无默认值** | `method` |
| `name` | 1–80 字，去首尾空格后非空 | `name` |
| `totalMinor` | 整数分，1 … 9,007,199,254,740,991；公司币种小数位 ≠ 2 返回 `currency_scale`（同 D1049 ②） | `total`、`currency_scale` |
| `startDate`、`endDate` | `YYYY-MM-DD`，`startDate ≤ endDate`；覆盖的自然月数 1–120 | `start_date`、`end_date`、`date_order`、`too_many_periods` |
| `balanceAccount` | prepaid：`category = ASSET` 且 `reportGroup = prepayments`；deferred：`category = LIABILITY` 且 `reportGroup = otherLiabilities` | 见 §3 |
| `plAccount` | prepaid：`category = EXPENSE`（`costOfSales` / `operatingExpense` / `otherExpense`）；deferred：`category = REVENUE`（`sales` / `otherRevenue`） | 见 §3 |
| `sourceJournalId` | 来源凭证，见 §4，必填 | 见 §4 |

计划一经保存不可改、不可删（同 FG26 银行账户）；建错了另建一张新计划，旧计划不过账即可。“计划变更追加版本”（OQ-08）留到以后。

### §3 科目校验

两个科目都须：存在（`account_missing`）、启用（`account_inactive`）、`manualAllowed = true`（`account_manual`）、`purpose = general` 且 `controlModule = null`（`account_control`）、`contraOf = null` 且类别与报表组符合 §2（`account_kind`）、两者不同（`account_duplicate`）。错误码与 GL-COST-01 相同，字段分别落在 `balanceAccount` / `plAccount`。

### §4 来源（FR-132“有来源”）

- 来源凭证须是同公司已过账凭证（`source_missing`），且没有被冲销或更正（其 id 不在 `journal_corrections.original_id`，`source_reversed`）。
- **净增额**：来源凭证在 `balanceAccount` 上、行角色不是 `historical` 的全部行，按“增加方向”求净额。prepaid 为借方合计 − 贷方合计，deferred 为贷方合计 − 借方合计。只算增加方向的行会把额度算大，所以一律用净额。净增额 ≤ 0（含该科目无行）返回 `source_account`。
  - 排除 `historical` 行（镜像行 `role: "historical"`，[journal-plan-corrections.ts:74](../../packages/core/src/domain/journal-plan-corrections.ts)）：冲销凭证全是镜像行，净增额为 0，不能当来源；重分类凭证只计新分配行，被它冲回的原行不重复计入。
- **同源更正树**：沿 `journal_corrections` 从来源凭证向上找到根（不再是任何 `output_id` 的凭证），再从根向下取全部 `output_id`，得到根的整棵更正树（含祖先、兄弟分支与它们的后代）。来源凭证没有任何更正边时，树只有它自己。
- **继承扣减**：树内来源**不是本凭证**、`balanceAccount` 相同的全部计划：来源仍有效的计其 `totalMinor`，来源已失效（§4a）的计其**已过账未冲销**金额；两者之和为继承扣减。只看祖先会漏掉已被冲销的重分类兄弟分支（用例 10d）。
- **来源额度** = 净增额 − 继承扣减。同一 (来源凭证, `balanceAccount`) 上全部计划的 `totalMinor` 之和不得超过来源额度，否则 `source_exceeded`。额度在确认时于插入的同一写事务内重算；预览后额度变化同样返回 `source_exceeded`。
- 来源错误码只有四个：`source_missing`、`source_reversed`、`source_account`、`source_exceeded`。

**来源用例**（`fg32a-verify.py` 重放）：

| 用例 | 来源凭证（`balanceAccount` 上的行） | 结果 |
| --- | --- | --- |
| 9 | 借预付 1,500.00 / 贷现金 1,500.00 | 额度 1,500.00：计划 A 1,000.00 通过；B 500.00 通过（可用 500.00）；C 0.01 → `source_exceeded`（可用 0.00） |
| 9b | prepaid：借预付 1,000.00、贷预付 900.00、贷现金 100.00 | 净增额 100.00：1,000.00 → `source_exceeded`；100.00 通过；再建 0.01 → `source_exceeded` |
| 9c | deferred：贷递延收益 1,000.00、借递延收益 900.00、借现金 100.00 | 与 9b 对称，净增额 100.00，结果相同 |
| 9d | prepaid：借预付 500.00、贷预付 500.00 | 净增额 0 → `source_account` |
| 9e | prepaid：凭证只借递延收益 500.00 / 贷现金 500.00，预付科目上无行 | 净增额 0 → `source_account` |
| 9f | prepaid：用例 9 来源凭证的冲销凭证（贷预付 1,500.00，全部 `historical` 行） | 净增额 0 → `source_account` |

### §4a 来源在建计划后失效

来源凭证仍可经原通道冲销或更正。本任务**不改**原通道，也不在那里拦截（“不碰更正链”的边界不变）。失效的处理全部放在 DEFER 一侧：

- **判定**：来源 id 出现在 `journal_corrections.original_id` 时，该计划为“来源已失效”。明细与列表读取时判定，不写库、不加列。判定是永久的：重分类凭证之后再被冲销、原凭证重新可更正（[journal-plan-corrections.ts:47–55](../../packages/core/src/domain/journal-plan-corrections.ts)），计划仍为失效，按下文“恢复”另建。
- **过账前重查**：§6 的预览与确认都重查来源。确认时的重查与插入在同一写事务内。来源已失效返回 409 `source_reversed`，不写任何行。确认的检查次序见 §6：已提交同键的只读回执重放在来源重查之前（响应丢失后来源被撤销，同键重试仍返回原结果 200）；来源重查在指纹比对与其他新写入检查之前，所以预览之后、确认之前来源被撤销，返回 `source_reversed`，不返回 `stale`。
- **跨通道次序**：SQLite 写事务串行，以先提交者为准。原通道的冲销 / 更正先提交，之后的过账返回 `source_reversed`。过账先提交，该期过账保留，计划随后变为“来源已失效”。不存在“无来源金额转入损益”的窗口：每次转入都在来源有效的事务里发生。
- **部分摊销后失效**：已过账期间保留，不自动冲回（同 OQ-03 不替用户改账）。明细显示“来源已失效”、已过账合计与剩余；“过账”禁用，“冲销”仍按 §7 可用（最近一期优先、原期间须开放），用户可逐期冲回。
- **恢复**：失效计划不能再过账。若更正产生了新凭证，用户以新凭证为来源另建计划；按 §4 继承扣减，旧计划已过账未冲销的金额不能再摊一次。旧期间已关账、无法冲回时，同样由扣减兜住。
- 用例 10（prepaid，monthly）：
  1. 凭证 O 借预付 1,200.00 / 贷现金 1,200.00。计划 A 以 O 为来源，1,200.00，2026-01 … 2026-03，每期 400.00；过账 1 月。
  2. 经原通道以 `replace` 把 O 更正为 C（借预付 1,500.00 / 贷现金 1,500.00）。
  3. 对 A 的 2 月过账，预览与确认都返回 `source_reversed`，不新增凭证。
  4. 以 C 为来源：额度 1,500.00 − 400.00 = 1,100.00。新建 1,100.01 → `source_exceeded`；1,100.00 通过。
  5. 若先冲回 A 的 1 月，再以 C 为来源，额度为 1,500.00。
- 用例 10b：A 的 2 月已预览，此时 O 被冲销（`reverse`），再确认返回 `source_reversed`，凭证数不变。
- 用例 10c：接用例 10 第 1 步，改为把 O 重分类为 R（原行镜像为 `historical`，新分配行借预付 1,200.00 / 贷现金 1,200.00）。A 失效；以 R 为来源，净增额 1,200.00，额度 1,200.00 − 400.00 = 800.00。
- 用例 10d（兄弟分支）：O 借预付 1,200.00 → 重分类为 R → 以 R 为来源的计划 B（1,200.00，每期 400.00）过账 1 月 → 经原通道冲销 R（不冲回 DEFER，B 失效）→ O 重新可更正，以 `replace` 更正为 C（借预付 1,200.00）。树 = {O, R, R 的冲销, O 的冲销, C}；以 C 为来源：额度 1,200.00 − 400.00 = 800.00，800.01 → `source_exceeded`。累计可摊 400.00 + 800.00 = 1,200.00，不会到 1,600.00。
- 用例 10e（响应丢失，接用例 10 第 1 步）：A 的 2 月确认已提交但响应丢失 → 经原通道冲销 O → 同 `commandKey` 同请求重试返回原过账结果（200），凭证数不变；换新 `commandKey` 过账 3 月返回 `source_reversed`。

### §5 分摊算法（唯一规则）

1. 期间 = 从 `startDate` 所在月到 `endDate` 所在月的每个自然月，按时间顺序编号 1…n。
2. 权重：`monthly` 每期为 1；`daily` 为该月内落在 `[startDate, endDate]` 的实际天数（ACT，含首尾两天，闰年 2 月 29 天）。
3. 配额 qᵢ = T × wᵢ / Σw，精确有理数；先取 ⌊qᵢ⌋，余下 T − Σ⌊qᵢ⌋ 分按**最大余数**逐分补给小数部分最大的期间，小数部分相同的补给**较早**的期间。所以各期金额之和恒等于 T，且每期金额与配额之差 < 1 分。
4. T × wᵢ 可能超过 2^53（用例 6：MAX × 31），实现须用 `BigInt` 或等价的精确整数运算，不得用浮点。
5. 金额为 0 的期间（用例 4）标为“无需过账”，不生成凭证，顺序检查时视为已完成。
6. 每期的凭证日期为该月最后一天。

**用例**（全部为手算常数，`fg32a-verify.py` 重放）：

| 用例 | 输入 | 各期金额 |
| --- | --- | --- |
| 1 | prepaid 1,000.00，2026-01-01 … 2026-03-31，monthly | 333.34、333.33、333.33（余 1 分给较早的 1 月） |
| 2a | 1,000.00，2026-01-15 … 2026-04-14，monthly | 250.00 × 4 |
| 2b | 同 2a，daily（17 / 28 / 31 / 14 天，Σ 90） | 188.89、311.11、344.44、155.56 |
| 3a | deferred 12,000.00，2026-02-10 … 2027-02-09，monthly（13 期） | 923.08 × 9（2026-02 … 2026-10）、923.07 × 4 |
| 3b | 同 3a，daily（Σ 365；2 月 19 天、次年 2 月 9 天） | 2026-02 624.65；31 天月 1,019.18；30 天月 986.30；2027-02 295.89 |
| 4 | 0.01，2026-01-31 … 2026-02-01，daily | 1 月 0.01、2 月 0.00（余数相同，给较早期；2 月“无需过账”） |
| 5 | 366.00，2028-01-01 … 2028-12-31，daily | 每月等于天数，2028-02 为 29.00 |
| 6 | T = 9,007,199,254,740,991 分，2026-01 … 2035-12（120 期），daily | 合计 = T；首期 = 末期 = 76,457,605,941,120 分 |
| 7 | 2026-01-01 … 2036-01-01（121 个月） | `too_many_periods` |

用例 2a 与 2b 并排是本页的教学重点：同一笔 1,000.00，按月均摊每月 250.00，按日摊 1 月只有 17 天、只摊 188.89。

### §6 逐期过账

- 单位是“一张计划的一期”。预览返回两行凭证与指纹；确认带 `commandKey` 与指纹。凭证：prepaid 借 `plAccount`、贷 `balanceAccount`；deferred 借 `balanceAccount`、贷 `plAccount`；金额为该期金额。
- 新 adapter `DEFER: []`（不许控制科目，不加子账期间模块）。凭证 `module = "DEFER"`。
- `sourceRef`：第一次为 `DEFER:<scheduleId>:<YYYY-MM>:post`，同一期冲销后再过账为 `:post:N`（N = 该期过账次数 + 1）；冲销为 `:rev` / `:rev:N`，沿用所冲过账的序号（同 D1194 形态）。最长 6 + 36 + 1 + 7 + 9 = 59 字符 ≤ 100。
- 拒绝：
  - 确认的检查次序：① 同 `commandKey` 已提交 → 只读重放原回执（200），同键不同请求 → 409 `command_reused`；② 来源已失效 → 409 `source_reversed`（§4a）；③ 指纹与其余检查。①不写库，所以重放不受来源失效影响；②在任何新写入与 `stale` 之前。
  - 该期已有未冲销过账：同 `commandKey` 重试返回原结果（200）；不同 `commandKey` 返回 409 `already_posted`（FR-132“重复运行拒绝”）。
  - 更早的期间有未过账（金额 > 0）的：`out_of_order`，返回最早未过账期间。
  - 该期期间不是 `open`：`period_closed`；不改日期、不顺延（OQ-03“禁止自动改会计日期”），用户须先按既有期间流程重新打开。
  - 期间金额为 0：`nothing_to_post`。
  - 同 `commandKey` 但请求内容不同（另一期间或另一计划）：409 `command_reused`。
  - 指纹不符：409 `stale`；id 冲突：500 `id_collision`。
- 确认顺序、`commandKey` / 指纹分离、v4 形 id 派生、回执键按公司与角色派生，全部照 D1049 ⑥。

### §7 冲销

- 只能冲销该计划**最近一期**未冲销的过账（`reverse_order`），保证已过账期间始终连续。
- 经 DEFER 更正链生成借贷互换的冲销凭证，日期同原凭证；原凭证期间不是 `open` 时返回 `period_closed`（不顺延，理由同 §6）。
- 冲销后该期回到“待过账”，可再次过账（`:post:2`）。同 `commandKey` 重试返回原冲销；不同请求返回 409 `already_reversed`。
- 用例 8（接用例 1）：过账 1 月、2 月 → 冲销 2 月 → 再过账 2 月 → 过账 3 月：共 5 张凭证，费用净额 1,000.00，预付由该计划转出的净额 1,000.00，计划剩余 0.00。冲销 1 月（此时 3 月已过账）返回 `reverse_order`。

### §8 迁移 038

文件 `packages/infra/migrations/sqlite/038-deferral-schedules.sql`，登记在 `migrations.ts` 末尾并导出 `deferralScheduleMigrationVersion`。风格同 036 / 037：公司复合键、文本 id、`*_minor` 整数、CHECK、`WITHOUT ROWID`、`RAISE(ABORT)` 不可变触发器；文件头写回滚说明（只能前进；回滚用 037 快照 `backup` / `restore`）。

| 表 | 主键 | 要点 |
| --- | --- | --- |
| `deferral_schedules` | (company_id, id) | kind ∈ prepaid / deferred；method ∈ monthly / daily；name；total_minor 1…MAX；start_date ≤ end_date；period_count 1–120；balance_account、pl_account 外键到 `accounts`；source_journal_id 外键到 `journal_entries`；command_key 长 64，(company_id, command_key) 唯一；fingerprint；created_at |
| `deferral_schedule_lines` | (company_id, schedule_id, period) | seq 1–120、weight ≥ 1、amount_minor ≥ 0；建计划时一次写入全部期间的快照，之后不重算 |
| `deferral_postings` | (company_id, schedule_id, period, attempt) | attempt ≥ 1；entry_id（外键 `journal_entries`，(company_id, entry_id) 唯一）；accounting_date，CHECK `substr(accounting_date,1,7) = period`；command_key；fingerprint；BEFORE INSERT 触发器：同 (schedule, period) 已有未冲销的过账，或 attempt ≠ 已有次数 + 1 时 ABORT |
| `deferral_reversals` | (company_id, schedule_id, period, attempt) | 外键到 `deferral_postings`；reversal_entry_id（唯一）；command_key；一次过账最多冲销一次 |

全部表 UPDATE / DELETE 由触发器拒绝。索引：`deferral_schedules(company_id, created_at DESC, id DESC)`（列表游标）；`deferral_schedules(company_id, source_journal_id, balance_account)`（§4 额度）。

迁移测试 `packages/infra/test/deferral-schedule-migration.test.ts`，五项同 036：(a) 注入失败时整体回滚、版本停在 037；(b) 037 及之前数据不变；(c) CHECK 与唯一约束（含日期与期间不一致）；(d) 不可变触发器；(e) 过账序号：同期第二次未冲销过账被拒，冲销后 attempt 2 接受，跳号被拒。

### §9 接口

前缀 `/api/v1/companies/:company`，请求 schema 用 `z.strictObject`。

| 方法与路径 | 说明 |
| --- | --- |
| `POST /deferral-schedules/preview`、`POST /deferral-schedules` | 预览返回各期金额、净增额、继承扣减、来源额度与指纹；确认带 `commandKey` 与指纹 |
| `GET /deferral-schedules?cursor=` | 每页 50，`(created_at DESC, id DESC)` 复合游标 |
| `GET /deferral-schedules/:id` | 头、各期（金额、状态、凭证 id）、已过账合计、剩余 |
| `POST /deferral-schedules/:id/periods/:period/post` | §6，`approve` 区分预览与确认 |
| `POST /deferral-schedules/:id/periods/:period/reverse` | §7，同上 |

期间状态：未到期（期间尚未建立）、待过账、已过账、已冲销后待过账、无需过账、期间未开放。计划另带 `sourceStatus`：`valid` / `reversed`（§4a）。预览返回净增额、继承扣减与来源额度三项。

### §10 ✦ `deferralSchedule`

- 非计算范围：请求 `{ kind: "deferralSchedule", scheduleId }`，严格 schema，服务端读库构造上下文。`scheduleId` 不存在返回 `invalid`，不调用模型。
- 上下文顶层键集**精确**为：`scope`、`teaching`、`language`、`schedule`。`schedule` 键集精确为：`kind`、`method`、`startDate`、`endDate`、`periodCount`、`postedCount`、`reversedCount`、`zeroCount`、`nextPeriod`（YYYY-MM 或 null）、`totalMinor`、`postedMinor`、`remainingMinor`、`firstAmountMinor`、`lastAmountMinor`。
- **不发送**：计划名称、科目代码与名称、`reportGroup`、来源凭证 id、计划 id、凭证 id、公司；`sourceStatus` 也不发送（页面显示，演示回答不涉及来源）。
- 演示回答三态（未开始 / 进行中 / 已摊完）× 中英 × 教学开关；教学开时说明所选方法与另一方法的差别（只说定性，不编造另一方法的金额）。
- D990 守护（规则 33、35、36，非计算范围）：每态最宽合法上下文 + ≥ 500 个带 seed 的合法记录（逐条过与保存相同的 §2 校验）+ 结构上界。按槽（规则 35 以渲染器实际引用的原文宽度与引用次数为准；下列按含千分位的较宽写法估上界，实现若无千分位则更窄，PR 按实际渲染宽度与引用次数重算）：5 个金额槽各 ≤ 21 字符（`90,071,992,547,409.91`），4 个计数槽各 ≤ 3 字符，3 个日期 / 期间槽 10 + 10 + 7 字符，满槽 105 + 12 + 27 = 144 字符，故每种组合固定文字 ≤ 1,056 字符；四种组合都 ≤ 1200。PR 分列结构上界与合法实测。
- `journalEntry` ✦ 对 DEFER 凭证沿用，`entry.module = "DEFER"`，不加字段。

### §11 页面

- `/deferral-schedules`，导航“总账与结账”组，放在 `/costing-postings` 之后（组末）；标签 `shell.deferralSchedules`：“摊销计划” / “Deferral schedules”。
- 主路径：列表 →“新建”表单（类型、方法单选且无预选、名称、金额、起止日、两个科目、来源凭证）→“预览”显示逐期表与来源额度 →“确认” → 明细。来源已失效的计划在明细头部显示“来源已失效”（文字 + 图标），“过账”禁用，“冲销”可用（§4a）。
- 明细：头部（类型、方法、总额、已过账、剩余）；逐期表列为 期间、天数（daily）、金额、状态（文字 + 图标）、操作（“过账” / “冲销”）；“过账”打开页面内预览层，显示两行凭证后“确认”。
- 教学模式开：逐期表上方并排显示“按月均摊 / 按日摊”两列金额（只读对照，算法同 §5），表下说明最大余数尾差；关：不显示。
- 跳转全部用路由器 `Link` / `navigate`（D677）。全键盘可用；红绿主题下状态以文字与图标区分。

## 导航与历史

只新增一个路由与列表 → 明细跳转，不加 `popstate` / `hashchange` / `beforeunload` 监听；新建表单未提交时离开不拦截（可接受：输入丢失）。

## R3 对话框

不使用 `alert` / `confirm` / `prompt` / `beforeunload`；预览层是页面内 DOM。取证按 `scripts/r3/dialogs.mjs` 调 `watchDialogs`，每步期待 0 次，收尾 `close()`。

## 夹具时间与 ID

新增种子 `seedDeferralSchedules(db, { today, nextId })`（`packages/infra/test/support/deferral-schedule-seed.ts`）：建 2026-01 … 2026-04 与 2027-01 … 2027-02 期间、四个科目（预付、费用、递延收益、收入）与两张来源凭证；id 由 `nextId` 或命令标识派生，不用 `randomUUID` / `Date.now()`。PR 正文附同参数两次生成的账套哈希。

## 入口参数与异常

| 参数 | 情形 | 表现（文案键） | 恢复路径 |
| --- | --- | --- | --- |
| `:id` | 格式非法 | 400，`deferral.invalidId` | 返回列表 `Link` |
| `:id` | 不存在 | 404，`deferral.notFound` | 返回列表 `Link` |
| `:period` | 不是该计划的期间 | 404，`deferral.periodNotFound` | 返回明细 |
| `cursor` | 非法 | 回到第 1 页 | 自动 |
| — | 其他失败 | `deferral.loadFailed` | “重试”按钮 |

## 不在范围

- FG32-B 应计费用 / 应计收入与下期自动冲回。
- 计划修改、终止、版本；一次运行多张计划的“本期批量过账”。
- 外币、`scale ≠ 2`、维度。
- 固定资产、折旧、租赁、资本化（OQ-08 阻塞部分）；`/deferred-tax`、`/revenue-recognition` 计算器不变。
- 冲销到之后的开放期间（§6、§7 不顺延）。

## 验收标准

| AC | 内容 | 证据 |
| --- | --- | --- |
| AC1 | §5 用例 1–7 的金额全部成立；≥ 500 个带 seed 的随机输入：合计 = T、每期与配额差 < 1 分、余数同值给较早期 | 新增 `core/test/deferral-schedule.test.ts` |
| AC2 | §2 每个错误码、§3 六个科目错误码、§4 四个来源错误码各一条；来源用例 9、9b–9f 全部成立（9b / 9c 证明额度按净额，9f 证明冲销凭证不能当来源） | 核心单测与新增 `infra/test/http/deferral-schedules.test.ts` |
| AC3 | adapter `DEFER: []` 已登记；凭证 `module = "DEFER"`；`sourceRef` 四种形式 | `grep -n "DEFER" core/src/application/posting-adapters.ts`；HTTP 断言 |
| AC4 | 迁移 038 (a)–(e)；文件头含回滚说明 | 新增 `infra/test/deferral-schedule-migration.test.ts`；`grep -n "restore" .../038-deferral-schedules.sql` |
| AC5 | §6：`already_posted`、`out_of_order`、`period_closed`、`nothing_to_post`、`stale`、`command_reused` 各一条；同键重试返回原结果且不新增凭证（含丢响应后期间关闭）；两家公司相同请求不冲突；同日 51 张计划游标翻页不漏不重 | HTTP 测试 |
| AC6 | §7 用例 8：凭证数 5、费用净额 1,000.00、剩余 0.00；`reverse_order`；`already_reversed`；冲销在原凭证期间未开放时 `period_closed` | HTTP 与场景测试 |
| AC7 | 场景测试：每张计划已过账未冲销金额之和 = `plAccount` 上 DEFER 凭证发生额 = `balanceAccount` 上 DEFER 凭证发生额（方向相反） | 新增 `infra/test/scenarios/fg32a-deferral-schedules.test.ts` |
| AC8 | ✦ `deferralSchedule`：两层键集 `toEqual` 全等；不发送清单逐项断言不出现；D990 四组合 ≤ 1200，PR 贴结构上界与合法实测；`invalid` 不调用模型；演示回答三态 × 中英 × 教学开关 | 新增解读范围单测与演示回答测试 |
| AC9 | `journalEntry` ✦ 对 DEFER 凭证 `entry.module = "DEFER"`，上下文键集与 main 相同 | 解读范围单测 |
| AC10 | GUI 慢测：全键盘完成 新建（先故意不选方法看到 `method` 错误）→ 预览 → 确认 → 过账两期 → 冲销最近一期 → 再过账；中英、红绿主题；1440 与 390 px；≤ 60 s | 新增 `infra/test/http/deferral-schedules-gui.slow.test.ts` |
| AC11 | 教学模式开显示月 / 日对照与尾差说明，关不显示 | 组件测试 |
| AC12 | `/costing-postings`、`/deferred-tax` 与既有走查不变 | `git diff --stat origin/main -- packages/web/src/CostingPostings.tsx packages/web/src/DeferredTax*` 为空 |
| AC13 | 新测试文件都有分片权重 | `node scripts/ci.ts weights-check` |
| AC14 | bundle 按下文预算 | `bundle-measure` 完整输出 |
| AC15 | §4a 实账场景：来源经原通道的冲销与更正 HTTP 接口撤销（不直接写表）。用例 10 各步成立：失效后过账的预览与确认都返回 `source_reversed` 且凭证数不变；明细 `sourceStatus = reversed`，已过账 400.00、剩余 800.00；最近一期仍可冲销；以更正凭证为来源时额度 1,100.00，先冲回后为 1,500.00；用例 10c 重分类凭证额度 800.00；用例 10d 兄弟分支被冲销后以 C 为来源额度 800.00、800.01 被拒。用例 10b：预览后来源被冲销，确认返回 `source_reversed` 而非 `stale`。用例 10e：响应丢失后来源被冲销，同键重试 200 且凭证数不变，新键过账返回 `source_reversed`。原通道代码与测试无改动 | 新增 `infra/test/scenarios/fg32a-deferral-source-invalidation.test.ts`；`git diff --stat origin/main` 不含原通道文件 |

规则 29（改变控件可用状态的操作）：选类型、选方法、预览成功 / 失败、确认、过账、冲销；PR 按“操作 → 测试 `path:line`”对应。规则 30（有成立条件的句子）：“已摊完”“下一期 YYYY-MM”“该期间未开放”从 `scheduleStatus` 一个判定函数取结果，各有一条反例；规则 33 调用点 PR 附 `git grep -n`。

## 性能考虑

- 规模：每张计划 ≤ 120 期；预览 O(n)。列表 50 / 页，keyset 走 §8 索引。
- 过账：一个写事务内读该计划各期状态（一次查询）、写凭证与 `deferral_postings` 一行；不扫描既有凭证。§4 额度检查走 (company_id, source_journal_id, balance_account) 索引加来源凭证行的一次聚合。
- 不设新的耗时阈值；既有 Full / Bench 不应退化。新增测试文件按规则 37 设计 ≤ 10 s。

## 预期 bundle 增长

估算按规则 9 分组成；开工前在实际 base（FG26-C / FAMA-56 合并后）上先跑一次 `bundle-measure`，实测超出即停下报 TL。

| 首屏 | 路由 `src/DeferralSchedules.tsx` | 共用面板与 `InterpretButton` | 共享契约块 |
| --- | --- | --- | --- |
| ≤ +130 B（导航一项 + 路由登记 + 懒加载入口 + 标签 ≈ 110 B + 余量 20 B） | 新路由 ≤ 22,528 B（D1198：原估 20,480 B 未计每个页面路由都要付的约 11.9 KB 共享非首屏 chunk） | 面板 ≤ +450 B；`InterpretButton` 共用块按 D864 ⑬ | 新契约只被本路由加载，计入路由 |

其他路由与共享块 ±0。

## 可读性

- 结构：分摊纯函数 `core/src/application/deferral-split.ts`；校验与来源 `deferral-schedule-validate.ts`；过账 / 冲销服务 `deferral-posting.ts`；仓储 `infra/src/storage/deferral-schedules.ts`；HTTP `infra/src/http/deferral-schedules.ts`；页面 `web/src/DeferralSchedules.tsx` + `web/src/deferral/`；演示回答 `infra/src/demo-ai-deferral-schedule.ts`。
- 新文件 ≤ 250 行，函数 ≤ 80 行，嵌套 ≤ 3 层。

## 设计阶段质量项

- **UI**（applicable）：§11；沿用 `/costing-postings` 的预览与确认布局；空 / 加载 / 错误 / 禁用四态；1440 与 390 px；全键盘；中英；红绿主题；教学开关。
- **功能边界**（applicable）：core 纯函数（分摊、状态判定）→ application 服务（仓储、`JournalService`）→ HTTP → 页面。总账只经 DEFER adapter 写入。
- **性能计划**（applicable）：见“性能考虑”。

## 证据要求

- PR 正文：迁移测试、`schema_migrations` 前后最高版本（37 → 38）、037 快照还原演练（临时目录 `backup` / `restore`）、vitest 汇总与各新文件耗时、`bundle-measure` 完整输出、`weights-check` 输出、断言 → `file:line` 表、规则 29 / 30 / 33 对照。
- 用例数字：PR 正文贴 `fg32a-verify.py` 原样输出（脚本附在本任务书 PR 正文）。
- 独立 QA 在合并前于候选 head 上验收：AC4–AC7、AC10、AC15。
- 迁移线不与 Demo 窗口并行（D480）。

## 冲突域

- **迁移**：038 是本项唯一迁移；派发时 main 上不得有其他在途迁移。FG26-C（#973）、FAMA-56（#974）都不加迁移，不冲突。
- **专属文件**：`core/src/contracts/deferral-schedule*.ts`、`core/src/application/deferral-*.ts`；`infra/src/http/deferral-schedules.ts`、`infra/src/storage/deferral-schedules.ts`、`infra/src/demo-ai-deferral-schedule.ts`；038 迁移；`web/src/DeferralSchedules.tsx`、`web/src/deferral/`；上列新测试与 `test/support/deferral-schedule-seed.ts`。
- **共享文件**（只追加；前一项合并后 rebase 并重新 grep）：`posting-adapters.ts`（与 FG26-C 新增的 BANK 行相邻）；`migrations.ts`；`navigation.ts`、`routes.ts`、`lazy-pages.ts`（与 FAMA-56 同改，FAMA-56 在管理会计组，本项在总账组）；`ui/labels.ts`；`contracts/ai-interpret.ts`、`ai-interpret-request.ts`、范围目录（`ai-interpret-scopes/` 的 `index.ts`、`registry.ts`、`contexts.ts`、`request-scope.ts`）与演示回答登记 `demo-ai-interpret.ts`、`demo-answer-cases.ts`；`packages/core/package.json` exports、`package-exports.test.ts`、`scripts/check-boundaries-data.mjs` 的 `applicationContracts`；`scripts/test-shard-weights.json`；`docs/user/ai.md` 范围总数（后合并者改）。
- **不碰**：银行对账域（`bank-*`、037 表、`/bank-statements`、`/bank-reconciliation`）；现金预测（FG27）；既有迁移 001–037；凭证规划器与更正链逻辑（只登记 adapter，需改规划器时停下报 PO 与 TL）；FA / MA 教材目录与走查慢测。

## 决定

| 决定 | 内容 | 类别 | 依据 |
| --- | --- | --- | --- |
| D1197 | FG32-A 设计：<br>① FG-32 先做预付费用与递延收益摊销计划（FG32-A），应计与自动冲回留 FG32-B；选 FG-32 而非 FG27-B；只用 OQ-08 中“月均摊与日摊可选”一句，方法必填、无默认，不碰固定资产 / 折旧 / 租赁；<br>② 计划带来源凭证：须已过账、未被更正；来源额度 = 余额科目在该凭证非 historical 行上按增加方向的净增额 − 同源更正树内其他来源上计划的额度占用（有效来源计总额，失效来源计已过账未冲销额），净增额 ≤ 0 为 `source_account`，同一 (来源, 科目) 上计划总额 ≤ 来源额度（`source_exceeded`）；建计划后来源经原通道撤销时不拦截原通道，过账的预览与确认都在写事务内重查并返回 `source_reversed`（已提交同键回执重放在其前，`stale` 在其后），已过账期保留、可按 §7 冲回；计划不可改不可删；<br>③ 分摊唯一规则：自然月为期，权重为 1（monthly）或 ACT 天数（daily），精确配额取整后最大余数补分、同余数给较早期，合计恒等于总额；须用精确整数运算；0 金额期“无需过账”；凭证日期为月末；最多 120 期；<br>④ 逐期预览 + 指纹 + 确认，新 adapter `DEFER: []`，`sourceRef` 为 `DEFER:<id>:<YYYY-MM>:post` / `:post:N` / `:rev` / `:rev:N`；按顺序过账（`out_of_order`），关闭期间拒绝且不顺延（OQ-03）；只冲销最近一期（`reverse_order`），冲销后可再过账；幂等与 id 派生照 D1049 ⑥；<br>⑤ 迁移 038 新增四张不可变表（计划、逐期快照、过账、冲销），过账序号由触发器把关；本项唯一迁移，派发时不得有其他在途迁移；<br>⑥ 新页面 `/deferral-schedules`（总账与结账组末），教学模式并排显示月 / 日两种方法；新 ✦ 非计算范围 `deferralSchedule`，精确键集与不发送清单见 §10；`journalEntry` 沿用；<br>⑦ 首屏 ≤ +130 B，新路由 ≤ 20,480 B（已由 D1198 替代为 ≤ 22,528 B），面板 ≤ +450 B，其余 ±0 | 设计（PO 提议，TL 授权决定号） | 本文；FR-132；OQ-03；OQ-08；D1049；D1177；D1194 |
| D1198 | FG32-A `DeferralSchedules` 路由预算由 ≤ 20,480 B 上调为 ≤ 22,528 B：原估未计每个页面路由都要付的约 11.9 KB 共享非首屏 chunk；首屏、面板与其他路由预算不变 | 预算（TL 决定，PO 补记） | 本文“预期 bundle 增长”；D1197 |
