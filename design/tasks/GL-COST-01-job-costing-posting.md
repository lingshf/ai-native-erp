# GL-COST-01 分批法成本结转过账（运行表、过账预览、过账与冲销 + ✦，S49）

- Sprint：[S49](S49.md) 第 ① 项（D1040）。方向见 S49 D1043（TL 已确认），本文 D1049 细化；并行规则见 D1041，首屏额度见 S49 D1050（TL 已批准）。
- 基线：main `5d605c5`（FAMA-31 / FAMA-32 任务书 #789 已合并，FAMA-31 / 32 尚未实现）。
- 派发条件：v0.35.0 Demo 窗口结束（D480），且本任务书合并。S49 唯一迁移项，**乙线独占迁移**；其他在岗项发现需要迁移即停下报 PO 与 TL（D1041）。
- 迁移：**要**（036）。实现时 main 上最新迁移须仍为 `035-open-item-month-balances.sql`；若已有别的 036，停下报 TL。
- 独立 QA：**需要**（新页面、迁移、过账通道新增 adapter）。R3：需要。

## 来由

MA-15（FAMA-29，D1031）让学员在 `/management/job-costing` 上算出在产品、产成品、销售成本与制造费用差额，但那是一张“不读账、不生成凭证”的教学页：数字算出来了，总账里却没有。成本会计教学的下一步是“这些数怎样进账”：

借：生产成本 / 在产品、库存商品 / 产成品、主营业务成本；
贷：原材料、应付职工薪酬、制造费用。

S49 D1040 把分批法的账簿接入从“以后再做”中提出。分步法、作业成本法的账簿接入仍在“以后再做”，但本项的运行表按来源类型设计，接入它们时不再加迁移（D1043 ③）。

## 现状（main `5d605c5`）

- **分批法计算**：
  - 契约 `core/src/contracts/job-costing.ts`：输入 `JobCostingInputs`，含三个整体字段与 1–5 个批次；`calculateJobCosting` 返回 `JobCostingFigures` 或 `{ status: "invalid", issues }`；字段规则见 `jobCostingFieldIssue`，金额 0–999,999,999.99，预算工时 ≥ 0.01，件数 1–1,000,000,000。
  - 精确层 `job-costing-calc.ts`：每批已分配制造费用先舍入到分（第 78 行），其余数都是分的整数和。因此恒有：在产品 + 产成品 + 销售成本 = 直接材料 + 直接人工 + 已分配制造费用（第 103 行注释），且调整后销售成本 = 销售成本 + 差额（第 135 行）。
  - 教学样例 `core/src/textbook/ma15-job-costing.ts`：费率 30；在产品 42,000、产成品 40,500、销售成本 100,000；实际制造费用 63,500，少分配 2,000，调整后销售成本 102,000；直接材料合计 80,000，直接人工合计 41,000，已分配合计 61,500。
- **过账通道**：
  - `core/src/application/posting-adapters.ts` 登记 TRADE / LEGACY / TAX / FX，注释要求“在此登记，绝不来自请求数据”。
  - `JournalService.adapter(module)`（`application/journals.ts` 第 101 行）提供 `preview` / `confirm` / `plan`。外币重估在自己的写事务内用 `plan`（`fx-revaluation-plan.ts` 第 74–76 行）。
  - `journal-plan-lines.ts` 第 33 行拒绝 adapter 的 `controlModules` 不含的控制科目行。
  - `adapterPeriodModules`（`journals.ts` 第 24 行）只给 TRADE / TAX / FX 加子账期间模块。
- **更正链**：
  - `domain/journal-plan-corrections.ts` 第 34 行要求原凭证 `module` 等于更正 adapter 的 `module`。因此手工凭证页不能冲销 adapter 凭证，只能经同一 adapter。
  - `reverse` 生成 `role: "reversal"` 的一张凭证，由 `mirroredLines` 借贷互换，金额非负。
- **科目**：`contracts/master-data.ts` 第 33–66 行。
  - `category` 取 ASSET / LIABILITY / EQUITY / REVENUE / EXPENSE。
  - `reportGroup` 有 17 个取值，其中含 inventory、payables、otherLiabilities、costOfSales、operatingExpense。
  - 另有 `normalSide`、`purpose`（general / control / clearing / suspense）、`controlModule`、`active` 字段。
  - 公司币种 `scale` 为 0–4（第 23 行）。
- **模块代码**：凭证 `module` 用公司代码字符集 `/^[A-Z0-9][A-Z0-9_.:-]{0,59}$/`（`master-data.ts` 第 4 行）。D1043 写的 `jobCosting` 含小写字母，不能用。
- **金额上限**：`journal-plan-lines.ts` 第 63 行、`journal-plan-context.ts` 第 94 行，以 `Number.MAX_SAFE_INTEGER` 分为上限。
- **迁移先例**：
  - `infra/migrations/sqlite/028-fx-revaluation.sql`：run / lines / journals 三表，`RAISE(ABORT)` 禁止 UPDATE / DELETE。
  - 测试 `infra/test/fx-revaluation-migration.test.ts`。最新迁移 035。
- **页面先例**：
  - HTTP `infra/src/http/fx-revaluation.ts`，基址 `/api/v1/companies/:company/fx-revaluations`。
  - Web `web/src/FxRevaluations.tsx`、`web/src/fx-revaluation/`。
  - 凭证 `sourceRef` 形如 `FX:<runId>:<n>`（`fx-revaluation-plan.ts` 第 82 行）。
- **侧栏与路由**：侧栏“总账与结账”组（`web/src/app/navigation.ts`）在 main 上最后一项为 `/equity-method`（第 67 行）。路由在 `web/src/app/routes.ts` 第 50 行，懒加载在 `lazy-pages.ts` 第 113 行。FAMA-31 / 32 合并后还会追加，实现时 rebase 后重新 grep。
- **解读范围**：`core/src/contracts/ai-interpret.ts` 有 39 个范围（`kind: z.literal(` 计数）。其中 `journalEntry`（第 85 行）的上下文含 `entry.module`（`ai-interpret-scopes/journal-entry.ts` 第 134 行）。

## 设计（D1049）

### 1. 页面与流程

- 新页面 **成本结转过账 / Cost postings**：
  - 路由 `/costing-postings`，详情 `/costing-postings/:runId`；
  - 侧栏放“总账与结账”组末尾，标签键 `shell.costingPostings`；
  - 懒加载，不进首屏 chunk。
- 列表页：按记账日期倒序、同日按 `run_id` 倒序（§5 读取），列出来源类型、批次号、期间、记账日期、凭证号、状态（已过账 / 已冲销）。
- 新建过账，表单分四块：
  1. **来源**：来源类型（本项只有“分批法”一项，固定显示，不可选）；批次号 `sourceRef`，1–40 个字符，用公司代码字符集；记账日期。
  2. **分批法输入**：与 MA-15 相同的字段与字段规则。复用 `calculateJobCosting` 与 MA-15 的错误文案键，不复制规则。
  3. **科目**：六个科目选择框——在产品、产成品、销售成本、原材料、直接人工（应付职工薪酬或人工结转科目）、制造费用。
  4. **预览**：分批法结果摘要，加凭证行表（角色、科目、借、贷）。预览旁有 ✦。
- 按钮：“预览”“过账”。过账前须有与当前输入一致的预览（指纹，见 §5）；输入改动后清空预览。
- 详情页：
  - 显示运行的输入、科目、凭证行与关联凭证，含过账凭证，以及冲销后的冲销凭证；
  - 凭证号链接到既有凭证详情；
  - “冲销”按钮：选冲销记账日期，先预览，再确认。
- 不改 `/management/job-costing` 计算器页（D1043 ①）。
- 教学模式开时：
  - 凭证行旁显示每行的来由，如“在产品 = 仍在生产的批次的成本合计”；
  - 差额行说明多分配 / 少分配怎样转入销售成本。
  - 关闭教学模式后不显示。

### 2. 凭证行（唯一规则）

记 F 为 `calculateJobCosting(inputs)` 的结果，全部为分。一次运行生成一张凭证。行按下表固定顺序排列，金额为 0 的行不生成：

| 序 | 角色 `role` | 科目 | 金额 | 方向 |
| --- | --- | --- | --- | --- |
| 1 | `workInProcess` | 在产品 | F.workInProcess | 借 |
| 2 | `finishedGoods` | 产成品 | F.finishedGoods | 借 |
| 3 | `costOfGoodsSold` | 销售成本 | F.adjustedCostOfGoodsSold | 正数为借，负数取绝对值为贷 |
| 4 | `rawMaterials` | 原材料 | F.totals.directMaterials | 贷 |
| 5 | `labour` | 直接人工 | F.totals.directLabour | 贷 |
| 6 | `overhead` | 制造费用 | F.actualOverhead | 贷 |

- **平衡**：
  - 借（1+2+3）= 直接材料 + 直接人工 + 已分配制造费用 + 差额 = 直接材料 + 直接人工 + 实际制造费用 = 贷（4+5+6）。
  - 由 calc 层“各批先舍入到分”保证恒等，无分币差，不设倒挤行。
- **符号**：
  - 只有第 3 行可能为负。多分配且销售成本小于差额时出现，例如本期无销售，见用例 2。
  - 其余五项依字段规则均 ≥ 0。
- **差额不单列行**：差额并入第 3 行。预览与详情在第 3 行下以说明文字列出“销售成本 x，加 / 减 制造费用少 / 多分配 y”。这样同一科目不在一张凭证里同时出现借与贷。
- **拒绝**：
  - 六行全为 0 时拒绝，返回 `nothing_to_post`（用例 4）。
  - 任一行或借方合计超过 `Number.MAX_SAFE_INTEGER` 分时，返回 `amount_too_large`，带超限角色列表（用例 5）。在规划凭证之前判定。
- **币种**：公司币种 `scale` 不是 2 时拒绝，返回 `currency_scale`。分批法字段是两位小数，不做换算。
- **其他**：凭证 `kind` 为 `normal`，`memo` 为“分批法成本结转 <批次号>”。

### 2a. 与既有规划器的对齐（不改规划器）

本项把 §2 的行作为 `JournalInputLine` 交给 `adapter("JOBCOST").plan`，草稿不带表头维度、行不带手填维度。既有规划器 `journal-plan-lines.ts` 仍会做三件事，本项逐一约定：

- **`manualAllowed`**：第 34 行对非控制科目要求 `manualAllowed`，即使经 adapter 也一样。§3 因此把 `manualAllowed = true` 列为六个科目的必备条件，不满足时在规划之前返回 `account_manual`，落到对应科目框。
- **规则派生的维度**：`resolveLine` 可能按维度目录的科目默认 / 派生规则给行填维度。这些维度不改科目与金额，**接受**：
  - 预览每行显示规划后的维度；
  - 行快照存 `dimensions_json`，与凭证行逐行相同（§6）；
  - 场景测试逐行核对快照与凭证行的科目、借、贷、维度。
- **平衡行**：`appendBalancingLines`（第 67 行起）在平衡维度分组净额不为零时追加 `role: "balance"` 行，这会超出六行约定。本项**不接受**：
  - 预览与确认在规划后都做一致性检查：凭证恰为一张；每行 `role` 为 `business`；行数与 §2 非零行数相同；逐行科目、借、贷与 §2 相同。
  - 任一不符就返回 `invalid`，issue 为 `plan_mismatch`，并附原因：`balance`（出现平衡行）、`journals`（多于一张）或 `lines`（其他不符）。
  - 页面提示“当前维度平衡规则会为本凭证追加平衡行，请调整维度规则或科目后再过账”。
  - 规划器自身的错误（期间未开、维度必填等）原样返回。

### 3. 科目校验（服务端，D1043 ②）

六个科目须两两不同，且每个都满足以下全部条件：存在、`active`、`manualAllowed`、`controlModule` 为 null、`contraOf` 为 null。各角色另有要求：

| 角色 | `category` | `reportGroup` | `normalSide` | `purpose` |
| --- | --- | --- | --- | --- |
| 在产品、产成品、原材料 | ASSET | inventory | DEBIT | general |
| 销售成本 | EXPENSE | costOfSales | DEBIT | general |
| 直接人工 | LIABILITY | payables 或 otherLiabilities | CREDIT | general 或 clearing |
| 制造费用 | ASSET 或 EXPENSE | inventory（ASSET 时）；costOfSales 或 operatingExpense（EXPENSE 时） | DEBIT | general 或 clearing |

- 错误码按字段返回：`account_missing`、`account_inactive`、`account_manual`（`manualAllowed` 为 false，§2a）、`account_control`（含 `controlModule` 非 null 或 purpose 为 control）、`account_kind`（类别、报表组、方向、用途、备抵不符）、`account_duplicate`。
- 控制科目一律拒绝，例如 FA-2 的 1310 库存商品是 INVENTORY 控制科目（`textbook/fa2-merchandising.ts` 第 62 行）。原因是本项不更新存货子账；产成品与物料子账的联动不在范围。
- adapter 再兜一层：登记 `JOBCOST: []`，没有控制模块，所以规划器也拒绝任何控制科目行。

### 4. 模块与 adapter（D1049 细化 D1043 ④）

- 凭证 `module = "JOBCOST"`，不用 D1043 写的 `jobCosting`。
  - 原因：`module` 用公司代码字符集，只允许大写字母、数字与 `_.:-`。
  - 其余语义不变；`journalEntry` ✦ 上下文中 `entry.module = "JOBCOST"`。
- `posting-adapters.ts` 追加 `JOBCOST: Object.freeze([] as const)`；`adapterPeriodModules` 不加项。
  - 只受总账期间开关约束，不受交易 / 税务子账期间约束，因为它不写这些子账。
  - 记账日期所在总账期间未开或已关时，规划器原有的错误原样返回。
- 凭证 `sourceRef`：过账为 `JOBCOST:<runId>:posting`，冲销为 `JOBCOST:<runId>:reversal`，与 FX 的写法一致。
- 双向可查（FR-C07）：
  - 运行 → 凭证：详情页的凭证链接；
  - 凭证 → 运行：凭证详情的 `sourceRef` 含 runId，`/costing-postings/<runId>` 可直接打开。
- 手工凭证页不能更正 JOBCOST 凭证：更正链要求 module 相同，这是既有行为，本项不改。

### 5. 过账、幂等与冲销

所有写入都在一个写事务内完成：运行行、凭证行快照、凭证与更正边、关联行。任何一步失败全部回滚。

**两种标识，分开用：**

- **命令标识**（稳定，用于幂等）：只覆盖请求本身，不含任何可变的账簿状态。
  - 正向 `commandKey = hash("costing-posting-command-v1", sourceType, sourceRef, accountingDate, 规范化输入, 角色→科目代码)`，存在 `costing_posting_runs.command_key`。
  - 冲销 `reversalKey = hash("costing-reversal-command-v1", runId, accountingDate)`，存在 `costing_posting_journals.command_key`（`role = 'reversal'` 行）；`posting` 行存正向的 `commandKey`。
  - 规范化输入：金额去掉前导零与末尾零、补到两位小数；件数为整数文本；批次顺序保持；键按固定顺序。
- **规划标识**（确定性派生，跨请求稳定）：`JournalService` 的规划指纹（`journals.ts` 第 231–246 行）原样哈希草稿表头，其中含 `draft.id` 与 `sourceRef`；第 330 行又把 `draft.id` 用作首张凭证的 id。若像 FX 那样每次请求用 `tools.id()` 生成新值，同一输入的预览与确认指纹必然不同，会误报 `stale`。本项规定：
  - 所有标识都由服务端从命令标识派生，不用 `tools.id()`，也不接受客户端回传：
    - `runId = v4shape(hash("costing-run-id-v1", company, commandKey))`；
    - 过账草稿 `draft.id = v4shape(hash("costing-journal-id-v1", company, commandKey, "posting"))`，`sourceRef = JOBCOST:<runId>:posting`；
    - 冲销草稿 `draft.id = v4shape(hash("costing-journal-id-v1", company, reversalKey, "reversal"))`，`sourceRef = JOBCOST:<runId>:reversal`；
    - `JournalService.commit` 的回执键分两个：
      - `postingReceiptKey = v4shape(hash("costing-receipt-key-v1", company, commandKey, "posting"))`；
      - `reversalReceiptKey = v4shape(hash("costing-receipt-key-v1", company, reversalKey, "reversal"))`。
    - 本项的任何写入都不得把裸 `commandKey` 或 `reversalKey` 当回执键。`receipts.idempotency_key` 全库唯一（004 迁移 `receipts_idempotency`），所以必须含公司与角色，不能直接用 64 位的 `commandKey`。
  - `v4shape` 必须满足真实合同：凭证草稿校验 `checkedJournalDraft`（`domain/journals.ts` 第 162 行）只接受 `^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$`；凭证 HTTP 合同 `contracts/journals.ts` 第 4 行、报表 `entryId` 等都用 `z.uuidv4()`。因此：
    - 取哈希前 32 个小写十六进制字符，排成 8-4-4-4-12；
    - 第 13 个字符置为 `4`；第 17 个字符取 `8 + (原值 mod 4)`，即落在 `8`、`9`、`a`、`b`；
    - 结果是“形状为 v4、内容由名称派生”的 id，可通过上述正则与 `z.uuidv4()`。
  - 单张凭证：`journals.ts` 第 330 行只有首张凭证用 `draft.id`，后续凭证用 `tools.id()`；本项由 §2a 保证恰为一张凭证，所以凭证 id 全部确定。
  - 草稿其余表头也固定：`revision = 0`；`memo` 按 §2；`headerDimensions` 为空；`date` 取请求的记账日期。
  - 这样同一请求在预览与确认时得到逐字节相同的草稿，规划指纹只随账簿状态（科目版本、期间、配置戳、目录、更正链）变化。
  - 不采用“预览生成、确认回传”：那会让客户端可伪造凭证 id。也不采用“改指纹排除易变字段”：那要改 `journals.ts`，越出“不改规划器”的边界。
  - 唯一性：派生 id 取 SHA-256 前 122 位，命令标识不同时 id 相同的概率可忽略，但不是数学上的保证；同一命令被唯一键与“先读已提交事实”拦截，不会二次写入。万一撞上已存在的行，由下述检查兜底，不靠哈希本身。若写入前检查发现或写入时违反以下任一唯一约束：凭证主键 `journal_entries(company_id,id)`、回执唯一索引 `receipts_idempotency` 与 `receipts_journal_company`、运行表主键，则写事务整体回滚，返回 500 `id_collision`，不重试。
- **预览指纹**（易变，用于防陈旧）：`fingerprint = hash("costing-posting-preview-v1", commandKey 或 reversalKey, 规划结果指纹)`。规划结果指纹取 `journals.ts` 第 231 行的指纹，它覆盖科目版本、期间、配置戳与凭证规划。只在**没有历史记录**时使用。

- **预览**：`POST /api/v1/companies/:company/costing-postings/preview`。
  - 请求体：`{ sourceType: "jobCosting", sourceRef, accountingDate, inputs, accounts: { workInProcess, finishedGoods, costOfGoodsSold, rawMaterials, labour, overhead } }`。
  - 返回 `{ status: "ok", figures, lines, fingerprint }` 或 `{ status: "invalid", issues }`。
  - `figures` 为 D1031 的结果 JSON；`lines` 每行为 `{ role, account, name, category, reportGroup, debit, credit, dimensions }`。
  - 同键已过账时，预览仍照常计算，但另返回 `existing: { runId, sameCommand }`，页面据此提示“已过账”。
- **过账**：`POST .../costing-postings`，请求体为预览请求体加 `fingerprint`。在一个写事务内按以下顺序处理：
  1. 校验请求形状并计算 `commandKey`。不读账簿状态，所以期间关闭或科目改动都不影响这一步。
  2. 按唯一键“公司 + 来源类型 + 批次号 + 期间”读已提交的运行（期间取记账日期前 7 位）：
     - 存在且 `command_key` 相同：返回原运行与过账凭证，200。不再核对指纹，也不重新规划；即使期间已关、科目已停用也照样返回。
     - 存在但 `command_key` 不同：返回 409 `already_posted`，带已存在的 runId。
  3. 不存在时，重新规划并计算指纹，与请求的 `fingerprint` 不等则返回 409 `stale`。
  4. 用 `JournalService.commit(repo, plan, key)` 写入凭证、回执与审计（同 `fx-revaluation.ts` 第 158 行），`key` 取 `postingReceiptKey`。然后写运行行、行快照与 `posting` 关联行，返回 201 `{ runId, journalId }`。
- **冲销**：`POST .../costing-postings/:runId/reversal/preview` 与 `POST .../costing-postings/:runId/reversal`。
  - 请求体 `{ accountingDate }`，确认时加 `fingerprint`。确认在一个写事务内按以下顺序处理：
    1. 计算 `reversalKey`，读该运行的 `reversal` 关联行：
       - 存在且 `command_key` 相同：返回原冲销凭证，200。不再规划，因为更正链已拒绝对有更正边的原凭证再次规划。
       - 存在但 `command_key` 不同：返回 409 `already_reversed`。
    2. 不存在时，经 `adapter("JOBCOST").plan` 以 `operation: "reverse"`、`originalId = 过账凭证` 规划，核对指纹，不等时返回 409 `stale`。
    3. 用 `JournalService.commit(repo, plan, reversalReceiptKey)` 写入。它经 `writeEntries` 调用 `insertJournalCorrection`（`journals.ts` 第 350–351 行），持久化更正边。然后插入 `reversal` 关联行；运行行与原关联不动。
  - 冲销预览：运行已冲销时返回 `existing: { journalId, sameCommand }`，不再规划。
- **“红字凭证”的落地方式**：本条属 D1049，细化 D1043 ④ 与 TL 补充。
  - 本系统凭证金额非负，冲销沿用既有更正链 `reverse`，生成借贷互换的冲销凭证（`role: "reversal"`），不引入负金额行。
  - 运行记录与关联都不删除。
- **冲销后重新过账**：同一批次同一期间不能再过账，唯一键保持。须用新的批次号，例如 `JC-2026-11-R1`。页面在已冲销运行的详情中提示这一点。
- **读取**：
  - `GET .../costing-postings` 按 `accounting_date DESC, run_id DESC` 排序，每页 50。
  - 游标为上一页末行 `(accounting_date, run_id)` 的不透明编码，下一页条件为 `(accounting_date, run_id) < (?, ?)`。复合键唯一，同日多于 50 条也不漏不重。
  - `GET .../costing-postings/:runId`。

### 6. 迁移 036（D1043 ③）

`infra/migrations/sqlite/036-costing-postings.sql`，只追加，无回填：

```sql
CREATE TABLE costing_posting_runs (
  company_id TEXT NOT NULL, run_id TEXT NOT NULL,
  source_type TEXT NOT NULL CHECK(source_type IN ('jobCosting','processCosting','activityCosting')),
  source_ref TEXT NOT NULL CHECK(length(source_ref) BETWEEN 1 AND 40),
  period TEXT NOT NULL CHECK(length(period)=7),
  accounting_date TEXT NOT NULL CHECK(length(accounting_date)=10 AND substr(accounting_date,1,7)=period),
  inputs_json TEXT NOT NULL,
  accounts_json TEXT NOT NULL,
  command_key TEXT NOT NULL CHECK(length(command_key)=64),
  recorded_at TEXT NOT NULL,
  PRIMARY KEY(company_id,run_id),
  UNIQUE(company_id,source_type,source_ref,period),
  FOREIGN KEY(company_id) REFERENCES ledger_companies(company_id)
);
CREATE TABLE costing_posting_lines (
  company_id TEXT NOT NULL, run_id TEXT NOT NULL, line_no INTEGER NOT NULL CHECK(line_no>=1),
  role TEXT NOT NULL CHECK(length(role) BETWEEN 1 AND 40),
  account TEXT NOT NULL,
  debit_minor INTEGER NOT NULL CHECK(debit_minor>=0),
  credit_minor INTEGER NOT NULL CHECK(credit_minor>=0),
  dimensions_json TEXT NOT NULL,
  CHECK((debit_minor=0) <> (credit_minor=0)),
  PRIMARY KEY(company_id,run_id,line_no),
  FOREIGN KEY(company_id,run_id) REFERENCES costing_posting_runs(company_id,run_id)
) WITHOUT ROWID;
CREATE TABLE costing_posting_journals (
  company_id TEXT NOT NULL, run_id TEXT NOT NULL, journal_id TEXT NOT NULL,
  role TEXT NOT NULL CHECK(role IN ('posting','reversal')),
  command_key TEXT NOT NULL CHECK(length(command_key)=64),
  PRIMARY KEY(company_id,run_id,role),
  UNIQUE(company_id,journal_id),
  FOREIGN KEY(company_id,run_id) REFERENCES costing_posting_runs(company_id,run_id),
  FOREIGN KEY(company_id,journal_id) REFERENCES journal_entries(company_id,id)
) WITHOUT ROWID;
CREATE INDEX costing_posting_runs_date ON costing_posting_runs(company_id,accounting_date DESC,run_id DESC);
-- 六个 BEFORE UPDATE / BEFORE DELETE 触发器，RAISE(ABORT,'immutable costing posting')，同 028。
```

- **通用性**：
  - `role` 不设枚举 CHECK，由应用按来源类型校验。本项只接受 §2 的六个角色。
  - 方法专属输入存 `inputs_json`，即规范化后的 MA-15 输入；`accounts_json` 存角色到科目代码的映射。
  - 以后接分步法、作业成本法只加应用代码与角色，不加迁移（D1043 ③）。
- **行快照**：`costing_posting_lines` 是“成本子账”一侧，记录过账时的角色、科目、金额与规划后的维度，与过账凭证逐行相同（§2a）。场景测试用它与总账核对（§8）。
- **回滚说明**：写在 036 文件头注释与 PR 正文。
  - 本仓迁移只向前，没有逆向脚本。
  - 回滚做法：用升级前 `backup` 生成的 035 快照，配合旧版本程序 `restore`，流程见 infra README 的维护流程（D1043 ③）。
  - 036 只新增三张表，不改既有表。旧版本程序不认识 036 的库，因此不能“只删表”回滚。

### 7. AI（D1043 ⑤）

**① 过账预览 ✦**

- 新范围 `costingPosting`，以后其他来源类型共用这一范围，由 `sourceType` 区分。
- 请求：`{ kind: "costingPosting", inputs: <预览请求体> }`。服务端重算预览，`invalid` 时不调用模型，与既有范围一致。
- 上下文**精确键集**（D1051；AC8 对顶层与逐行键做全等断言）：
  - 顶层：`scope`、`teaching`、`language`、`currency`，与所有解读范围相同的公共字段；`sourceType`、`period`、`jobCount`，是 D1051 批准的三项非金额元数据；`amounts`；`lines`。
  - `amounts` 只含金额与差额方向：`directMaterials`、`directLabour`、`appliedOverhead`、`actualOverhead`、`overheadDifference`、`differenceEffect`、`workInProcess`、`finishedGoods`、`costOfGoodsSold`、`adjustedCostOfGoodsSold`。
  - `lines` 每行只含 `{ side, amount, category }`，其中 `category` 为科目的五类 `category`，即 D1043 ⑤ 所说的“各行科目类别”。行顺序同 §2。
  - 不发 `role`、`reportGroup` 与维度：D1051 规定白名单外的字段一律收窄。
- **不发送**：科目代码与名称、`reportGroup`、维度、公司 id 与名称、批次号、运行 id、凭证 id、逐批明细（状态、件数、单批金额）、记账日期（只发期间）。
- 演示回答写在 `infra/src/demo-ai-costing-posting.ts`。写法与长度表照 FAMA-30 任务书的 D990 段：中英各一，教学开 / 关各一，按 `differenceEffect` 三态分支。

**② 过账后凭证 ✦**

- 沿用既有 `journalEntry` 范围，**不加任何字段**；上下文 `entry.module = "JOBCOST"` 是既有字段的取值。
- 演示回答对 JOBCOST 增加一个分支，说明这是成本结转凭证。若既有演示回答按 module 分支，就照它的写法；否则只在通用回答中提及 module。

**共同只追加文件**：`ai-interpret.ts` 的范围联合、范围目录、演示回答登记、i18n 目录。规则同 D1027 / D1041；范围总数按合并顺序 +1，实现时 grep 当时的值写入 PR 正文。

### 8. 测试与端到端（D1043 ⑥，D1040）

- **核心单测** `core/test/costing-posting.test.ts`：
  - §2 的六行规则、§3 的科目校验、§5 的指纹；
  - 用例 1–5 的金额为手算常量（D841），不由被测代码生成；
  - 随机输入（≥ 2,000 组，不超限）：断言借 = 贷，第 3 行以外非负，零行不出现。
- **迁移测试** `infra/test/costing-posting-migration.test.ts`，照 `fx-revaluation-migration.test.ts`：
  - (a) 在 036 执行中途注入失败后，`schema_migrations` 最高版本仍为 035，既有表行数与内容不变，三张新表不存在；
  - (b) 035 库带既有凭证与主数据升级到 036 后，既有行逐表计数不变，新表为空；
  - (c) 三张新表各自 UPDATE 与 DELETE 都被 `immutable costing posting` 拒绝；
  - (d) 唯一键：同一“公司 + 来源类型 + 批次号 + 期间”第二次插入失败；
  - (e) `accounting_date` 与 `period` 不一致时插入失败。
- **HTTP 测试** `infra/test/http/costing-posting.test.ts`：
  - 预览 → 过账 → 同请求重试，200 同一 runId；
  - **丢响应重试**：首次过账提交后不读响应，然后关闭该期间、停用其中一个科目，再用同一请求（含旧指纹）重试，仍为 200 同一 runId 与 journalId，且没有新增凭证；
  - 不同请求（改一个金额或换一个科目）同键：409 `already_posted`；
  - **同输入不误报 stale**：同一请求预览两次，两次 `fingerprint` 相等；再用第二次的指纹确认，201，返回的 runId 与 journalId 等于按 §5 公式从 `commandKey` 派生的值；冲销同样做两次预览加一次确认；
  - **派生 id 符合既有合同**：过账与冲销的 journalId 都匹配 `domain/journals.ts` 第 162 行的正则并通过 `z.uuidv4()`；用既有凭证详情接口 `GET /api/v1/journals/:id`（`infra/src/http/journals.ts` 第 98 行） 读出两张凭证，200，`module = "JOBCOST"`，`sourceRef` 分别为 `JOBCOST:<runId>:posting` 与 `:reversal`；报表明细的 `entryId` 链接可读；
  - 两家公司提交逐字节相同的请求，各自 201，runId、journalId 与回执键都不同；在同一真实迁移库中两家的回执都写入成功，过账与冲销各覆盖一次；
  - `id_collision`：预先插入一条 `idempotency_key` 等于派生回执键的回执，再确认，返回 500 `id_collision`，运行表、关联表与凭证表都没有新增行；
  - 真正的 stale：无历史时，预览后修改某科目（版本变化）再确认，409 `stale`；
  - 冲销同请求重试：200 同一冲销凭证；在冲销后关闭冲销期间再重试，仍为 200；换记账日期再冲销：409 `already_reversed`；
  - 冲销后 `journalChain(过账凭证)` 恰有一条更正边，指向冲销凭证，直接断言仓储返回值；
  - 科目 `manualAllowed = false`：`account_manual`；
  - 平衡维度规则下 WIP 与销售成本的默认维度值不同，导致规划器追加平衡行：预览与确认都返回 `plan_mismatch`（`balance`），无凭证写入；
  - 科目带默认维度但不触发平衡行：过账成功，行快照 `dimensions_json` 与凭证行维度逐行相等；
  - 分页：同一记账日期插入 51 条运行，两页合计 51 条、runId 无重复、全集相等，翻页条件走复合游标；
  - 关闭期间被拒；控制科目被拒；`nothing_to_post`、`amount_too_large`、`currency_scale`；
  - 手工凭证页对 JOBCOST 凭证的更正被拒（既有 module 检查）。
- **场景测试** `infra/test/scenarios/ma15-job-costing-posting.test.ts`：在教学账套里用 MA-15 输入与六个通用科目过账，然后断言：
  - 运行行快照与过账凭证逐行相等（科目、借、贷、维度），按科目汇总 = 总账该凭证按科目的借贷发生额；
  - 试算平衡借贷相等；
  - 冲销后六个科目在两张凭证上的净发生额为 0，运行行快照不变。
- **GUI 慢测** `infra/test/http/costing-posting-gui.slow.test.ts`：真实浏览器只用键盘完成以下流程，满足 PANEL-01 统一判据：
  1. 从侧栏进入 → 新建 → 填 MA-15 输入与科目 → 预览；
  2. 打开 ✦ 面板并关闭；
  3. 过账 → 从详情打开凭证 → 凭证 ✦；
  4. 返回详情 → 冲销预览 → 确认 → 状态显示“已冲销”。
  - 中英各一遍，红绿主题各一遍，可拆两个用例；上限 60 s。
- 每个新测试文件在 `scripts/test-shard-weights.json` 登记权重，用 `node scripts/ci.ts weights-check` 核对。

### 9. 用例（手算常量）

六个科目以 W、G、C、R、L、O 记。

1. **MA-15 原样**：直接材料 80,000、直接人工 41,000、已分配 61,500、实际 63,500，少分配 2,000。
   - 借 W 42,000.00；借 G 40,500.00；借 C 102,000.00（销售成本 100,000.00 加少分配 2,000.00）。
   - 贷 R 80,000.00；贷 L 41,000.00；贷 O 63,500.00。
   - 借贷各 184,500.00。
2. **多分配、本期无销售**：预算制造费用 1,000.00，预算工时 100.00，费率 10。实际制造费用 240.00。
   - J1：在产，1 件，直接材料 100.00，直接人工 50.00，10.00 小时 → 已分配 100.00，成本 250.00。
   - J2：完工，2 件，直接材料 200.00，直接人工 100.00，20.00 小时 → 已分配 200.00，成本 500.00。
   - 已分配 300.00，差额 −60.00，多分配；调整后销售成本 −60.00。
   - 借 W 250.00；借 G 500.00。
   - 贷 C 60.00；贷 R 300.00；贷 L 150.00；贷 O 240.00。
   - 借贷各 750.00。
3. **无差额**：MA-15 输入，实际制造费用改为 61,500.00。
   - 借 W 42,000.00、G 40,500.00、C 100,000.00。
   - 贷 R 80,000.00、L 41,000.00、O 61,500.00。
   - 借贷各 182,500.00。
4. **净额全为 0**：
   - (a) 一个已售批次，1 件，直接材料 0、直接人工 0、0 小时，实际制造费用 0：返回 `nothing_to_post`。
   - (b) 同一批次改为 1.00 小时，预算同用例 2（费率 10），实际制造费用 0：已分配 10.00，销售成本 10.00，差额 −10.00，调整后销售成本 0。六行全为 0，同样返回 `nothing_to_post`。
5. **超限**：预算制造费用 999,999,999.99，预算工时 0.01；一个在产批次，1 件，直接材料 0、直接人工 0、10,000.00 小时；实际制造费用 0。
   - 已分配 999,999,999,990,000.00，即 99,999,999,999,000,000 分 > 9,007,199,254,740,991。
   - 返回 `amount_too_large`，角色为 `["workInProcess","costOfGoodsSold"]`。
   - 销售成本行为贷 999,999,999,990,000.00，同样超限。
   - MA-15 计算器页对同一输入照常显示，不受影响。

## 冲突域

- **专属文件**（随时可改）：
  - `core/src/contracts/costing-posting*.ts`、`core/src/application/costing-posting*.ts`；
  - `infra/src/http/costing-posting.ts`、`infra/src/demo-ai-costing-posting.ts`；
  - 036 迁移与其仓储；`web/src/CostingPostings.tsx`、`web/src/costing-posting/`；
  - 上列测试文件。
- **共享文件**：
  - `posting-adapters.ts`（追加一行）；
  - `navigation.ts`、`routes.ts`、`lazy-pages.ts`；
  - i18n 目录、`ai-interpret.ts` 与范围目录、演示回答登记、迁移清单（若有）、`scripts/test-shard-weights.json`。
  - 规则同 D1041：前一项合并后 rebase 并重新 grep；共同只追加文件只追加。
- **不碰**：
  - FA 共享面：教材目录、走查慢测、`demo-textbook.ts` 路由枚举；
  - `web/src/management/JobCosting.tsx`；
  - 既有迁移文件；
  - 凭证规划与更正链的逻辑。只登记 adapter，不改规划器；若需改规划器，停下报 PO 与 TL。

## 验收标准

| AC | 内容 | 核验 |
| --- | --- | --- |
| AC1 | §2 六行规则与用例 1–5 的手算常量全部成立，随机输入借 = 贷 | 核心单测；`grep -n "184500.00\|750.00\|nothing_to_post\|amount_too_large" core/test/costing-posting.test.ts` |
| AC2 | §3 科目校验：六类错误码各有用例，控制科目（含 1310 型）与 `manualAllowed = false` 被拒；§2a 平衡行返回 `plan_mismatch`，预览与确认都拒绝；规则派生维度写入快照且与凭证逐行相等 | 核心单测与 HTTP 测试；`grep -n "account_manual\|account_control\|account_kind\|account_duplicate\|plan_mismatch" core/test/costing-posting.test.ts infra/test/http/costing-posting.test.ts` |
| AC3 | adapter `JOBCOST: []` 已登记，凭证 `module = "JOBCOST"`，`sourceRef` 形如 `JOBCOST:<runId>:posting` / `:reversal` | `grep -n "JOBCOST" core/src/application/posting-adapters.ts`；HTTP 测试断言 |
| AC4 | 036 迁移 (a)–(e) 五项测试通过；036 文件头有回滚说明 | `infra/test/costing-posting-migration.test.ts`；`grep -n "restore" infra/migrations/sqlite/036-costing-postings.sql` |
| AC5 | 幂等：先读已提交事实再核指纹。同请求重试（含丢响应后期间关闭、科目停用）返回同一 runId 且不新增凭证；不同请求返回 409 `already_posted`；同一输入两次预览指纹相等，且确认不误报 `stale`（runId、凭证 id 与回执键由公司加命令标识确定性派生为 v4 形 id，不用 `tools.id()`；既有凭证详情接口可读出两张凭证；两家公司相同请求不冲突）；无历史时的陈旧指纹返回 409 `stale`；同日 51 条运行复合游标翻页不漏不重 | HTTP 测试 |
| AC6 | 冲销经 `JournalService.commit` 写入，`journalChain(过账凭证)` 恰含一条指向冲销凭证的更正边；关联表追加 `reversal` 行，运行与原关联不变；同请求重试返回原冲销凭证，不同请求返回 409 `already_reversed` | HTTP 测试与场景测试 |
| AC7 | 场景测试：运行行快照按科目 = 总账发生额；冲销后净额为 0 | `infra/test/scenarios/ma15-job-costing-posting.test.ts` |
| AC8 | ✦ `costingPosting`：上下文顶层键、`amounts` 键与每行键分别与 §7 精确键集全等，不含科目代码 / 名称、`reportGroup`、维度、公司、批次号、运行与凭证 id、逐批明细；`invalid` 不调用模型；演示回答三态 × 中英 × 教学开关 | 解读范围单测对三层键集做全等断言（`toEqual` 键数组，不用 `toMatchObject`）；`grep -n "costingPosting" core/src/contracts/ai-interpret.ts` |
| AC9 | `journalEntry` ✦ 对 JOBCOST 凭证上下文 `entry.module = "JOBCOST"`，且 `journalEntry` 上下文键集与 main 相同 | 解读范围单测；`git diff origin/main -- packages/core/src/application/ai-interpret-scopes/journal-entry.ts` 为空 |
| AC10 | GUI 慢测按 §8 流程全键盘通过，中英、红绿主题都覆盖，≤ 60 s | `infra/test/http/costing-posting-gui.slow.test.ts` |
| AC11 | 教学模式开时显示行来由与差额说明，关时不显示 | GUI 慢测或组件测试 |
| AC12 | `/management/job-costing` 页面与 MA-15 走查不变 | `git diff --stat origin/main -- web/src/management/JobCosting.tsx` 为空；MA 走查慢测通过 |
| AC13 | 新测试文件都有分片权重 | `node scripts/ci.ts weights-check` |
| AC14 | 首屏与路由打包按 D1050 | bundle-measure 结果写入 PR 正文 |

## 性能考虑

- 预览与过账最多 5 个批次、6 行凭证，计算可忽略。
- 列表分页 50，按 `(accounting_date DESC, run_id DESC)` 复合游标，走同序的 `costing_posting_runs_date` 索引。
- 写事务只多三张表的几行插入，不扫描既有凭证。
- 不设新的性能阈值；既有 Full / Bench 不应退化。

## 预期 bundle 增长

- 新页面懒加载，自身 chunk 不计首屏。首屏增量只来自侧栏一项、路由一项、懒加载入口与 i18n 键。
- 额度按 S49 D1050（TL 已批准）：
  - 单项 ≤ +150 B，首屏绝对值上限 154,346 → **154,496 B**；
  - 第一次 bundle-measure 须在实际 base 上实测。实测值不等于推算、且差额不能由已合并的 D454 项解释时，停下报 TL。
- 其他路由与共享块应为 ±0。只来自静态共享 chunk 的增量按 D1036 ④ 举证；共用解读面板按 S49 首屏节 +400 B 单项额度。

## 可读性

- 凭证行表列顺序：角色、科目（代码 + 名称）、借、贷。第 3 行下用小字写差额说明。
- 错误显示在对应字段旁，沿用 MA-15 的字段文案；科目错误落在对应科目框。
- 中英双语全部走 i18n 键，不硬编码；数字按公司币种格式。
- 状态用文字加图标区分（已过账 / 已冲销），不只靠颜色，红绿主题下都可辨。

## R3 与迁移

- R3 需要：新增迁移、过账通道 adapter 与不可变表。
- 迁移 036 是 S49 唯一迁移，不与 Demo 窗口并行（D480、D1041）。
- 合并前在 PR 正文附四项：迁移测试结果、`schema_migrations` 前后最高版本、回滚说明、035 快照还原演练记录（在临时目录用 `backup` / `restore` 完整走一遍）。
- 独立 QA 在合并前于候选 head 上验收：AC4–AC7、AC10。

## 不在范围

- 分步法、作业成本法的账簿接入：运行表已能容纳，以后 Sprint 追加。
- 产成品 / 物料的存货子账联动：库存数量与 1310 型控制科目。
- 维度输入、多币种、`scale ≠ 2` 的公司。
- 从 MA-15 计算器页“一键过账”：计算器页保持只读（D1043 ①）。
- 冲销后同批次同期间重新过账：须换批次号，唯一键不放开。

## 决定

| 决定 | 内容 | 类别 | 依据 |
| --- | --- | --- | --- |
| D1049 | GL-COST-01 设计（细化 D1043）：<br>① 新页面 `/costing-postings`，计算器页不改；<br>② 一张凭证六行（在产品、产成品、调整后销售成本、原材料、直接人工、实际制造费用）按固定顺序，零行不生成；差额并入销售成本行，负数转贷方；由 calc 层逐批舍入保证借贷恒等，无倒挤行；全零返回 `nothing_to_post`，超 `MAX_SAFE_INTEGER` 分返回 `amount_too_large`，币种 scale ≠ 2 返回 `currency_scale`；<br>③ 科目两两不同、启用、`manualAllowed`、非控制、非备抵；规划器派生的维度接受并写入快照，平衡行或多张凭证返回 `plan_mismatch`，不改规划器；列表按 `accounting_date DESC, run_id DESC` 复合游标；并按角色校验类别、报表组、方向与用途；<br>④ 模块代码为 `JOBCOST`，不用 D1043 的 `jobCosting`，因 `module` 用公司代码字符集只允许大写；adapter 不设控制模块，不加子账期间模块；`sourceRef` 为 `JOBCOST:<runId>:posting` / `:reversal`；<br>⑤ 迁移 036 新增三表：运行表以“公司 + 来源类型 + 批次号 + 期间”为唯一键，行快照 `role` 由应用校验，凭证关联表含 posting / reversal；三表都不可变；<br>⑥ 幂等：稳定命令标识（正向 `commandKey`、冲销 `reversalKey`，不含账簿状态）与易变预览指纹分开；确认先在写事务内读已提交事实，同命令返回原结果，不同命令返回 409，无历史时才重算并核指纹（`stale`）；runId、草稿 id 与 `sourceRef` 都从命令标识确定性派生，使同输入跨请求指纹稳定；写入走 `JournalService.commit`，回执键为按公司与角色派生的 `postingReceiptKey` / `reversalReceiptKey`，不用裸命令标识；违反凭证、回执或运行唯一约束时回滚并返回 `id_collision`；冲销持久化更正边；冲销经 JOBCOST 更正链 `reverse`，生成借贷互换的冲销凭证，作为“红字凭证”的落地方式，不引入负金额行；冲销后同键不能再过账，须换批次号；<br>⑦ ✦ 新范围 `costingPosting`，精确键集与不发送清单见 §7（期间、来源类型、批次数按 D1051 列入，行内只发方向、金额与五类科目类别）；`journalEntry` ✦ 沿用且不加字段；<br>⑧ 测试：核心单测、迁移五项、HTTP、场景（运行行快照 = 总账发生额）、全键盘 GUI 慢测 | 设计（PO 提议；④ 模块代码与 ⑥ 冲销落地方式 TL 已确认） | S49 D1043；MA-15 D1031；外币重估 028；`journal-plan-corrections.ts`；`master-data.ts` 第 4 行；FR-C07 |

D1050（首屏额度）、D1051（✦ 白名单例外）见 [S49](S49.md) 决定表。
