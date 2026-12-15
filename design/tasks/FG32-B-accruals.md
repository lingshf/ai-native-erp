# FG32-B 应计费用与应计收入（本期计提、下期自动冲回）

- S66 迁移线（TL 派发到空闲开发位），设计决定 D1208（PO 提议，TL 授权决定号）与 D1209（TL 裁定：待冲回的漏冲控制、开期自动冲回、终态）。
- 派发条件：本任务书合并后即可派发。**含迁移 039**：开工时 main 上不得有其他在途迁移；若届时已有别的任务占用 039，停下报 TL 改号，不并行抢号（D480、D1041）。
- 基线：main `d9c8daa`。凡描述现有代码的句子都附基线上核对过的 `path:line`（规则 18）；开工与 rebase 时都重核，不符时停下报 PO。
- 需求来源：FG-32 / FR-132 / TC-132（[requirements.md:113](../requirements.md)、[test-cases.md:128](../test-cases.md)）；OQ-08 中“四类调整有来源/执行/冲回”（[requirements.md:140](../requirements.md)）；期间规则按 OQ-03“禁止自动改会计日期”（[requirements.md:135](../requirements.md)）。前序：[FG32-A](FG32-A-deferral-schedules.md)（D1197，#984 合并为 `72bfd39`）。
- 类型：业务功能（新增迁移、过账通道 adapter、页内子路由；不新增导航项、不新增 ✦ 范围）。独立 QA：**需要**。R3：**必需**（新增迁移、adapter、不可变表）。
- 规则 1–37 适用；DoD 沿用 [S66](S66.md) 所引的 DoD。
- 开工前 PR 正文第一行写“任务书：`design/tasks/FG32-B-accruals.md` @ `<main 上的提交>`”（规则 22）。

## 来由

FG32-A 补了四类期末调整中的两类（预付费用、递延收益）。剩下两类是应计：本月已发生、发票或收款要到下月才来的费用（水电、利息、工资）和收入（存款利息、已完工未开票的服务）。教材的标准做法是**本期末计提、下期第一天自动冲回**：下月真实发票按全额入账时，冲回凭证把计提额抵掉，下月只剩“实际 − 估计”的差额，不会重复确认。

FR-132 对这一类的要求是“自动冲回”“跨期可追”，以及“重复运行、关闭期、冲回无来源拒绝”。现在系统只能用手工凭证演示（[project.md:162](../project.md)），冲回要学员自己记着做，漏冲或多冲都没有提示。

## 现状（main `d9c8daa`）

| # | 事实 | 来源 |
| --- | --- | --- |
| 1 | 期间按公历月，`periods(company_id, month)`，状态 open / frozen / closed | `packages/infra/migrations/sqlite/002-master-data.sql:39–45` |
| 2 | 过账要求凭证日期所在月的期间存在且为 `open`，否则 `journalError("date","period")` | `packages/core/src/domain/journals.ts:228–229` |
| 3 | 更正链表 `journal_corrections(original_id, output_id, operation ∈ reverse / replace / reclassify)`，`output_id` 唯一 | `packages/infra/migrations/sqlite/004-journals.sql:68–78` |
| 4 | 更正只能经原凭证所属 adapter 发起：`original.module` 须等于本次 adapter 的模块，冲销凭证不能再作为更正对象 | `packages/core/src/domain/journal-plan-corrections.ts:29–38` |
| 5 | 经更正链冲销时，冲销凭证的日期可以与原凭证不同，只要求不早于原凭证及其已有更正的最晚日期：成本过账冲销用请求里的 `accountingDate`；M+1 月 1 日晚于 M 月末，满足该条件 | `packages/core/src/application/costing-posting-plan.ts:69–70`；`costing-posting-reversal.ts:82`；`packages/core/src/domain/journal-plan-corrections.ts:56–60` |
| 6 | adapter 表末项为 FG32-A 的 `DEFER: []` | `packages/core/src/application/posting-adapters.ts:19–20` |
| 7 | 最新迁移为 038，清单末项与版本导出 | `packages/infra/src/storage/migrations.ts:127,205` |
| 8 | 科目元数据：`category`、`reportGroup`（含 `receivables`、`otherAssets`、`payables`、`otherLiabilities`、`sales`、`otherRevenue`、`costOfSales`、`operatingExpense`、`otherExpense`）、`purpose`、`controlModule`、`contraOf`、`manualAllowed` | `packages/core/src/contracts/master-data.ts:36–62` |
| 9 | `/deferral-schedules/*` 是带通配的页面路由，页面内用嵌套 `Routes` 处理子路径；导航项与标签 | `packages/web/src/app/routes.ts:80`；`packages/web/src/DeferralSchedules.tsx:1`；`navigation.ts:53`；`lazy-pages.ts:156`；`ui/labels.ts:86,222` |
| 10 | `journalEntry` ✦ 上下文带 `module` | `packages/core/src/application/ai-interpret-scopes/journal-entry.ts:33,134` |
| 11 | FG32-A 的确认在一个写事务内按“重放 → 来源 → 指纹”次序检查 | `packages/core/src/application/deferral-posting.ts:22` |
| 12 | 名字不冲突：`git grep -n -w -e ACCRUE -e accruals -e accrual_entry_id -- packages scripts` 只有 `demo-ai-interpret.ts:89` 一句英文说明里的 “accruals”，无代码标识符 | 命令输出 |
| 13 | 规划器把公司累计周转（`journal_seals` 末值）加上本次各凭证借方合计，超过 `Number.MAX_SAFE_INTEGER` 即 `journalError("lines","money")`；每张凭证提交时写入新的累计值。冲销 R 的借方合计 = A 的金额，所以一对 A + R 消耗 2 × 金额 | `packages/core/src/domain/journals.ts:236–241`；`packages/infra/src/storage/journal-posting.ts:63–68` |
| 22 | 累计周转只在两处读入：凭证服务把 `repo.journalTurnover` 作为规划器的 `turnover` 输入；期末关闭在生成结账凭证前自行做同一上限检查；仓储实现在 infra 一处 | `packages/core/src/application/journals.ts:217,226`；`packages/core/src/application/period-close.ts:81–84`；`packages/infra/src/storage/journal-posting.ts:5`、`packages/infra/src/storage/journals.ts:62` |
| 23 | 期间维护（`setPeriod`）不能把状态设为 `closed`：服务入口直接 400 `INVALID_INPUT`（自 M0-13 #22 起）；关闭月份只经期末关闭 | `packages/core/src/application/master-data.ts:244` |
| 14 | 更正规划从仓储读取原凭证与已有更正链；规划时原凭证必须已在库中 | `packages/core/src/application/journals.ts:201–204` |
| 15 | 规划器只检查**本张凭证日期**所在期间为 `open`，不检查原凭证期间，所以原凭证所在月已关闭时仍可经更正链冲销（开工时按 §4 前提 (c) 重核） | `packages/core/src/domain/journals.ts:228–229` |
| 16 | 建公司只初始化该会计年度 1–12 月共 12 个开放期间；次年 1 月只能在 12 月关闭后由 `openNext` 建立；已关闭期间不能改回（frozen 可改回 open） | `packages/core/src/application/master-data.ts:148–157`；`packages/core/src/application/period-close.ts:219–240`；`packages/core/src/domain/master-data.ts:193–203` |
| 17 | `annual` 模式下非 12 月的“关闭”实为冻结，12 月关闭时连带关闭当年其余期间 | `packages/core/src/domain/period-close.ts:43–46`；`packages/core/src/application/period-close.ts:185–200` |
| 18 | 写事务的提交才推进写序号；回滚不推进 | `packages/infra/src/storage/sqlite.ts:141–153` |
| 19 | 期间维护改状态时，若有在途转入则拒绝离开 `open`（`businessError("status","pending")`），是“有未完成事项不许关期”的先例 | `packages/core/src/application/master-data.ts:283–284` |
| 20 | 期末关闭的预览 `blockers` 来自 `closeBlockers(closeState)`（AI-05 首页计数同一规则，D839）；确认时有阻断或指纹不符即 `CONFLICT`；操作栏在有阻断时禁用确认 | `packages/core/src/application/period-close.ts:24–43,79–80,167–168`；`packages/web/src/period-close/close-action-bar.tsx:90` |
| 21 | `openNext` 对已开放的下一期直接返回该期间（可重复调用） | `packages/core/src/application/period-close.ts:234–238` |

## 设计（产品负责人，D1208）

日期用例由 [`fg32b-verify.py`](#证据要求) 重放（规则 34）；金额只做加减，均为手算常数。

### §1 切片

| 切片 | 内容 | 迁移 |
| --- | --- | --- |
| FG32-A（已合并） | 预付费用与递延收益摊销计划 | 038 |
| **FG32-B（本项）** | 单笔应计：选定期间 M，确认时生成 M 月末的计提凭证；M+1 已开放则同一事务内一并生成 M+1 月 1 日的冲回凭证，否则（年末等）记为“待冲回”，M+1 开放时自动生成冲回（D1209）；自动失败可手动触发；待冲回未了结时不许关闭 M+1；待冲回的计提可作废。冲回只能由计提经更正链生成 | **039** |
| 以后（不在本项） | 撤销已冲回的一对应计、按模板每月重复计提、批量计提 | 届时定 |

### §2 字段

| 字段 | 规则 | 错误码 |
| --- | --- | --- |
| `kind` | `expense`（应计费用：借费用、贷应计负债）或 `revenue`（应计收入：借应计资产、贷收入），必填、无默认 | `kind` |
| `name` | 1–80 字，保存去首尾空格后的值，非空 | `name` |
| `basis` | 依据说明 1–200 字（例：“1 月电表 4,800 度 × 0.25 元”），必填。这是 FR-132 / OQ-08“有来源”在应计上的落点：应计没有前序凭证，来源就是估计依据 | `basis` |
| `amountMinor` | 整数分，1 … 9,007,199,254,740,991；公司币种小数位 ≠ 2 返回 `currency_scale`（同 D1049 ②） | `amount`、`currency_scale` |
| `period` | `YYYY-MM`，即 M | `period` |
| `balanceAccount` | expense：`category = LIABILITY` 且 `reportGroup ∈ {payables, otherLiabilities}`；revenue：`category = ASSET` 且 `reportGroup ∈ {receivables, otherAssets}` | 见 §3 |
| `plAccount` | expense：`category = EXPENSE`（`costOfSales` / `operatingExpense` / `otherExpense`）；revenue：`category = REVENUE`（`sales` / `otherRevenue`） | 见 §3 |

派生、不由用户输入：计提日 = M 的最后一天；冲回日 = M+1 的第一天（12 月的下一期是次年 1 月）。

### §3 科目校验

同 FG32-A §3：存在（`account_missing`）、启用（`account_inactive`）、`manualAllowed = true`（`account_manual`）、`purpose = general` 且 `controlModule = null`（`account_control`，所以 AP / AR 控制科目不能用）、`contraOf = null` 且类别与报表组符合 §2（`account_kind`）、两者不同（`account_duplicate`）。

### §4 计提与自动冲回

- 单位是“一笔应计”。新 adapter `ACCRUE: []`（不许控制科目，不加子账期间模块），凭证 `module = "ACCRUE"`。`sourceRef`：计提 A 为 `ACCRUE:<id>:post`，冲回 R 为 `ACCRUE:<id>:rev`，最长 7 + 36 + 5 = 48 字符 ≤ 100。
- **两条路径**，由确认时 M+1 的期间状态决定，不由用户选择：

| M+1 状态 | 路径 | 确认的写事务内 |
| --- | --- | --- |
| `open` | **成对**（常规，年内各月） | ① 提交 A（日期 = 计提日）；② 经 ACCRUE adapter 的更正链 `reverse` A 生成 R（借贷互换，日期 = 冲回日），`journal_corrections` 记 A → R；③ 写 `accruals` 行；④ 写 `accrual_settlements` 行 |
| 不存在或 `frozen` | **待冲回**（典型是 12 月：次年 1 月要等 12 月关闭后才由 `openNext` 建立，现状 16） | ① 提交 A；③ 写 `accruals` 行。状态为“待冲回” |
| `closed` | 拒绝 | 409 `period_closed`，`field = reversalPeriod`（关闭不可逆，R 永远无法入账） |

- **终态**：按 D1209 ③，每笔应计只有两种终态，计提 A 不能永久单独存在。
  - “已冲回”：R 已入账，日期 = 冲回日（M+1 月 1 日）。
  - “已作废”：经更正链 `reverse` A 生成作废凭证 V，日期 = 计提日（M 月末，所以要求 M 仍为 `open`），A + V 在 M 内净额为 0，M+1 不受影响。
  - “待冲回”是唯一的中间态。以下两条控制保证它总能到达终态。
- **开期自动冲回**：按 D1209 ②，某月变为 `open` 时，对冲回日落在该月的全部待冲回应计自动生成 R。触发点只有两处：`openNext` 建立或返回下一期（现状 21，重复调用即重试）；期间维护把状态改为 `open`（`frozen → open`）。实现：开期事务提交之后，逐笔在各自的写事务里调用与手动“生成冲回”相同的服务（`commandKey` 由公司与应计 id 派生，重放不重复生成 R）；单笔失败（如容量不足）被记录，该笔保持“待冲回”，不影响开期本身与其他笔。开期响应新增可选字段 `accrualReversals: { posted, pending }`。
- **手动生成冲回**：按 D1209 ②，这是 FR-132 自动冲回的唯一例外。只对待冲回应计，R 的金额、日期、科目全部由 A 派生、不可编辑。契约见 §7。检查次序：重放 / `command_reused` → 404 `accrual.notFound` → 已了结 409 `already_settled`（响应带终态）→ M+1 不是 `open` 409 `period_closed`（`field = reversalPeriod`）→ 容量检查 → `stale` → `id_collision`。M 已关闭不影响冲回（现状 15）。
- **作废**：只对待冲回应计；检查次序同上，期间检查改为 M 不是 `open` 409 `period_closed`（`field = period`）。已冲回的一对不能作废（撤销一对另立切片）。作废后同期同名可重用（§4 ④ 只计未作废的应计）。
- **漏冲控制**：按 D1209 ①，若存在冲回日落在某月、仍待冲回的应计，则该月不能关闭，没有越过开关：
  - 期末关闭（`period-close`）：预览新增 `pendingAccruals`（至多 50 条 `{ id, name, period, accrualEntryId, reversalDate }` 与 `pendingAccrualCount`），非空时确认返回 409 `accrual_pending` 且不写库；`annual` 模式 12 月连带关闭当年其余期间时（现状 17），这些月份一并检查；`annual` 模式下非 12 月的“关闭”是冻结，也同样拦截（它是该模式的月末关闭）。
  - 期间维护：本就不能设 `closed`（现状 23，既有 400 不变），所以漏冲控制只实现在期末关闭（含 `annual` 冻结与 12 月连带关闭），期间维护不加关闭拦截。改为 `frozen` 不拦截（可改回 `open`，改回时自动冲回）。
  - 不改 `closeState` / `closeBlockers`：它们也供 AI-05 首页计数与 ✦ 上下文使用（现状 20）；首页计数不含待冲回应计，作为已知差异另立候选。期末关闭页在有 `pendingAccruals` 时禁用确认，逐条显示并给出“生成冲回”链接到 `/deferral-schedules/accruals/:id`。
- 年末受支持流程（真实流程，不用夹具直接改期间）：建公司（2026 年 12 个开放期间）→ 对 M = 2026-12 确认，得 A 2026-12-31、状态“待冲回” → 按既有期末流程关闭 2026-12（`annual` 模式连带关闭当年）→ `openNext` 建 2027-01，自动得 R 2027-01-01，状态“已冲回”。
- **冲回无来源拒绝**（FR-132）由结构保证：R 与作废凭证 V 只能出现在成对确认的 ②、开期自动冲回、手动生成冲回或作废里，全部只从已入库的 A 派生、不接受日期 / 金额 / 科目输入；A、R 的 `module = "ACCRUE"`，通用凭证更正通道因模块不符被拒（现状 4），冲销凭证 R 也不能再被更正；迁移 039 的触发器拒绝没有 A → R（或 V）`reverse` 边、或日期与结局不符的 `accrual_settlements` 行（§6）。
- **周转容量预留**（现状 13、22；D1210）：容量域就是 R / V 将要消耗的同一个公司累计周转（`journal_seals`），上限 MAX = 9,007,199,254,740,991。R 与 V 的借方合计都等于 a，取两者较大者即 a。
  - **预留量**：Rsv = 该公司全部“待冲回”应计（`accruals` 中没有 `accrual_settlements` 行的）的金额之和。预留不另建表，而是从这两张表派生，因此在写入了结行的同一事务里自动释放，生命周期与 A 的终态一致，不会遗留孤立预留。
  - **可用容量**：MAX − T − Rsv′，其中 T 是当前累计周转；Rsv′ 是 Rsv 去掉“本次正在冲销的那笔应计”自己的预留（规划 R / V 时，更正链的原凭证 A 对应的应计不计入）。
  - **所有其他过账都按可用容量检查**，包括 M 月内、M 关闭前的凭证与期末结账凭证。做法是两处读入点（现状 22）把 `turnover` 换成 T + Rsv′ 后交给既有检查，规划器的判断逻辑不改。超出时沿用既有错误（凭证服务为 `lines` / `money`，期末关闭为其既有金额错误），不新增文案。
  - **确认 A**：两条路径都检查 T₀ + Rsv + 2a ≤ MAX（成对路径 A 与 R 各用 a；待冲回路径 A 用 a、为 R 预留 a）；不足则 409 `turnover_exceeded`，什么都不写。
  - **不变式**：每次提交后 T + Rsv ≤ MAX。因此待冲回应计的 R 或 V 永远有容量（T₁ + (Rsv − a) + a = T₁ + Rsv ≤ MAX），生成冲回与作废的容量检查只作防御、正常不会触发；容量不再能让待冲回应计变得不可了结。
  - 例（评审 6344399323）：确认前余 250 分，待冲回路径 A = 100 分 → 确认后 T 增 100、Rsv = 100，可用 50；此后一张 100 分的合法凭证被拒，50 分可入账；M+1 开放后 R 照常入账（用例 8d）。
  - D1209 ① 不变，关期没有越过开关。
  - 确认与了结超出时返回 409 `turnover_exceeded`（`field = amountMinor`），在预览与确认中由同一个纯函数在调用规划器之前判定，因此不会落到规划器的 `lines` / `money` 错误。`amountMinor` 的字段上限仍为 MAX（§2），可用额由上式决定。
- **确认的检查次序**（预览做 ②–⑤ 并生成预览，确认做 ①–⑦）：
  1. 同 `commandKey` 已提交 → 只读重放原回执（200）；同键不同请求 → 409 `command_reused`。①不写库，所以丢响应后期间被关闭，同键重试仍返回 200。
  2. §2 / §3 校验 → 400。
  3. M 不是 `open` → 409 `period_closed`，`field = period`；M+1 为 `closed` → 409 `period_closed`，`field = reversalPeriod`。M+1 不存在或 `frozen` 不报错，走待冲回路径。
  4. 同公司、同 M、同 `name`（去首尾空格后逐字相等）已有未作废应计 → 409 `duplicate`（FR-132“重复运行拒绝”）。同名不同期允许。
  5. 周转容量检查 → 409 `turnover_exceeded`。
  6. 指纹不符 → 409 `stale`。
  7. id 冲突 → 500 `id_collision`。
  `commandKey` / 指纹分离、v4 形 id 派生、回执键按公司与角色派生，全部照 D1049 ⑥。
- **只读预览如何规划尚未入库的 A → R**：更正规划要从仓储读原凭证（现状 14），而预览时 A 不存在。规定预览是**演练**：在一个写事务内走与确认完全相同的代码路径（同一 `repo`；ACCRUE adapter 的 `plan` 加 `JournalService.commit` 提交 A，再以 A 为原凭证 `plan` + `commit` R；不调用 adapter 的 `confirm`，它会自开事务），取得 A、R 的规划结果后**一律回滚**（可用携带结果的哨兵异常让写事务回滚，或新增只回滚的事务入口，二选一并在 PR 说明）。回滚不推进写序号（现状 18）。
  - 指纹 = 规范化请求 + 路径（成对 / 待冲回）+ A 与 R 规划的日期、行、借贷合计（不含 id、时间戳等由 `commandKey` 派生的值）的哈希。
  - 确认在自己的写事务里重新规划并提交 A、R，在写 `accruals` 行之前按同一规则算指纹并比对，不符则抛 `stale` 使整个事务回滚。所以确认实际提交的凭证与预览所示一致，否则不提交。
  - 生成冲回与作废的预览同理：演练 R / V 后回滚，指纹覆盖 R / V 的日期与行。
- **实现前提**：开工第一步验证，不成立即停下报 PO 与 TL；不改凭证规划器的判断逻辑，期间流程只加 D1209 的漏冲控制与开期触发，周转读入点只按 D1210 加上预留。(a) 同一写事务内可先提交 A 再以 A 为原凭证规划并提交 R；(b) 经更正链的 `reverse` 可取与原凭证不同月份的日期（现状 5）；(c) 原凭证所在月已关闭时仍可经更正链冲销（现状 15）；(d) 演练回滚后 `journal_entries`、`journal_lines`、`journal_corrections`、`journal_seals`、回执表与写序号均与演练前相同；(e) 期末关闭与期间维护可在各自事务内读取待冲回应计、开期提交后可调用应计服务，而不改它们既有的检查次序与 `closeState` 形状；`legacy-period` 的状态导入（`packages/core/src/application/legacy-period.ts:30`）不经这两处，开工时确认它只用于导入且不会关闭已有应计的月份，否则停下；(f) `git grep -n journalTurnover` 仍只有现状 22 的读入点，任何会增加累计周转的写入（含导入）都经过其中之一，否则停下。

### §5 用例

| 用例 | 输入 | 结果 |
| --- | --- | --- |
| 1 | expense 1,200.00，M = 2026-01（电费 / 应付费用） | 成对：A 2026-01-31 借电费 1,200.00 / 贷应付费用 1,200.00；R 2026-02-01 借应付费用 / 贷电费 1,200.00 |
| 1b | 接用例 1，2 月手工凭证按发票 1,250.00 借电费 / 贷应付账款 | 电费：1 月 1,200.00，2 月 50.00，两月合计 1,250.00；应付费用两张凭证净额 0.00 |
| 2 | revenue 800.00，M = 2026-03（应收利息 `otherAssets` / 利息收入 `otherRevenue`） | 成对：A 2026-03-31 借应收利息 / 贷利息收入；R 2026-04-01 反向 |
| 3 | 公司 2026 年，M = 2026-12，按 §4 年末流程 | 确认后只有 A 2026-12-31，状态“待冲回”，列表提示“待冲回 1 笔”；关闭 2026-12 不受阻；`openNext` 2027-01 后自动得 R 2027-01-01，状态“已冲回”，`journal_corrections` 有 A → R，开期响应 `accrualReversals = { posted: 1, pending: 0 }` |
| 3b | 同用例 3，但注入自动冲回失败 | 2027-01 照常开放，`accrualReversals = { posted: 0, pending: 1 }`，该笔仍待冲回；预览关闭 2027-01 得 `pendingAccruals` 含该 A，确认 409 `accrual_pending`；手动生成冲回得 R 2027-01-01；之后关闭 2027-01 通过 |
| 3c | 用例 3 的 A 已入库、2027-01 尚未建立时手动生成冲回；用例 3 了结后再次生成冲回 | 409 `period_closed`，`field = reversalPeriod`；409 `already_settled`，凭证数不变 |
| 3d | 用例 3b 自动失败后，再调用一次 `openNext` 2026-12 | 返回已开放的 2027-01 并再次尝试自动冲回（现状 21）；成功则了结，不重复生成 R |
| 4 | M = 2026-02；M = 2028-02（公司 2028 年） | 成对：A 2026-02-28、R 2026-03-01；A 2028-02-29（闰年）、R 2028-03-01 |
| 5 | M = 2026-04 开放、2026-05 为 `frozen`；之后经期间维护把 2026-05 改回 `open` | 确认走待冲回；改回 `open` 时自动得 R 2026-05-01 |
| 5c | 接用例 5 改回前，对 2026-05 期末关闭；再经期间维护把 2026-05 改为 `closed` | 期末关闭 409 `accrual_pending`，期间状态与凭证数不变；期间维护返回既有 400 `INVALID_INPUT`（不变，现状 23）；改为 `frozen` 不拦截 |
| 5b | M = 2026-04 开放、2026-05 为 `closed`（夹具） | `period_closed`，`field = reversalPeriod`，凭证数不变 |
| 6 | M = 2026-01 已关闭 | `period_closed`，`field = period` |
| 7 | 用例 1 之后再建 `name = "1月电费 "`（尾空格）、M = 2026-01；再建同名、M = 2026-02 | 前者 `duplicate`；后者通过 |
| 8 | `amountMinor = 0` | `amount` |
| 8b | 预先过账一张借方合计 1,000.00 的手工凭证（T₀ = 100,000 分），成对路径 a = 4,503,599,627,320,495 分 | 通过；确认后累计周转 = 9,007,199,254,740,990 ≤ MAX |
| 8c | 同 8b，a = 4,503,599,627,320,496 分 | 预览与确认均 409 `turnover_exceeded`，凭证数与周转不变 |
| 8d | 预先过账借方合计 MAX − 250 = 9,007,199,254,740,741 分的手工凭证；6 月经期间维护设为 `frozen`；确认 M = 2026-05、a = 100 分（待冲回）；再在 5 月过账 100 分手工凭证；再过账 50 分；6 月改回 `open` | 确认成功、Rsv = 100；100 分凭证被拒（`lines` / `money`），凭证数与周转不变；50 分入账；开期自动冲回 `accrualReversals {1, 0}`，R 入账后累计周转恰为 MAX、Rsv = 0 |
| 8e | 已有一笔 a₁ 的待冲回应计（Rsv = a₁）时再确认 a₂ | 按 T₀ + a₁ + 2a₂ 判定：恰好等于 MAX 通过、多 1 分 409 `turnover_exceeded` |
| 8f | 8d 中确认后（不过账 100 / 50 分凭证）改为作废该笔（5 月仍开放） | V 入账、Rsv 同一事务归 0，T = MAX − 50、可用仍为 50 分（作废释放的是预留，V 本身消耗 100 分）；从作废后的同一状态分别检查：50 分凭证可入账，100 分凭证被拒（`lines` / `money`） |
| 9 | 用例 1 确认后响应丢失，关闭 2026-01，同 `commandKey` 同请求重试；同键改 M | 200 原回执、凭证数不变；`command_reused` |
| 10 | 对 A、R 分别调用通用凭证更正接口 `reverse` | 均被拒（`originalId` / `source`），凭证数不变 |
| 11 | 用例 1 的预览前后比较各表行数、`journal_seals` 末值与写序号；再确认 | 预览不改任何一项；确认后的 A、R 日期与行与预览逐项相同 |
| 12 | M = 2026-12 待冲回且 2026-12 仍开放时作废；之后同名同期再建；另一笔在 2026-12 关闭后作废 | 作废凭证 V 2026-12-31 借贷与 A 相反，状态“已作废”，2027-01 不受影响且关闭不受阻；同名再建通过；后者 409 `period_closed`，`field = period` |
| 13 | 对已冲回的应计作废 | 409 `already_settled` |

用例 8b / 8c 的边界：⌊(MAX − T₀) / 2⌋ = ⌊9,007,199,254,640,991 / 2⌋ = 4,503,599,627,320,495；加 1 分后 T₀ + 2a = 9,007,199,254,740,992 > MAX。8b / 8c 中 Rsv = 0。8d：确认 MAX − 250 + 0 + 200 ≤ MAX；确认后 T = MAX − 150、Rsv = 100、可用 50；R 入账后 T = MAX − 150 + 50 + 100 = MAX。

### §6 迁移 039

文件 `packages/infra/migrations/sqlite/039-accruals.sql`，登记在 `migrations.ts` 末尾并导出 `accrualMigrationVersion`。风格同 038：公司复合键、文本 id、`*_minor` 整数、CHECK、`WITHOUT ROWID`、`RAISE(ABORT)` 不可变触发器；文件头写回滚说明（只能前进；回滚用 038 快照 `backup` / `restore`）。

| 表 | 主键 | 要点 |
| --- | --- | --- |
| `accruals` | (company_id, id) | kind ∈ expense / revenue；name 1–80 且 `name = trim(name)`；basis 1–200；amount_minor 1…MAX；period 格式同 `periods.month`；CHECK `accrual_date = date(period || '-01', '+1 month', '-1 day')`、`reversal_date = date(period || '-01', '+1 month')`（冲回日在建行时即固定）；balance_account、pl_account 外键到 `accounts` 且不同；accrual_entry_id 外键到 `journal_entries`，(company_id, accrual_entry_id) 唯一；command_key 长 64，(company_id, command_key) 唯一；fingerprint；created_at |
| `accrual_settlements` | (company_id, accrual_id) | accrual_id 外键到 `accruals`（每笔至多一行，即只能了结一次）；outcome ∈ reversed / voided；entry_id 外键到 `journal_entries`，(company_id, entry_id) 唯一；command_key 长 64，(company_id, command_key) 唯一（成对路径与确认同键，自动冲回用派生键，手动冲回与作废用各自的键）；created_at |

- 触发器：`accrual_settlements` BEFORE INSERT 若 `journal_corrections` 中没有 (company_id, original_id = 对应 `accruals.accrual_entry_id`, output_id = entry_id, operation = 'reverse') 则 ABORT；outcome = reversed 时凭证日期须 = `accruals.reversal_date`，voided 时须 = `accruals.accrual_date`，否则 ABORT；两表 UPDATE / DELETE 一律 ABORT。
- 状态不存列：无 `accrual_settlements` 行为“待冲回”，否则按 outcome 为“已冲回” / “已作废”。
- 索引：`accruals (company_id, created_at DESC, id DESC)`（列表游标）；`accruals (company_id, period, name)`（§4 ④）；`accruals (company_id, reversal_date)`（漏冲控制与开期自动冲回按月查待冲回）。④ 用服务在写事务内检查而不是 UNIQUE 约束：以后的“撤销”切片需要让被撤销的名字可以重用，UNIQUE 届时只能重建表。“待冲回 n 笔”用 `accruals` 左连 `accrual_settlements` 计数。
- 迁移测试 `packages/infra/test/accrual-migration.test.ts`：(a) 注入失败时整体回滚、版本停在 038；(b) 038 及之前数据不变；(c) CHECK 与唯一约束（含计提日 / 冲回日与期间不一致、同一应计第二条了结行、outcome 越界）；(d) 两表不可变触发器；(e) 无来源冲回：没有 A → R 边、边的 `operation = replace`、reversed 而日期 ≠ 冲回日、voided 而日期 ≠ 计提日时插入被拒。

### §7 接口

前缀 `/api/v1/companies/:company`，请求 schema 用 `z.strictObject`。

| 方法与路径 | 说明 |
| --- | --- |
| `POST /accruals/preview`、`POST /accruals` | §4；预览返回路径（成对 / 待冲回）、A 与（成对时）R 的规划、两个日期与指纹 |
| `POST /accruals/:id/reverse/preview` | 请求体 `{}`（`z.strictObject`，任何字段 400；没有可编辑输入）。响应 `{ outcome: "reversed", date, lines, fingerprint }`；错误 404 / `already_settled` / `period_closed` / `turnover_exceeded` |
| `POST /accruals/:id/reverse` | 请求体 `{ commandKey, fingerprint }`，两者必填、无其他字段。指纹只来自上面的预览。响应为回执（含 R 的 id 与日期）；同键同请求重放 200 原回执、不生成第二张 R |
| `POST /accruals/:id/void/preview`、`POST /accruals/:id/void` | 与上两行同形，`outcome: "voided"`，日期为计提日 |
| `GET /accruals?cursor=` | 每页 50，`(created_at DESC, id DESC)` 复合游标；每行带状态；响应带 `pendingCount` |
| `GET /accruals/:id` | 头、依据、状态、A / R 的 id 与日期、`journal_corrections` 中的 A → R 关系 |

没有修改、删除或撤销已冲回一对的接口（§1）；也没有可指定日期、金额或科目的冲回 / 作废接口。

既有接口的增量（只加字段，不改既有字段）：期末关闭预览加 `pendingAccruals`、`pendingAccrualCount`，确认在其非空时 409 `accrual_pending`；`openNext` 与期间维护改为 `open` 的响应加可选 `accrualReversals: { posted, pending }`。期间维护设 `closed` 仍是既有 400（现状 23），不加字段。

### §8 ✦

不新增范围（范围总数保持 76，`docs/user/ai.md` 不改）。A、R 两张凭证走既有 `journalEntry` ✦，`entry.module = "ACCRUE"`，上下文键集不变（现状 10）。理由：一笔应计就是两张普通凭证，凭证 ✦ 已能解释；“为什么下期冲回”由教学模式的静态说明承担（§9）。若评审认为需要专用范围，另立候选项，不并入本项。

### §9 页面

- 不新增导航项，导航标签“摊销计划 / Deferral schedules”不改（首屏 ±0）。在 `/deferral-schedules/*` 页面顶部加两个页签链接：“摊销计划 / Deferral schedules”与“应计与冲回 / Accruals”，当前页签 `aria-current="page"`。应计子路径 `/deferral-schedules/accruals`（列表）与 `/deferral-schedules/accruals/:id`（明细），由页面内嵌套 `Routes` 处理（现状 9）；应计子树单独懒加载，摊销计划用户不为它付字节。
- 主路径：列表 →“新建”表单（类型单选且无预选、名称、依据、金额、期间、两个科目）→“预览”显示两张凭证与两个日期（待冲回路径显示 A 与“冲回日 YYYY-MM-DD，待该期间开放后生成”）→“确认” → 明细。明细显示依据、状态文字（“已冲回” / “已作废” / “待冲回”）、凭证（id 与日期）、“冲回来源：本笔计提”；待冲回时显示“生成冲回”与“作废”两个按钮，各自先预览 R / V 再确认（没有可编辑字段）。列表有状态列，待冲回非零时列表顶部显示“待冲回 n 笔”。
- 异步转换（S66 写操作两行要求）：预览在途时改任一字段，迟到的响应被丢弃、不显示；已有预览后改任一字段，预览清空、“确认”禁用直到重新预览；确认在途时按钮禁用防重复提交；确认失败显示错误并禁用“确认”，用户改字段、重新预览后可再次确认，且请求带新指纹，旧指纹不再发送。“生成冲回” / “作废”没有可编辑字段，失败后的恢复动作是“重新预览”：失败时清除旧预览与旧指纹、禁用“确认”、启用“重新预览”，重新预览成功后才可确认；同一次确认遇网络失败重试时沿用同一 `commandKey` 与指纹（服务端重放原回执，不生成第二张 R / V），重新预览则换新的 `commandKey`。
- 期末关闭页（`web/src/period-close/`）：预览有 `pendingAccruals` 时禁用“确认关闭”，列出每笔（名称、期间、冲回日）并给出“生成冲回”链接到该笔明细；超过 50 笔显示总数。文案放在这些懒加载页面自己的模块里，不进 `ui/labels.ts`；若既有错误显示机制迫使改 `ui/labels.ts`，停下报 TL。
- 教学模式开：明细与预览下方显示“两期影响”表（M：损益 ±金额；M+1 月 1 日：反向同额）和一句说明“下月实际发票全额入账后，下月只留实际与估计的差额”；关：不显示。
- 跳转全部用路由器 `Link` / `navigate`（D677）。全键盘可用；红绿主题下状态以文字与图标区分；中英。

## 导航与历史

只新增页内子路由与列表 → 明细跳转，不加 `popstate` / `hashchange` / `beforeunload` 监听；新建表单未提交时离开不拦截（可接受：输入丢失）。

## R3 对话框

不使用 `alert` / `confirm` / `prompt` / `beforeunload`；预览是页面内 DOM。取证按 `scripts/r3/dialogs.mjs` 调 `watchDialogs`，每步期待 0 次，收尾 `close()`。

## 夹具时间与 ID

新增种子 `seedAccruals(db, { today, nextId, year })`（`packages/infra/test/support/accrual-seed.ts`）：经既有建公司流程建该年 12 个期间（现状 16），再建四个科目（电费、应付费用、应收利息、利息收入）。年末用例（用例 3）的 12 月关闭与次年 1 月开放走既有期末接口，不直接写 `periods`；只有用例 5b（M+1 已关闭、M 仍开放）允许夹具直接设期间状态，并在测试里注明；id 由 `nextId` 或命令标识派生，不用 `randomUUID` / `Date.now()`。PR 正文附同参数两次生成的账套哈希。

## 入口参数与异常

| 参数 | 情形 | 表现（文案键） | 恢复路径 |
| --- | --- | --- | --- |
| `:id` | 格式非法 | 400，`accrual.invalidId` | 返回列表 `Link` |
| `:id` | 不存在 | 404，`accrual.notFound` | 返回列表 `Link` |
| `cursor` | 非法 | 回到第 1 页 | 自动 |
| — | 其他失败 | `accrual.loadFailed` | “重试”按钮 |

## 不在范围

- 撤销已冲回的一对应计、修改、删除；按模板每月重复计提；一次计提多笔。
- AI-05 首页“关期阻断”计数纳入待冲回应计（`closeState` 不改，另立候选，§4）。
- 越过漏冲控制的开关（D1209 ①：没有）。
- 冲回日改到 M+1 1 日以外的日期；期间未开放时顺延（OQ-03）。
- 外币、`scale ≠ 2`、维度；与 AP / AR 发票的自动匹配。
- 新 ✦ 范围（§8）；摊销计划（FG32-A）的行为与接口。

## 验收标准

| AC | 内容 | 证据 |
| --- | --- | --- |
| AC1 | §2 每个错误码、§3 六个科目错误码各一条 | 核心单测与新增 `infra/test/http/accruals.test.ts` |
| AC2 | §5 用例 1、2、4 的凭证行与日期全部成立（含 2 月、闰年）；用例 3、3b、3c、3d 按 §4 年末真实流程（建公司 → 确认 → 关闭 12 月 → `openNext` 自动冲回）成立；用例 5 frozen → open 自动冲回成立；用例 12、13 作废成立 | HTTP 测试；`fg32b-verify.py` 输出 |
| AC3 | adapter `ACCRUE: []` 已登记；A、R `module = "ACCRUE"`；`sourceRef` 两种形式；`journal_corrections` 有 A → R `reverse` 边 | `grep -n "ACCRUE" core/src/application/posting-adapters.ts`；HTTP 断言 |
| AC4 | 迁移 039 (a)–(e)；文件头含回滚说明 | 新增 `infra/test/accrual-migration.test.ts`；`grep -n "restore" .../039-accruals.sql` |
| AC5 | §4 两组检查次序：确认用用例 5b、6、7、8、9 各一条，`period_closed` 的 `field` 分别为 `period` / `reversalPeriod`；手动生成冲回与作废各用 404、`already_settled`、`period_closed`（冲回 `reversalPeriod`、作废 `period`）各一条；用例 3c、12、13；确认、冲回、作废的 `stale`、`command_reused` 各一条；冲回与作废预览带任何字段 400、确认缺 `commandKey` 或指纹 400；两家公司相同请求不冲突；同日 51 笔游标翻页不漏不重；`pendingCount` 与待冲回笔数一致 | HTTP 测试 |
| AC5b | 周转容量检查：用例 8b 恰好通过、8c 差 1 分失败，预览与确认返回同一 `turnover_exceeded`；待冲回路径同样按 T₀ + 2a 判定（同一组 a 值）；用例 8e 计入既有预留；生成冲回与作废的防御检查有纯函数单测 | 核心单测（容量检查纯函数）与 HTTP 测试 |
| AC5e | 容量预留（D1210）：用例 8d、8f 成立；凭证服务与期末关闭两处读入点都扣除预留（各有一条“未扣预留就会通过、扣除后被拒”的测试，期末关闭用结账凭证）；规划 R / V 时只排除该笔自身的预留；每个场景测试结束断言 T + Rsv ≤ MAX | HTTP 测试；核心单测 |
| AC5c | 漏冲控制与开期自动冲回（D1209）：用例 3、3b、3d、5、5c 成立；`annual` 12 月连带关闭当年时，冲回日在其中某月的待冲回应计使确认 409 `accrual_pending`；自动冲回同键重放不重复生成 R；开期响应 `accrualReversals` 计数正确；`closeState` 形状与 AI-05 首页计数的既有测试不改即通过 | HTTP 测试（期末关闭、期间维护、应计）；期间维护设 `closed` 的既有 400 测试不改即通过 |
| AC5d | 终态：场景结束时每笔应计都有 `accrual_settlements` 行，或仍可了结——冲回日所在月未关闭且 T + Rsv ≤ MAX（容量由 D1210 预留保证，不以“未关闭”单独认定）；对全部用例断言“不存在 M+1 已关闭而无了结行的应计” | 场景测试 SQL 断言 |
| AC6 | 原子性：成对确认在最后一步（`accrual_settlements` 插入）注入失败时，A、R、两张凭证的回执、A → R 更正边、`accruals` 行都不存在，`journal_seals` 末值与写序号不变；手动生成冲回、作废、开期自动冲回在 `accrual_settlements` 插入注入失败时同样不留 R / V、回执与边（自动冲回失败时期间仍已开放）；成对预览后把 M+1 改为 `frozen`，确认因路径变为待冲回、指纹不符返回 `stale`，不留任何凭证 | 服务测试（可注入仓储） |
| AC6b | 预览只读：用例 11 两条路径、生成冲回与作废的预览前后，`journal_entries`、`journal_lines`、`journal_corrections`、`journal_seals`、回执表、`accruals`、`accrual_settlements` 行数与写序号不变；随后确认提交的 A / R 日期、行与预览逐项相同 | 服务或 HTTP 测试 |
| AC7 | 无来源冲回：用例 10 两条；`POST /accruals/:id/reverse` 带 `date`、`amountMinor` 或科目字段返回 400；对已冲回或不存在的应计不产生凭证；没有撤销 / 修改 / 删除路由 | HTTP 测试 |
| AC8 | 场景测试（用例 1、1b、2、3、12）：已作废应计 A + V 在 M 内净额为 0；每笔已冲回应计在 `plAccount` 与 `balanceAccount` 上 A + R 净额为 0；M 月 `plAccount` 发生额 = 金额；`accruals` 行数 = ACCRUE 计提凭证数，`accrual_settlements` 中 reversed 行数 = 冲回日的 ACCRUE 冲销凭证数、voided 行数 = 计提日的 ACCRUE 冲销凭证数；用例 3 跨年后 2027-01 的 `plAccount` 发生额 = −金额 | 新增 `infra/test/scenarios/fg32b-accruals.test.ts` |
| AC9 | `journalEntry` ✦ 对 A、R `entry.module = "ACCRUE"`，上下文键集与 main 相同；✦ 范围数仍为 76 | 解读范围单测 |
| AC10 | GUI 慢测：从导航“摊销计划”进入，全键盘切到“应计与冲回”页签 → 新建（先故意不选类型看到 `kind` 错误）→ 预览 → 确认 → 明细；再建一笔 M = 12 月的看到“待冲回”状态与列表提示，在该笔明细用键盘“作废”→ 预览 → 确认看到“已作废”；中英、红绿主题；1440 与 390 px；≤ 60 s | 新增 `infra/test/http/accruals-gui.slow.test.ts` |
| AC11 | 教学模式开显示“两期影响”表与说明，关不显示 | 组件测试 |
| AC11b | 异步转换（§9）：(i) 预览在途时改金额，迟到响应不显示、“确认”保持禁用；(ii) 已有预览后改任一字段，预览清空、“确认”禁用；(iii) 确认在途时再次点击不发第二个请求；(iv) 确认返回 409 后显示错误、“确认”禁用，改字段并重新预览后确认成功，且第二次请求的指纹等于新预览的指纹、不等于旧指纹；保留以上新建表单断言 | 组件测试（可模拟请求） |
| AC11c | 无可编辑字段的重试（§9）：对“生成冲回”与“作废”各断言 (i) 确认在途时再次点击不发第二个请求；(ii) 确认返回 409 后旧预览与旧指纹被清除、“确认”禁用、“重新预览”可用且不需改任何字段；重新预览成功前“确认”不可用；重新预览后确认成功，第二次请求带的是最近一次成功预览返回的指纹，并使用新的 `commandKey`（不要求指纹与旧值不同：会计内容相同时确定性指纹相同是正确的）；另测真正的 `stale` 时用会改变指纹输入的夹具；(iii) 网络失败后重试发送同一 `commandKey` 与指纹，服务端返回原回执、只有一张 R / V；期末关闭页有 `pendingAccruals` 时“确认关闭”禁用并显示链接 | 组件测试；(iii) 的服务端部分在 HTTP 测试 |
| AC12 | 摊销计划页签的既有测试不改即通过；`git diff --stat origin/main -- packages/web/src/app/navigation.ts packages/web/src/app/routes.ts packages/web/src/app/lazy-pages.ts packages/web/src/ui/labels.ts` 为空 | 命令输出与 CI |
| AC13 | 新测试文件都有分片权重 | `node scripts/ci.ts weights-check` |
| AC14 | bundle 按下文预算 | `bundle-measure` 完整输出 |

规则 29（改变控件可用状态的操作）：切页签、选类型、预览成功 / 失败、预览在途时编辑、预览后编辑、确认在途、确认失败后编辑再预览、生成冲回 / 作废的预览、确认、失败后重新预览，期末关闭页因待冲回禁用确认；PR 按“操作 → 测试 `path:line`”对应。规则 30（有成立条件的句子）：“冲回日 YYYY-MM-DD”“下一期间未开放（待冲回）”“周转额度不足”“该月有待冲回应计”分别从同一个日期派生函数、同一个容量检查函数与同一个待冲回查询取结果，各有一条反例；规则 33 调用点 PR 附 `git grep -n`。

## 性能考虑

- 预留：每次过账多一次待冲回金额求和（`accruals` 左连 `accrual_settlements` 主键，按公司），待冲回笔数通常为 0 或个位数；PR 给出凭证过账基准前后对比。
- 开期：开期事务后逐笔自动冲回，笔数 = 冲回日在该月的待冲回应计数（通常 0 或少数）；期末关闭预览多一次按 `(company_id, reversal_date)` 索引的查询，至多取 50 条。
- 确认：一个写事务内至多两次凭证提交与两行插入；预览是同样的演练加回滚，成本与确认同阶；§4 ④ 走 `(company_id, period, name)` 索引；不扫描既有凭证。列表 50 / 页，keyset 走 §6 索引。
- 不设新的耗时阈值；既有 Full / Bench 不应退化。新增测试文件按规则 37 设计 ≤ 10 s。

## 预期 bundle 增长

开工前在实际 base 上先跑一次 `bundle-measure`；实测超出即停下报 TL。

下表一行一个 manifest key。`--route` 是该懒加载入口的“路由新增字节”，即入口静态闭包减去首屏闭包（D432，`scripts/measure/README.md`），共享块在每个引用它的路由里都计入。`--chunk` 只计该单个块。所有数字都是 hash 掩码后的 gzip-9 字节，raw 仅作参考。未列出的项按 ±0 判定。

| 项（manifest key） | 度量 | 预算 | 来源 | 实测（本地，见下） |
| --- | --- | --- | --- | --- |
| 首屏 | 首屏闭包 | **±0**（不改导航、路由表与 `ui/labels.ts`；现余量 873 B 低于 D1076 ④ 的 1,024 B，任何首屏增长都先报 TL）。例外：**仅** D1211 ① 所述的命名空间展开导致的 gzip 下降可接受；任何增长仍不接受 | D1208 ⑦；D1211 ① | 153,827 → 153,826（−1 gz；raw +13） |
| `src/DeferralSchedules.tsx` | `--route` 与 `--chunk` | 各 ≤ +600 B（页签两项、中英标签、懒加载入口）。**保留，不被 D1211 替换** | D1208 ⑦ | route +535（21,570 → 22,105）；chunk +535（9,692 → 10,227） |
| `src/deferral/accruals/accruals-page.tsx`（新） | `--route`（闭包总量，含整个 `DeferralSchedules` 路由闭包） | ≤ +29,200 B | D1211 ② | +29,094（raw 80,349） |
| `src/deferral/accruals/accruals-page.tsx`（新） | `--chunk`（应计块自身） | ≤ +10,240 B（FG32-A 自身代码约 10.6 KB 且更复杂，本项列表 / 表单 / 明细更少） | D1208 ⑦ | +6,989（raw 21,538） |
| `src/PeriodClose.tsx`（`lazy-pages.ts:53–54`） | `--route` 与 `--chunk` | 各 ≤ +500 B（待冲回列表、禁用条件、中英文案与链接） | D1209 ①；D1211 ③ | route +498；chunk +498 |
| `src/period-close/close-checklist.tsx` | `--route` | ≤ +500 B | D1211 ③ | +498 |
| `src/period-close/close-checklist.tsx` | `--chunk` | ±0 | — | ±0 |
| 其余面板与共享块 | — | ±0 | — | — |

+29,200 B 是新应计路由的闭包总量，不是可以挪给其他 key 的额度。它里面已经包含 `DeferralSchedules` 路由闭包（约 22 KB，本地实测 22,105 B；其中 `DeferralSchedules` chunk 本身为 10,227 B）和应计块自身，所以应计代码的实际上限仍由 `--chunk` 的 10,240 B 约束。

**实测来源（仅供参考，不作为合并证据）：** FG32-B 开发者本地 Windows 测量，Node v26.13.0；base 与 head 的 package-lock 相同，两侧都用 `npm ci` 加 `npm run build --workspace @erp/web -- --manifest` 构建。产品 base 为 `1e6f1f970c8d33faed487ab33b8703e90858fcb2`，head 为 `d31a1de0b3630f5b67a1087bac3ff32fdb5352cc`（分支 `lingshf-fg32-b-accruals`）。命令是 `node scripts/measure/bundle-measure.mjs`，带上表全部 `--route` / `--chunk` 参数。结果为 `RESULT: FAIL (1)`，只有首屏一项未过，即上述 −1 gz。原报告保存在开发者本机的 `meas-fg32b-3.log`，将完整贴入实现 PR 正文。早先报告的 +596 B / 7,020 B 来自未进入分支的试验构建，作废。PO 另在 Linux 上对同一 base/head 跑了 [Bundle measure 49473508445](https://github.com/lingshf/ai-native-erp/actions/runs/49473508445)（未带预算参数，所以各项按 ±0 判为 FAIL），各 key 的 gzip 增量与上表逐项相同，仅作交叉核对。

**合并门禁：** 最终实现 head 必须另跑一次 Linux `bundle-measure.yml`。该工作流只接收 base 与 head，不接收预算参数；门禁做法是把它的报告逐行与上表对照（首屏按 D1211 ① 只接受该下降）。本地数字不能代替这次测量。

新块与路由在 `bundle-measure` 上分别以 `--chunk` / `--route` 给出预算；若工具无法为新块命名预算，停下报 TL，不放宽首屏。

## 可读性

- 结构：日期派生与校验 `core/src/application/accrual-validate.ts`；确认服务 `accrual-posting.ts`；仓储 `infra/src/storage/accruals.ts`；HTTP `infra/src/http/accruals.ts`；页面 `web/src/deferral/accruals/`。
- 新文件 ≤ 250 行，函数 ≤ 80 行，嵌套 ≤ 3 层。

## 设计阶段质量项

- **UI**（applicable）：§9；沿用 FG32-A 的预览与确认布局；空 / 加载 / 错误 / 禁用四态；1440 与 390 px；全键盘；中英；红绿主题；教学开关。
- **功能边界**（applicable）：core 纯函数（日期派生、校验）→ application 服务（仓储、`JournalService`）→ HTTP → 页面。总账只经 ACCRUE adapter 写入。
- **性能计划**（applicable）：见“性能考虑”与“预期 bundle 增长”。

## 证据要求

- PR 正文：迁移测试、`schema_migrations` 前后最高版本（38 → 39）、038 快照还原演练（临时目录 `backup` / `restore`）、vitest 汇总与各新文件耗时、`bundle-measure` 完整输出、`weights-check` 输出、断言 → `file:line` 表、规则 29 / 30 / 33 对照、§4 实现前提 (a)–(e) 的验证结果。
- 用例日期：PR 正文贴 `fg32b-verify.py` 原样输出（脚本附在本任务书 PR 正文）。
- 独立 QA 在合并前于候选 head 上验收：AC2（年末流程）、AC4–AC8（含 AC5c、AC5d、AC5e）、AC10、AC11b、AC11c。
- 迁移线不与 Demo 窗口并行（D480）。

## 冲突域

- **迁移**：039 是 S66 唯一迁移；派发时 main 上不得有其他在途迁移。
- **专属文件**：`core/src/contracts/accrual*.ts`、`core/src/application/accrual-*.ts`；`infra/src/http/accruals.ts`、`infra/src/storage/accruals.ts`；039 迁移；`web/src/deferral/accruals/`；上列新测试与 `test/support/accrual-seed.ts`。
- **共享文件**（只追加；前一项合并后 rebase 并重新 grep）：`posting-adapters.ts`（`DEFER` 行之后）；`migrations.ts`；`infra/src/http/index.ts`（路由登记，紧随 `registerDeferralScheduleRoutes`，`:42,222`）；`infra/src/storage/master-data.ts`（仓储组装，`:48` 附近）；`web/src/DeferralSchedules.tsx`（只加页签与子路由）；`core/src/application/period-close.ts`（预览 `pendingAccruals`、确认拦截、`openNext` 后触发）与 `core/src/application/master-data.ts`（只加改 `open` 后触发，紧随 `:283–284`）；`web/src/period-close/`（待冲回列表与禁用确认）；`core/src/application/journals.ts:217` 与 `period-close.ts:81` 的周转读入加预留（D1210）及对应的仓储查询；`packages/core/package.json` exports、`package-exports.test.ts`、`scripts/check-boundaries-data.mjs` 的 `applicationContracts`（`deferral-schedule` 条目之后，`:178,297`）；`scripts/test-shard-weights.json`。
- **不碰**：导航、路由表、懒加载入口、`ui/labels.ts`（首屏 ±0）；✦ 范围目录与 `docs/user/ai.md`；FG32-A 的服务、迁移 038 与测试；既有迁移 001–038；凭证规划器与更正链逻辑（只登记 adapter；周转读入点只按 D1210 加预留）；期末关闭除 D1209 的漏冲控制与开期触发、期间维护除开期触发外不改（期间维护设 `closed` 的既有 400 不变），`closeState` / `closeBlockers` 不改（§4 实现前提不成立时停下报 PO 与 TL）。

## 决定

| 决定 | 内容 | 类别 | 依据 |
| --- | --- | --- | --- |
| D1208 | FG32-B 设计：<br>① 单笔应计，`kind` 为 expense / revenue，必填无默认；`basis` 依据说明必填，作为应计的“来源”；<br>② 确认时 M+1 为 `open` 则在同一写事务内提交 M 月末的计提凭证 A，并经 ACCRUE adapter 的更正链 `reverse` A 生成 M+1 月 1 日的冲回凭证 R；M+1 不存在或 `frozen`（典型是年末）只提交 A 并记为待冲回，其后的了结按 D1209；任一步失败整体回滚；<br>③ “冲回无来源拒绝”由结构保证：R / V 只从已入库的 A 派生、冲回与作废接口不接受日期 / 金额 / 科目、通用更正通道因模块不符被拒、迁移触发器拒绝没有 A → R / V `reverse` 边或日期与结局不符的了结记录；<br>④ M 不开放或 M+1 已关闭返回 `period_closed` 并以 `field` 区分，不顺延（OQ-03）；同公司同期同名（未作废）返回 `duplicate`，服务内检查而非 UNIQUE；周转容量检查（容量预留按 D1210）在规划前由同一函数判定，超出返回 `turnover_exceeded`；检查次序为重放 → 校验 → 期间 → 重复 → 容量 → 指纹；预览是同路径演练后回滚，指纹覆盖 A / R 规划，确认在最后插入前比对；<br>⑤ 新 adapter `ACCRUE: []`；迁移 039 新增不可变表 `accruals` 与 `accrual_settlements`（outcome reversed / voided），本项唯一迁移；<br>⑥ 不新增导航项与 ✦ 范围，在 `/deferral-schedules/*` 内加“应计与冲回”页签与懒加载子树；教学模式显示“两期影响”；<br>⑦ 首屏 ±0，`DeferralSchedules` 路由 ≤ +600 B，新块 ≤ 10,240 B，`PeriodClose` 路由 ≤ +500 B，其余 ±0；<br>⑧ 实现前提（同事务先提交 A 再冲销、更正链冲销可跨月取日期、原凭证所在月关闭后仍可冲销、演练回滚不留痕、期间流程可挂接漏冲控制与开期触发）开工先验证，不成立即停下，不改凭证规划器 | 设计（PO 提议，TL 授权决定号） | 本文；FR-132；OQ-03；OQ-08；D1049；D1197 |
| D1209 | FG32-B 待冲回的了结（TL 裁定）：<br>① 漏冲控制：存在冲回日落在 M+1、仍待冲回的应计时，关闭 M+1 被拒（期末关闭含 `annual` 冻结与 12 月连带关闭），错误列出这些计提并给出“生成冲回”入口；没有越过开关；<br>② M+1 变为 `open`（`openNext` 或 `frozen → open`）时自动生成 R；失败则 A 保持待冲回，用户可手动触发；这是 FR-132“自动冲回”的唯一手动例外，R 的金额与日期固定、不可编辑；<br>③ A 只有两种终态：已冲回（R 入账）与已作废（经更正链冲销 A，日期为计提日，要求 M 仍开放）；A 不得永久单独存在；<br>④ 冲回与作废的预览请求体为空、确认只收 `commandKey` 与指纹；失败后的恢复是重新预览（清除旧指纹、换新键），网络重试沿用原键并重放原回执<br>（执行修正，TL 裁定、无新决定号：期间维护本就不能设 `closed`（自 #22 起 400），① 只在期末关闭实现） | 设计（TL 裁定） | 本文 §4、§7、§9；FR-132；OQ-03；D1208 |
| D1210 | FG32-B 周转容量预留（TL 裁定，补充 D1209）：<br>① 确认 A 时在同一事务内为 R 预留容量，容量域是 R 将消耗的公司累计周转，取 R、V 较大者（均为 a）；不足则拒绝确认、不写入；<br>② 其他所有过账（含 M 月内、M 关闭前与结账凭证）按“容量 − 未释放预留”检查，合法过账不能挤占预留；<br>③ 预留与 R 或 V 同事务释放，生命周期跟随 A 的终态，不留孤立预留（实现为由待冲回应计派生，不另建表）；<br>④ 关期不设越过开关，D1209 ① 不变 | 设计（TL 裁定） | 本文 §4、§5 用例 8d–8f；评审 6344399323；D1209 |
| D1211 | FG32-B 首屏与路由预算（TL 裁定）：<br>① 首屏实测 −1 B gzip / +13 B raw，原因是应计块与 `DeferralSchedules` 共享 helper，Rollup 展开了该懒加载导入的命名空间（与 D453 同一机制）；以 gzip 为准且为下降，作为 D1208 ⑦“首屏 ±0”的例外接受；<br>② 新增 `src/deferral/accruals/accruals-page.tsx` 的 `--route` 闭包总量 ≤ +29,200 B（含整个 `DeferralSchedules` 块）；应计块自身仍按 `--chunk` ≤ 10,240 B，`src/DeferralSchedules.tsx` 原 ≤ +600 B 保留，不被替换；<br>③ `src/PeriodClose.tsx` 与 `src/period-close/close-checklist.tsx` 的 `--route` 各 ≤ +500 B；<br>依据为开发者本地 Windows 实测（base `1e6f1f9`、head `d31a1de`），最终 head 的 Linux Bundle 测量仍是独立合并门禁 | 设计（TL 裁定） | 本文“bundle 预算”；D1208 ⑦；D1209 ①；D453 |
