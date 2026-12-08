# GL-COST-03 作业成本法过账（沿用运行表与过账页，+ ✦，S51）

- Sprint：[S51](S51.md) 第 ② 项，乙线，与 FAMA-34 并行。设计见本文 D1060（PO 提议，待评审）；首屏预算见 S51 D1058（TL 已裁定）。
- 基线：main `51f014c`（GL-COST-02 #805 已合并为 `51f014cd`）。
- 派发条件：本任务书合并。**不要迁移**；实现中发现需要迁移、新索引或改凭证规划器，停下报 PO 与 TL（D685）。
- 独立 QA：**需要**（过账通道新增 adapter、既有过账页新增来源类型）。R3：需要（写总账）。

## 来由

GL-COST-01（D1043、D1049）与 GL-COST-02（D1057）已把分批法、分步法接入总账；迁移 036 的 `source_type` 从一开始就允许 `activityCosting`。MA-7（FAMA-15，D923 / D933）的作业成本法页面仍不读账、不生成凭证：学员算出了各作业的分配率与各产品应负担的制造费用，却看不到作业成本库怎样结转进生产成本：

借：生产成本 / 在产品（作业成本合计）；
贷：制造费用—各作业成本库（逐作业）。

GL-COST-02 的“不在范围”与 S50 的有序 Backlog 都把它列为下一步。本项照 GL-COST-02 的写法接入第三种来源类型，不加迁移、不加页面、不加解读范围。

## 现状（main `51f014c`）

- **作业成本法计算**（MA-7）：
  - 契约 `core/src/contracts/activity-costing.ts`：`ActivityCostingInputs = { products[], activities[] }`；产品 `{ name, units, unitDirectCost, laborHours }`，作业 `{ name, cost, driver, usage[] }`；产品、作业各 1..10 行（`ACTIVITY_COSTING_MAX_ROWS`），请求自身上限 20 行；名称与动因在传输层原始至多 80 个 UTF-16 单元（`MAX_RAW_NAME`），去首尾空白后按码点计 1–40 个（`MAX_NAME`，由 `activityCostingFieldIssues` 判定），其余字符串传输层至多 40 个字符（`activityCostingInputSchema` 第 196–211 行）；金额 < 10^12、两位小数；数量六位小数。`activityCostingIssues` 判定字段与整组问题（`duplicate_name`、`usage_mismatch`、`zero_driver_total` 等）。
  - 计算 `activity-costing-calc.ts` 的 `activityCostingFigures`；公开结果 `calculateActivityCosting` 每个产品的 `abcOverhead` 由精确值**舍入一次**（远离零）。传统工时率在工时合计为 0 时为 `notApplicable`，与过账无关。
  - 教学样例 `core/src/textbook/ma7-activity-costing.ts` 的 `ma7ActivityCosting`：产品 A（1000 件、单位直接成本 70、4000 工时）、B（200 件、150、1000 工时）；作业 生产准备 30,000、质量检验 20,000、机器运行 50,000；ABC 制造费用 A 58,000.00、B 42,000.00。
- **契约边界**：`@erp/core/contracts/activity-costing` 已在 `scripts/check-boundaries-data.mjs` 应用层白名单（第 133 行），不需加子路径。
- **成本结转过账**（GL-COST-01 / 02）：
  - `contracts/costing-posting.ts`：`costingRoles`（六）、`processCostingRoles`（四）、`costingSourceTypes = ["jobCosting", "processCosting"]`（第 32 行，注释写明“运行表也允许 activityCosting，尚未过账”）。
  - `contracts/costing-posting-schema.ts`：请求 / 确认按 `sourceType` 的 `discriminatedUnion`（第 56、60 行）；过账预览、冲销预览为 `z.union`（第 137、151 行）；详情为 `discriminatedUnion`（第 187 行）。
  - `application/costing-posting-source.ts`：来源类型 → `{ module, memo, roles }` 的唯一映射（`JOBCOST`、`PROCCOST`）。
  - `application/costing-posting-accounts.ts`：`inventory`、`labour`、`overhead` 三种角色规则（第 19–44 行）。
  - `posting-adapters.ts`：`JOBCOST: []`、`PROCCOST: []`。
  - 迁移 036：`source_type` CHECK 已含 `activityCosting`；`costing_posting_lines.role` 只限长度 1–40，按 `line_no` 存，**行数可变**；`inputs_json` / `accounts_json` 为文本。**本项无需迁移。**
  - 页面 `/costing-postings`：来源类型两项单选（GL-COST-02）。
  - ✦ `costingPosting`（`ai-interpret-scopes/costing-posting.ts`，D1051 / D1057 键集）；`journalEntry` 演示 `infra/src/demo-ai-journal-entry.ts` 有 `JOBCOST`、`PROCCOST` 分支。
- **解读范围**：43 个。本项**不加范围**；FAMA-34 加 1。

## 设计（D1060）

### 1. 页面与流程

- 沿用 `/costing-postings` 与详情页，不加路由、侧栏项与 shell 文案。
- 来源类型单选加第三项“作业成本法 / Activity-based costing”，默认仍为分批法；切换时清空输入块、科目块与预览。
- 选作业成本法时：
  1. **作业成本法输入**：产品表与作业表，与 MA-7 页面相同的字段、行数限制与错误文案键，服务端以 `activityCostingIssues` 判定，不复制规则。可增删行（键盘可达）。
  2. **科目**：一个“在产品”科目框；作业表每行旁一个“作业成本库科目”框（与作业行同增同删）。
  3. **预览**：结果摘要（作业成本合计、各产品 ABC 制造费用、分配显示合计、尾差）加凭证行表；预览旁有 ✦（同一 `costingPosting` 范围）。
- 详情页：显示产品表、作业表、科目、摘要与凭证行；冲销流程与其他来源相同。列表来源类型列显示“作业成本法”。
- 不改 `/management/activity-costing` 计算器页（同 D1043 ①）。
- 教学模式开时：凭证行旁显示来由（“在产品 = 各作业成本库合计”“结转本作业成本库”）；摘要说明“各产品分配额是教学展示，总账没有产品维度，只记合计”，尾差不为 0 时说明来历；关时不显示。

### 2. 凭证行（唯一规则）

记作业 j 的成本为 K_j（分），T = Σ K_j。一次运行生成一张凭证：

| 序 | 角色 `role` | 科目 | 金额 | 方向 |
| --- | --- | --- | --- | --- |
| 1 | `workInProcess` | 在产品 | T | 借 |
| 1 + j | `activityPool` | 第 j 个作业的成本库科目 | K_j | 贷 |

- 行按作业表顺序；K_j = 0 的作业不生成行。行数 ≤ 11。
- **平衡恒成立**：T 是各 K_j 的精确和，借 = 贷，与舍入无关，无倒挤行。
- **产品分配只在摘要中**：总账没有产品维度，凭证不按产品拆分在产品行。摘要列出每个产品的 `abcOverhead`（与 MA-7 页面同值），`allocatedShown` = Σ 显示值，`roundingAdjustment` = T − `allocatedShown`。
  - 每个显示值与精确值相差 ≤ 0.005，产品 ≤ 10 个，故 |尾差| ≤ 0.05；它不影响凭证，只说明“各产品显示额之和与入账合计的差”。核心单测断言该值域。
- **拒绝**（顺序：输入 → 行 → 科目与币种，同 `evaluateCostingPosting`）：
  - 输入：`activityCostingIssues` 的全部问题，路径前缀 `inputs.`；
  - 全部 K_j = 0：`nothing_to_post`；
  - `amount_too_large`：字段上限下 T < 10 × 10^14 分 < `Number.MAX_SAFE_INTEGER`，不可达；仍走共用检查，不写用例；
  - 公司币种 `scale` ≠ 2：`currency_scale`。
- `kind` 为 `normal`，`memo` 为“作业成本法成本结转 <批次号>”（冲销“作业成本法成本结转冲销 <批次号>”）。

### 2a. 与既有规划器的对齐（不改规划器）

沿用 GL-COST-01 §2a 与 GL-COST-02 §2a：期望行按来源类型取 §2 的可变行；行数、逐行科目与借贷不等即 `plan_mismatch`。

### 3. 科目校验（服务端）

通用条件与错误码顺序同 GL-COST-01 §3（存在、`active`、`manualAllowed`、非控制、`purpose` 非 `control`、`contraOf` 为 null）。

| 角色 | 规则 |
| --- | --- |
| `workInProcess` | 存货类：ASSET / `inventory` / DEBIT / `general`（同 GL-COST-01） |
| `activityPool` | GL-COST-01 的 `overhead` 规则：ASSET `inventory` 或 EXPENSE `costOfSales` / `operatingExpense`，DEBIT，`general` 或 `clearing` |

- `accounts.pools` 的项数须等于作业行数，否则 `{ path: "accounts.pools", code: "pool_count_mismatch" }`（在输入问题之后、行之前判定）。
- **作业可共用同一成本库科目**（教学账套常只有一个“制造费用”科目）；共用时仍按作业逐行贷记，不合并。
- 在产品科目不得等于任一成本库科目：每个相等的成本库报 `{ path: "accounts.pools.<i>", code: "account_duplicate" }`（i 从 0 起）。
- K_j = 0 的作业的成本库科目照样校验（表单不因金额隐藏科目框）。

### 4. 模块与 adapter

- 新模块 **`ABCCOST`**，`posting-adapters.ts` 追加 `ABCCOST: []`；`sourceRef` 为 `ABCCOST:<runId>:posting` / `:reversal`。
- `costing-posting-source.ts` 追加 `activityCosting: { module: "ABCCOST", memo: "作业成本法成本结转", roles: activityCostingPostingRoles }`；规划、冲销与 `sourceRef` 都由运行的 `sourceType` 经它取模块，不来自请求数据。分批法、分步法不变。

### 5. 契约、幂等与冲销

- 新常量 `activityCostingPostingRoles = ["workInProcess", "activityPool"]`；`costingSourceTypes` 扩为三项。`costingRoles`、`processCostingRoles` 与它们的 schema 不变。
- **请求**：`discriminatedUnion` 加第三个 strict 分支 `{ sourceType: "activityCosting", sourceRef, accountingDate, inputs: { products: 产品[≤ 20], activities: 作业[≤ 20] }（字段与原始长度同 MA-7 传输层，见下）, accounts: { workInProcess, pools: string[≤ 20] } }`；确认分支加 `fingerprint`。分批法、分步法分支逐字段不变。
  - **传输层（strict schema，违反即 400）只管结构与原始长度**，与 `activityCostingInputSchema` 的形状逐字段相同：产品 `name`、作业 `name` 与 `driver` 原始至多 80 个 UTF-16 单元；`units`、`unitDirectCost`、`laborHours`、`cost` 与每个 `usage` 项至多 40 个字符；产品、作业、`usage` 各至多 20 项。MA-7 契约不改（AC12），这两个行形状写在 `costing-posting-schema.ts`；契约单测拿用例 10 的前三个输入（41 单元名称、20 个 emoji、80 单元动因）与 81 单元动因，分别用 `activityCostingInputSchema` 与过账请求 schema 解析：前三个两边都接受，81 单元两边都拒绝。
  - **输入规则（§2 拒绝，路径前缀 `inputs.`）全部交给 `activityCostingIssues`**：去空白后为空、去空白后超过 40 码点、格式与范围、行数 1..10、重名、`usage_mismatch`、`zero_driver_total` 等。传输层不得用 40 截断名称，也不得先做去空白再判长度。
- **响应（兼容 main 的严格客户端）**：
  - `activityPreviewLine` = main 的 `previewLine`，`role` 换为 `z.enum(activityCostingPostingRoles)`，并加 `activity`（成本库行为作业行号，从 1 起；在产品行为 `null`）。
  - `activityFigures` strict：`totalCost`、`products: [{ name, abcOverhead }]`、`allocatedShown`、`roundingAdjustment`。
  - 过账预览 `z.union` 加第四个 strict 分支 `{ status: "ok", sourceType: "activityCosting", figures: activityFigures, lines: activityPreviewLine[], fingerprint, existing? }`；冲销预览加 `{ status: "ok", sourceType: "activityCosting", lines: activityPreviewLine[], fingerprint }`；`invalid` / `reversed` 共用不变。
  - 详情 `discriminatedUnion` 加 `activityCosting` 分支：`runSummary` + `inputs` + `accounts` + `figures` + `lines`。
  - **契约单测**：main 上分批法、分步法的过账预览 `ok`、`invalid`、冲销预览 `ok`、`reversed`、详情各一份固定样本，用新 schema 解析结果与样本全等；作业成本法三种响应可解析；作业成本法行带 `conversion` 角色被拒；分批法 `ok` 加 `sourceType` 仍被拒。
- **命令键**：分批法、分步法逐字节不变（HTTP 测试用 main 上两条固定请求断言 `commandKey` 常量）。作业成本法：`hash(["costing-posting-command-v1", "activityCosting", sourceRef, accountingDate, 规范化输入, [workInProcess, ...pools]])`。规范化：名称与动因去掉首尾空白；金额两位小数；数量与 GL-COST-02 同规则（去前导零与小数末尾零）；产品、作业保持输入顺序。只在通过 §2 输入规则后规范化。
- **其余全部沿用 GL-COST-01 §5 与 GL-COST-02 §5**：稳定命令标识与易变预览指纹分开；派生 v4 形 id 与具名派生键；`id_collision` 覆盖回执唯一索引；`already_posted` / `already_reversed` / `stale`；同日复合游标；唯一键“公司 + 来源类型 + 批次号 + 期间”，同一批次号三种来源可各过账一次。
- **存储**：不改表。`inputs_json` 存 `{ "inputs": 规范化输入 }`，`accounts_json` 存 `{ workInProcess, pools }`；读取按 `source_type` 解析，失败视为数据损坏、抛错。行的 `role` 存 `workInProcess` / `activityPool`；`activity` 不入库，读取时按 `line_no` 与存储的输入重建（K_j = 0 的作业跳过）。

### 6. 迁移

无。`git diff --stat origin/main -- packages/infra/migrations` 须为空。

### 7. AI

**① 过账预览 ✦**：沿用 `costingPosting`，`sourceType = "activityCosting"`；`invalid` 不调用模型。

- 上下文**精确键集**（AC8 三层键全等）：
  - 顶层：`scope`、`teaching`、`language`、`currency`、`sourceType`、`period`、`amounts`、`lines`。**不加新元数据键**（不发作业数、产品数、`method`）。
  - `amounts`：`totalCost`、`allocatedShown`、`roundingAdjustment`（两位小数字符串，尾差带符号）。
  - `lines` 每行只含 `{ side, amount, category }`，顺序同 §2。
- **不发送**：产品名、作业名、动因名、件数、工时、动因数量、单位成本、各产品分配额、分配率、科目代码与名称、公司、批次号、运行与凭证 id、记账日期。
- 分批法、分步法的键集与 main 相同（回归断言）。
- 指令：`calculator-instructions.ts` 中只改 `costingPosting` 一条，加作业成本法一句。
- 演示回答 `infra/src/demo-ai-costing-posting.ts`：作业成本法分支按尾差为 0 / 不为 0 两态；中英 × 教学开关；D990 长度表追加。

**② 过账后凭证 ✦**：沿用 `journalEntry`，不加字段；`demo-ai-journal-entry.ts` 追加 `ABCCOST` 分支，其余分支不变。

### 8. 测试与端到端

- **核心单测** `core/test/costing-posting-activity.test.ts`：§2 行规则、尾差值域、§3 科目校验（共用成本库通过、在产品与成本库相同被拒、项数不符、`overhead` 两类合格科目与一类不合格）、§5 规范化与命令键；用例 1–10 常量手算（D841）；随机 ≥ 2,000 组合法输入：借 = 贷、行金额 > 0、|尾差| ≤ 0.05。
- **HTTP 测试** `infra/test/http/costing-posting-activity.test.ts`（冲销另拆 `-activity-reversal`）：预览 → 过账 → 重试同 runId；不同请求同键 `already_posted`；凭证 `module = "ABCCOST"`、`sourceRef` 正确且 `GET /api/v1/journals/:id` 可读；同批次号同期间三种来源各 201；两条既有来源的 `commandKey` 常量不变；作业成本法请求带 `method`、缺 `pools`、带分批法 `jobs`：400；用例 10 的四个长度边界经 HTTP 往返（41 单元名称预览与过账成功、81 单元动因 400、41 码点名称为输入问题）；冲销、重试、`already_reversed`、`journalChain` 恰一条边；手工更正 `ABCCOST` 凭证被拒；列表含三种来源并翻页。
- **解读测试**：在 `ai-interpret-costing-posting.test.ts` 追加：三层键集全等、`invalid` 不调用模型、既有两种来源键集不变。
- **场景测试** `infra/test/scenarios/ma7-activity-costing-posting.test.ts`：教学账套用 MA-7 原样输入、三个作业共用一个制造费用科目过账；快照 = 凭证 = 总账发生额，试算平衡；冲销后净额为 0。
- **GUI 慢测** `infra/test/http/costing-posting-activity-gui.slow.test.ts`：只用键盘选作业成本法、填 MA-7、增删一行作业、选科目、预览、过账、打开详情、✦ 满足 PANEL-01；中英、红绿主题；≤ 60 s。既有两个 GUI 慢测不改即通过。

### 9. 用例（手算常量）

记 MA-7 样例输入为 S；科目以 1405 在产品、5101 制造费用、5102 制造费用—质检 为例（实现用教学账套的实际代码）。

1. **样例**：S；在产品 1405，成本库 5101、5101、5101。
   - T 100,000.00；产品 A 58,000.00、B 42,000.00；`allocatedShown` 100,000.00；尾差 0.00。
   - 借 1405 100,000.00 / 贷 5101 30,000.00（作业 1）、5101 20,000.00（作业 2）、5101 50,000.00（作业 3）。
2. **不同成本库**：S；成本库 5101、5102、5101。行同用例 1，第二个贷方行科目为 5102。
3. **零成本作业**：S 中质量检验成本 0。T 80,000.00；A 50,000.00、B 30,000.00；尾差 0.00；借 80,000.00 / 贷 30,000.00（作业 1）、50,000.00（作业 3），无作业 2 行；作业 2 的成本库科目仍须合规。
4. **全部为零**：S 中三个作业成本都为 0：`nothing_to_post`，无写入。
5. **尾差为正**：产品 P1、P2、P3 各 1 件、单位直接成本 0、工时 1；一个作业 X 成本 100.00，动因 D，用量 1、1、1。各产品 33.33；`allocatedShown` 99.99；尾差 0.01；借 100.00 / 贷 100.00。
6. **尾差下界**：产品 P0..P9 各 1 件、0、1 工时；一个作业 X 成本 0.05，用量各 1。各产品 0.01（精确 0.005 远离零）；`allocatedShown` 0.10；尾差 −0.05；借 0.05 / 贷 0.05。
7. **工时全为 0**：S 中两个产品工时都为 0。凭证与摘要同用例 1（传统工时率不适用与过账无关）。
8. **动因合计为 0**：S 中生产准备用量 0、0：输入问题 `{ table: "activities", row: 1, field: "usage", code: "zero_driver_total" }`，路径前缀 `inputs.`，不判科目。
9. **科目问题**：S；在产品 5101、成本库 5101、5102、5101：作业 1、3 的成本库各报 `account_duplicate`；成本库只给两项：`pool_count_mismatch`。
10. **名称长度边界**（MA-7 合法、原始长度超过 40）：
    - S 中作业 1 名称改为 40 个“准”字加一个尾部空格（原始 41 单元，去空白后 40 码点）：传输层接受，`activityCostingIssues` 无问题，凭证同用例 1；命令键与详情中的名称为去空白后的 40 字；
    - 产品 A 名称改为 20 个“😀”（原始 40 单元、20 码点）：通过；
    - 作业 1 动因改为 40 个“准”加 40 个空格（原始 80 单元）：通过；再加一个空格（原始 81 单元）：400，`adapter` 与写入都不发生；
    - 作业 1 名称改为 41 个“准”（原始 41 单元、去空白后 41 码点）：传输层接受，输入问题 `{ table: "activities", row: 1, field: "name", code: … }`（码与 MA-7 计算器页对同一输入给出的相同），路径前缀 `inputs.`。

## 冲突域

- **专属文件**：`core/src/contracts/costing-posting*.ts`、`core/src/application/costing-posting*.ts`、`ai-interpret-scopes/costing-posting.ts`、`infra/src/http/costing-posting.ts`、`infra/src/storage/costing-postings.ts`、`infra/src/demo-ai-costing-posting.ts`、`infra/src/demo-ai-journal-entry.ts`（只加 `ABCCOST` 分支）、`web/src/CostingPostings.tsx`、`web/src/costing-posting/`、上列测试文件与 `infra/test/support/demo-answer-cases-costing-posting.ts`。
- **共享文件**（只追加或只改本项一条）：`posting-adapters.ts`（一行）、`calculator-instructions.ts`（只改 `costingPosting`）、D990 长度表、`scripts/test-shard-weights.json`。FAMA-34 也会追加其中的 AI 文件与权重表；规则同 D1027 / D1041。
- **不碰**：FA 共享面（甲线独占）；`web/src/management/ActivityCosting.tsx`、`web/src/management/activity-costing-*` 与 MA-7 契约；迁移；凭证规划器与更正链逻辑。若需改，停下报 PO 与 TL。

## 验收标准

| AC | 内容 | 核验 |
| --- | --- | --- |
| AC1 | §2 行规则与用例 1–10 常量全部成立；随机输入借 = 贷、|尾差| ≤ 0.05 | 核心单测；`grep -n "100000.00\|-0.05\|nothing_to_post\|zero_driver_total" core/test/costing-posting-activity.test.ts` |
| AC2 | §3：共用成本库通过；在产品与成本库相同 `account_duplicate`；项数不符 `pool_count_mismatch`；`overhead` 两类合格、其他类别 `account_kind`；零成本作业的科目仍校验 | 核心单测与 HTTP 测试 |
| AC3 | adapter `ABCCOST: []` 已登记；凭证 `module = "ABCCOST"`、`sourceRef` 正确；`JOBCOST`、`PROCCOST` 不变 | `grep -n "ABCCOST\|PROCCOST\|JOBCOST" core/src/application/posting-adapters.ts`；HTTP 测试 |
| AC4 | 无迁移 | `git diff --stat origin/main -- packages/infra/migrations` 为空 |
| AC5 | 幂等与冲销同 GL-COST-01 AC5 / AC6；两种既有来源的 `commandKey` 常量不变；同批次号同期间三种来源各过账一次 | HTTP 测试 |
| AC6 | 请求 strict 判别；名称与动因传输层上限 80 个 UTF-16 单元、其余字符串 40，与 `activityCostingInputSchema` 同形（契约单测含用例 10：40 码点 + 尾部空格的名称被请求 schema 接受）；响应 schema 按 §5：main 上两种来源的全部样本原样解析且不得加键；作业成本法三种响应可解析 | 契约单测；HTTP 测试 |
| AC7 | 场景：快照 = 凭证 = 总账发生额；冲销后净额 0 | `ma7-activity-costing-posting.test.ts` |
| AC8 | ✦ 作业成本法三层键集与 §7 全等；既有两种来源键集不变；`invalid` 不调用模型；演示回答两态 × 中英 × 教学开关，长度表已追加 | 解读测试；`demo-ai-answer-limit.test.ts` |
| AC9 | `journalEntry` 对 `ABCCOST` 凭证 `entry.module = "ABCCOST"`，键集不变 | 解读测试；`git diff origin/main -- packages/core/src/application/ai-interpret-scopes/journal-entry.ts` 为空 |
| AC10 | 新 GUI 慢测全键盘通过，中英、红绿主题，≤ 60 s；既有两个过账 GUI 慢测不改即通过 | `costing-posting-activity-gui.slow.test.ts`；`git diff origin/main -- packages/infra/test/http/costing-posting-gui.slow.test.ts packages/infra/test/http/costing-posting-process-gui.slow.test.ts` 为空 |
| AC11 | 教学模式开时显示行来由、“总账只记合计”说明与尾差说明（用例 5 可见），关时不显示 | 组件测试；GUI 慢测 |
| AC12 | MA-7 计算器页与契约不变 | `git diff --stat origin/main -- packages/web/src/management/ActivityCosting.tsx 'packages/web/src/management/activity-costing*' 'packages/core/src/contracts/activity-costing*.ts'` 为空 |
| AC13 | 新测试文件都有分片权重 | `node scripts/ci.ts weights-check` |
| AC14 | 首屏与路由打包按 S51 D1058 | bundle-measure 结果写入 PR 正文 |

## 性能考虑

- 至多 10 × 10 的表、11 行凭证，计算可忽略；`activityCostingFigures` 在预览与确认各算一次。
- 不加表、索引与查询；不设新阈值，既有 Full / Bench 不应退化。

## 预期 bundle 增长

- 不加路由、侧栏项与 shell 文案，首屏预期 ±0。额度：单项 ≤ +30 B 抖动；绝对上限 154,700 B（S51 D1058 ②，TL 已裁定）。与 FAMA-34 后合并者须在当时的 main 上实测，超上限即停下报告 TL。
- `/costing-postings` 路由 chunk 会增长（两张表、可变科目块）；实测写入 PR 正文。MA-7 契约若与 `/management/activity-costing` 抽成共享 chunk，该路由变化按 D1036 ④ 举证（先例 D1053），不复制代码；其他路由应为 ±0。

## 可读性

- 凭证行表列顺序同 GL-COST-01：角色（成本库行带作业名）、科目、借、贷；产品分配与尾差放在结果摘要，不放凭证行表。
- 作业行与其成本库科目框同一行，键盘顺序为名称 → 成本 → 动因 → 用量 → 科目；增删行按钮有可见标签。
- 中英走 i18n 键；状态文字加图标，红绿主题可辨；390 px 下两张表在自身框内横滚。

## R3

- 需要：写总账、新增 adapter。无迁移，窗口内仍守 D480 安静时段。
- 独立 QA 在合并前于候选 head 上验收 AC3、AC5、AC7、AC10。

## 不在范围

- 按产品分记在产品（总账无产品维度）；产成品与销售成本的结转（MA-7 不算完工与销售）。
- 作业成本库余额与总账制造费用余额的读账核对。
- 存货子账联动、维度输入、多币种、`scale ≠ 2` 的公司；从 MA-7 计算器页“一键过账”。

## 决定

| 决定 | 内容 | 类别 | 依据 |
| --- | --- | --- | --- |
| D1060 | GL-COST-03 作业成本法过账设计（照 D1049 / D1057 追加第三种来源，不加迁移）：<br>① 沿用 `/costing-postings` 与 `costingPosting`，来源类型三项单选、默认分批法；<br>② 一张凭证：借在产品 = 作业成本合计，贷各作业成本库（逐作业、零额不生成）；平衡恒成立；产品分配只在摘要，尾差 = 合计 − 显示和，|·| ≤ 0.05，不影响凭证；全零 `nothing_to_post`；<br>③ 在产品为存货类，成本库用 GL-COST-01 `overhead` 规则；成本库可共用，不得等于在产品；项数不符 `pool_count_mismatch`；<br>④ 新模块 `ABCCOST`、adapter `ABCCOST: []`，经 `costing-posting-source.ts` 映射；<br>⑤ 请求、预览、冲销预览、详情各加一个 strict 分支，既有分支与两种命令键逐字节不变；新角色 `workInProcess` / `activityPool`，行带 `activity`（不入库，读取重建）；<br>⑥ ✦ 键集见 §7，不加新元数据键，不发名称；`journalEntry` 演示加 `ABCCOST` 分支；<br>⑦ 首屏单项 ≤ +30 B，绝对上限按 S51 D1058 | 产品 / 设计（PO 提议） | [S51](S51.md)；S49 D1043、D1049、D1051；S50 D1057；MA-7 D923 / D933；迁移 036 |
