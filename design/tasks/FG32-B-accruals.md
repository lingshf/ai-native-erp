# FG32-B 应计费用与应计收入（本期计提、下期自动冲回）

- S66 迁移线（TL 派发到空闲开发位），设计决定 D1208（PO 提议，TL 授权决定号）。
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

## 设计（产品负责人，D1208）

日期用例由 [`fg32b-verify.py`](#证据要求) 重放（规则 34）；金额只做加减，均为手算常数。

### §1 切片

| 切片 | 内容 | 迁移 |
| --- | --- | --- |
| FG32-A（已合并） | 预付费用与递延收益摊销计划 | 038 |
| **FG32-B（本项）** | 单笔应计：选定期间 M，一次确认同时生成 M 月末的计提凭证和 M+1 月 1 日的冲回凭证；冲回只能由计提经更正链生成 | **039** |
| 以后（不在本项） | 撤销一对应计、按模板每月重复计提、批量计提 | 届时定 |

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

- 单位是“一笔应计”。预览返回两张凭证（共四行）、两个日期与指纹；确认带 `commandKey` 与指纹。
- 新 adapter `ACCRUE: []`（不许控制科目，不加子账期间模块），凭证 `module = "ACCRUE"`。
- 确认在**一个写事务**内依次：
  1. 提交计提凭证 A：日期 = 计提日；expense 借 `plAccount`、贷 `balanceAccount`，revenue 借 `balanceAccount`、贷 `plAccount`；`sourceRef = ACCRUE:<id>:post`。
  2. 经 ACCRUE adapter 的更正链 `reverse` A，生成冲回凭证 R：借贷互换，日期 = 冲回日，`sourceRef = ACCRUE:<id>:rev`；`journal_corrections` 记 A → R（`operation = reverse`）。
  3. 写 `accruals` 一行，引用 A 与 R。
  任一步失败整体回滚，不留半对凭证。`sourceRef` 最长 7 + 36 + 5 = 48 字符 ≤ 100。
- **冲回无来源拒绝**（FR-132）由结构保证，不靠约定：
  - 接口没有单独“冲回”入口；R 只能作为第 2 步的产物出现。
  - A、R 的 `module = "ACCRUE"`，通用凭证更正通道因模块不符被拒（现状 4），冲销凭证 R 也不能再被更正。
  - 迁移 039 的触发器拒绝没有 A → R `reverse` 边的 `accruals` 行（§6）。
- **检查次序**（预览做 ②–④，确认做 ①–⑥）：
  1. 同 `commandKey` 已提交 → 只读重放原回执（200）；同键不同请求 → 409 `command_reused`。①不写库，所以丢响应后期间被关闭，同键重试仍返回 200。
  2. §2 / §3 校验 → 400。
  3. M 不是 `open` → 409 `period_closed`，`field = period`；M+1 期间不存在或不是 `open` → 409 `period_closed`，`field = reversalPeriod`。不改日期、不顺延（OQ-03），用户须先按既有期间流程建立或重新打开。
  4. 同公司、同 M、同 `name`（去首尾空格后逐字相等）已有应计 → 409 `duplicate`（FR-132“重复运行拒绝”）。同名不同期允许。
  5. 指纹不符 → 409 `stale`。
  6. id 冲突 → 500 `id_collision`。
  `commandKey` / 指纹分离、v4 形 id 派生、回执键按公司与角色派生，全部照 D1049 ⑥。
- **实现前提**（开工第一步验证，不成立即停下报 PO 与 TL，不改凭证规划器）：(a) 同一写事务内可连续提交 A 与 R；(b) 经更正链的 `reverse` 可取与原凭证不同月份的日期（现状 5 为成本过账先例）。

### §5 用例

| 用例 | 输入 | 结果 |
| --- | --- | --- |
| 1 | expense 1,200.00，M = 2026-01（电费 / 应付费用） | A 2026-01-31 借电费 1,200.00 / 贷应付费用 1,200.00；R 2026-02-01 借应付费用 / 贷电费 1,200.00 |
| 1b | 接用例 1，2 月手工凭证按发票 1,250.00 借电费 / 贷应付账款 | 电费：1 月 1,200.00，2 月 50.00，两月合计 1,250.00；应付费用两张凭证净额 0.00 |
| 2 | revenue 800.00，M = 2026-03（应收利息 `otherAssets` / 利息收入 `otherRevenue`） | A 2026-03-31 借应收利息 / 贷利息收入；R 2026-04-01 反向 |
| 3 | M = 2026-12 | A 2026-12-31；R 2027-01-01（跨年） |
| 4 | M = 2026-02；M = 2028-02 | A 2026-02-28、R 2026-03-01；A 2028-02-29（闰年）、R 2028-03-01 |
| 5 | M = 2026-04 开放，2026-05 期间未建立；同样输入 2026-05 为 frozen | 均 `period_closed`，`field = reversalPeriod`，凭证数不变 |
| 6 | M = 2026-01 已关闭 | `period_closed`，`field = period` |
| 7 | 用例 1 之后再建 `name = "1月电费 "`（尾空格）、M = 2026-01；再建同名、M = 2026-02 | 前者 `duplicate`；后者通过 |
| 8 | `amountMinor = 0`；`= 9,007,199,254,740,991` | `amount`；通过 |
| 9 | 用例 1 确认后响应丢失，关闭 2026-01，同 `commandKey` 同请求重试；同键改 M | 200 原回执、凭证数不变；`command_reused` |
| 10 | 对 A、R 分别调用通用凭证更正接口 `reverse` | 均被拒（`originalId` / `source`），凭证数不变 |

### §6 迁移 039

文件 `packages/infra/migrations/sqlite/039-accruals.sql`，登记在 `migrations.ts` 末尾并导出 `accrualMigrationVersion`。风格同 038：公司复合键、文本 id、`*_minor` 整数、CHECK、`WITHOUT ROWID`、`RAISE(ABORT)` 不可变触发器；文件头写回滚说明（只能前进；回滚用 038 快照 `backup` / `restore`）。

| 表 | 主键 | 要点 |
| --- | --- | --- |
| `accruals` | (company_id, id) | kind ∈ expense / revenue；name 1–80 且 `name = trim(name)`；basis 1–200；amount_minor 1…MAX；period 格式同 `periods.month`；CHECK `accrual_date = date(period || '-01', '+1 month', '-1 day')`、`reversal_date = date(period || '-01', '+1 month')`；balance_account、pl_account 外键到 `accounts` 且不同；accrual_entry_id、reversal_entry_id 外键到 `journal_entries`，各自 (company_id, …) 唯一且两者不同；command_key 长 64，(company_id, command_key) 唯一；fingerprint；created_at |

- 触发器：BEFORE INSERT 若 `journal_corrections` 中没有 (company_id, original_id = accrual_entry_id, output_id = reversal_entry_id, operation = 'reverse') 则 ABORT；UPDATE / DELETE 一律 ABORT。
- 索引：`(company_id, created_at DESC, id DESC)`（列表游标）；`(company_id, period, name)`（§4 ④）。④ 用服务在写事务内检查而不是 UNIQUE 约束：以后的“撤销”切片需要让被撤销的名字可以重用，UNIQUE 届时只能重建表。
- 迁移测试 `packages/infra/test/accrual-migration.test.ts`：(a) 注入失败时整体回滚、版本停在 038；(b) 038 及之前数据不变；(c) CHECK 与唯一约束（含计提日 / 冲回日与期间不一致）；(d) 不可变触发器；(e) 无来源冲回：没有 A → R 边、或边的 `operation = replace` 时插入被拒。

### §7 接口

前缀 `/api/v1/companies/:company`，请求 schema 用 `z.strictObject`。

| 方法与路径 | 说明 |
| --- | --- |
| `POST /accruals/preview`、`POST /accruals` | §4；预览返回两张凭证、两个日期与指纹 |
| `GET /accruals?cursor=` | 每页 50，`(created_at DESC, id DESC)` 复合游标 |
| `GET /accruals/:id` | 头、依据、A / R 的 id 与日期、`journal_corrections` 中的 A → R 关系 |

没有冲回、撤销、修改、删除接口（§4、§1）。

### §8 ✦

不新增范围（范围总数保持 76，`docs/user/ai.md` 不改）。A、R 两张凭证走既有 `journalEntry` ✦，`entry.module = "ACCRUE"`，上下文键集不变（现状 10）。理由：一笔应计就是两张普通凭证，凭证 ✦ 已能解释；“为什么下期冲回”由教学模式的静态说明承担（§9）。若评审认为需要专用范围，另立候选项，不并入本项。

### §9 页面

- 不新增导航项，导航标签“摊销计划 / Deferral schedules”不改（首屏 ±0）。在 `/deferral-schedules/*` 页面顶部加两个页签链接：“摊销计划 / Deferral schedules”与“应计与冲回 / Accruals”，当前页签 `aria-current="page"`。应计子路径 `/deferral-schedules/accruals`（列表）与 `/deferral-schedules/accruals/:id`（明细），由页面内嵌套 `Routes` 处理（现状 9）；应计子树单独懒加载，摊销计划用户不为它付字节。
- 主路径：列表 →“新建”表单（类型单选且无预选、名称、依据、金额、期间、两个科目）→“预览”显示两张凭证与两个日期 →“确认” → 明细。明细显示依据、两张凭证（id 与日期）、“冲回来源：本笔计提”。
- 教学模式开：明细与预览下方显示“两期影响”表（M：损益 ±金额；M+1 月 1 日：反向同额）和一句说明“下月实际发票全额入账后，下月只留实际与估计的差额”；关：不显示。
- 跳转全部用路由器 `Link` / `navigate`（D677）。全键盘可用；红绿主题下状态以文字与图标区分；中英。

## 导航与历史

只新增页内子路由与列表 → 明细跳转，不加 `popstate` / `hashchange` / `beforeunload` 监听；新建表单未提交时离开不拦截（可接受：输入丢失）。

## R3 对话框

不使用 `alert` / `confirm` / `prompt` / `beforeunload`；预览是页面内 DOM。取证按 `scripts/r3/dialogs.mjs` 调 `watchDialogs`，每步期待 0 次，收尾 `close()`。

## 夹具时间与 ID

新增种子 `seedAccruals(db, { today, nextId })`（`packages/infra/test/support/accrual-seed.ts`）：建 2026-01 … 2026-04、2026-12、2027-01、2028-02、2028-03 期间与四个科目（电费、应付费用、应收利息、利息收入）；id 由 `nextId` 或命令标识派生，不用 `randomUUID` / `Date.now()`。PR 正文附同参数两次生成的账套哈希。

## 入口参数与异常

| 参数 | 情形 | 表现（文案键） | 恢复路径 |
| --- | --- | --- | --- |
| `:id` | 格式非法 | 400，`accrual.invalidId` | 返回列表 `Link` |
| `:id` | 不存在 | 404，`accrual.notFound` | 返回列表 `Link` |
| `cursor` | 非法 | 回到第 1 页 | 自动 |
| — | 其他失败 | `accrual.loadFailed` | “重试”按钮 |

## 不在范围

- 撤销一对应计、修改、删除；按模板每月重复计提；一次计提多笔。
- 冲回日改到 M+1 以外的日期；期间未开放时顺延（OQ-03）。
- 外币、`scale ≠ 2`、维度；与 AP / AR 发票的自动匹配。
- 新 ✦ 范围（§8）；摊销计划（FG32-A）的行为与接口。

## 验收标准

| AC | 内容 | 证据 |
| --- | --- | --- |
| AC1 | §2 每个错误码、§3 六个科目错误码各一条 | 核心单测与新增 `infra/test/http/accruals.test.ts` |
| AC2 | §5 用例 1–4 的凭证行与日期全部成立（含跨年、2 月、闰年） | HTTP 测试；`fg32b-verify.py` 输出 |
| AC3 | adapter `ACCRUE: []` 已登记；A、R `module = "ACCRUE"`；`sourceRef` 两种形式；`journal_corrections` 有 A → R `reverse` 边 | `grep -n "ACCRUE" core/src/application/posting-adapters.ts`；HTTP 断言 |
| AC4 | 迁移 039 (a)–(e)；文件头含回滚说明 | 新增 `infra/test/accrual-migration.test.ts`；`grep -n "restore" .../039-accruals.sql` |
| AC5 | §4 检查次序：用例 5–9 各一条，`period_closed` 的 `field` 分别为 `period` / `reversalPeriod`；`stale`、`command_reused` 各一条；两家公司相同请求不冲突；同日 51 笔游标翻页不漏不重 | HTTP 测试 |
| AC6 | 原子性：注入 R 提交失败时 A、`accruals` 行都不存在，凭证数不变 | HTTP 或服务测试 |
| AC7 | 无来源冲回：用例 10 两条；接口表中没有冲回 / 撤销路由（对 `POST /accruals/:id/reverse` 返回 404） | HTTP 测试 |
| AC8 | 场景测试（用例 1、1b、2、3）：每笔应计在 `plAccount` 与 `balanceAccount` 上 A + R 净额为 0；M 月 `plAccount` 发生额 = 金额；`accruals` 行数 = ACCRUE 计提凭证数 = 冲回凭证数 | 新增 `infra/test/scenarios/fg32b-accruals.test.ts` |
| AC9 | `journalEntry` ✦ 对 A、R `entry.module = "ACCRUE"`，上下文键集与 main 相同；✦ 范围数仍为 76 | 解读范围单测 |
| AC10 | GUI 慢测：从导航“摊销计划”进入，全键盘切到“应计与冲回”页签 → 新建（先故意不选类型看到 `kind` 错误）→ 预览 → 确认 → 明细；再建一笔 M+1 未开放的看到 `period_closed`；中英、红绿主题；1440 与 390 px；≤ 60 s | 新增 `infra/test/http/accruals-gui.slow.test.ts` |
| AC11 | 教学模式开显示“两期影响”表与说明，关不显示 | 组件测试 |
| AC12 | 摊销计划页签的既有测试不改即通过；`git diff --stat origin/main -- packages/web/src/app/navigation.ts packages/web/src/app/routes.ts packages/web/src/app/lazy-pages.ts packages/web/src/ui/labels.ts` 为空 | 命令输出与 CI |
| AC13 | 新测试文件都有分片权重 | `node scripts/ci.ts weights-check` |
| AC14 | bundle 按下文预算 | `bundle-measure` 完整输出 |

规则 29（改变控件可用状态的操作）：切页签、选类型、预览成功 / 失败、确认；PR 按“操作 → 测试 `path:line`”对应。规则 30（有成立条件的句子）：“冲回日 YYYY-MM-DD”“下一期间未开放”从同一个日期派生函数取结果，各有一条反例；规则 33 调用点 PR 附 `git grep -n`。

## 性能考虑

- 确认：一个写事务内两次凭证提交与一行插入；§4 ④ 走 `(company_id, period, name)` 索引；不扫描既有凭证。列表 50 / 页，keyset 走 §6 索引。
- 不设新的耗时阈值；既有 Full / Bench 不应退化。新增测试文件按规则 37 设计 ≤ 10 s。

## 预期 bundle 增长

开工前在实际 base 上先跑一次 `bundle-measure`；实测超出即停下报 TL。

| 首屏 | 路由 `src/DeferralSchedules.tsx` | 新懒加载块（应计子树） | 面板与共享块 |
| --- | --- | --- | --- |
| **±0**（不改导航、路由表、懒加载入口与 `ui/labels.ts`；现余量 873 B 低于 D1076 ④ 的 1,024 B，任何首屏增长都先报 TL） | ≤ +600 B（页签两项、中英标签、懒加载入口） | ≤ 10,240 B（FG32-A 自身代码约 10.6 KB 且更复杂，本项列表 / 表单 / 明细更少） | ±0 |

新块与路由在 `bundle-measure` 上分别以 `--chunk` / `--route` 给出预算；若工具无法为新块命名预算，停下报 TL，不放宽首屏。

## 可读性

- 结构：日期派生与校验 `core/src/application/accrual-validate.ts`；确认服务 `accrual-posting.ts`；仓储 `infra/src/storage/accruals.ts`；HTTP `infra/src/http/accruals.ts`；页面 `web/src/deferral/accruals/`。
- 新文件 ≤ 250 行，函数 ≤ 80 行，嵌套 ≤ 3 层。

## 设计阶段质量项

- **UI**（applicable）：§9；沿用 FG32-A 的预览与确认布局；空 / 加载 / 错误 / 禁用四态；1440 与 390 px；全键盘；中英；红绿主题；教学开关。
- **功能边界**（applicable）：core 纯函数（日期派生、校验）→ application 服务（仓储、`JournalService`）→ HTTP → 页面。总账只经 ACCRUE adapter 写入。
- **性能计划**（applicable）：见“性能考虑”与“预期 bundle 增长”。

## 证据要求

- PR 正文：迁移测试、`schema_migrations` 前后最高版本（38 → 39）、038 快照还原演练（临时目录 `backup` / `restore`）、vitest 汇总与各新文件耗时、`bundle-measure` 完整输出、`weights-check` 输出、断言 → `file:line` 表、规则 29 / 30 / 33 对照、§4 实现前提 (a)(b) 的验证结果。
- 用例日期：PR 正文贴 `fg32b-verify.py` 原样输出（脚本附在本任务书 PR 正文）。
- 独立 QA 在合并前于候选 head 上验收：AC4–AC8、AC10。
- 迁移线不与 Demo 窗口并行（D480）。

## 冲突域

- **迁移**：039 是 S66 唯一迁移；派发时 main 上不得有其他在途迁移。
- **专属文件**：`core/src/contracts/accrual*.ts`、`core/src/application/accrual-*.ts`；`infra/src/http/accruals.ts`、`infra/src/storage/accruals.ts`；039 迁移；`web/src/deferral/accruals/`；上列新测试与 `test/support/accrual-seed.ts`。
- **共享文件**（只追加；前一项合并后 rebase 并重新 grep）：`posting-adapters.ts`（`DEFER` 行之后）；`migrations.ts`；`infra/src/http/index.ts`（路由登记，紧随 `registerDeferralScheduleRoutes`，`:42,222`）；`infra/src/storage/master-data.ts`（仓储组装，`:48` 附近）；`web/src/DeferralSchedules.tsx`（只加页签与子路由）；`packages/core/package.json` exports、`package-exports.test.ts`、`scripts/check-boundaries-data.mjs` 的 `applicationContracts`（`deferral-schedule` 条目之后，`:178,297`）；`scripts/test-shard-weights.json`。
- **不碰**：导航、路由表、懒加载入口、`ui/labels.ts`（首屏 ±0）；✦ 范围目录与 `docs/user/ai.md`；FG32-A 的服务、迁移 038 与测试；既有迁移 001–038；凭证规划器与更正链逻辑（只登记 adapter；§4 实现前提不成立时停下报 PO 与 TL）。

## 决定

| 决定 | 内容 | 类别 | 依据 |
| --- | --- | --- | --- |
| D1208 | FG32-B 设计：<br>① 单笔应计，`kind` 为 expense / revenue，必填无默认；`basis` 依据说明必填，作为应计的“来源”；<br>② 一次确认在同一写事务内提交 M 月末的计提凭证 A，并经 ACCRUE adapter 的更正链 `reverse` A 生成 M+1 月 1 日的冲回凭证 R，任一步失败整体回滚；<br>③ “冲回无来源拒绝”由结构保证：无单独冲回接口、通用更正通道因模块不符被拒、迁移触发器拒绝没有 A → R `reverse` 边的记录；<br>④ M 或 M+1 不开放（含 M+1 未建立）返回 `period_closed` 并以 `field` 区分，不顺延（OQ-03）；同公司同期同名返回 `duplicate`，服务内检查而非 UNIQUE，给以后的撤销切片留余地；检查次序为重放 → 校验 → 期间 → 重复 → 指纹；<br>⑤ 新 adapter `ACCRUE: []`；迁移 039 新增不可变表 `accruals`，本项唯一迁移；<br>⑥ 不新增导航项与 ✦ 范围，在 `/deferral-schedules/*` 内加“应计与冲回”页签与懒加载子树；教学模式显示“两期影响”；<br>⑦ 首屏 ±0，路由 ≤ +600 B，新块 ≤ 10,240 B，其余 ±0；<br>⑧ 实现前提（同事务两次提交、更正链冲销可跨月取日期）开工先验证，不成立即停下，不改凭证规划器 | 设计（PO 提议，TL 授权决定号） | 本文；FR-132；OQ-03；OQ-08；D1049；D1197 |
