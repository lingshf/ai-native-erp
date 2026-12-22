# GL-COST-02 分步法成本结转过账（沿用运行表与过账页，+ ✦，S50）

- Sprint：[S50](S50.md) 第 ② 项。设计见本文 D1057（PO 提议，TL 已确认 ⓪、⑥ 的 `method` 与 ⑦；随 #802 评审合并，实现 #805）；并行与首屏见 S50。
- 基线：main `e352cc5`（GL-COST-01 #799 已合并为 `ad5d03c6`，FIN-SCOPE #800 已合并）。
- 派发条件：本任务书合并。与 FAMA-33 并行，**不要迁移**；实现中发现需要迁移、新索引或改凭证规划器，停下报 PO 与 TL（D685）。
- 独立 QA：**需要**（过账通道新增 adapter、既有过账页新增来源类型）。R3：需要（写总账）。

## 来由

GL-COST-01（D1043、D1049）把分批法结果过账成一张成本结转凭证，并把运行表设计成可容纳三种成本法（迁移 036 的 `source_type` 已允许 `processCosting`）。MA-8（FAMA-17，D937）的分步法页面仍是“不读账、不生成凭证”的教学页：学员算出了完工产品成本与期末在产品，却看不到它们怎样进账：

借：库存商品 / 产成品；借或贷：生产成本 / 在产品（期末与期初之差）；
贷：原材料、应付职工薪酬 / 制造费用（加工成本）。

本项照 GL-COST-01 的写法接入分步法，不加迁移、不加页面、不加解读范围。作业成本法的账簿接入仍在“以后再做”。

## 现状（main `e352cc5`）

- **分步法计算**（MA-8）：
  - 契约 `core/src/contracts/process-costing.ts`：九个字符串字段 `ProcessCostingInputs`——期初件数、期初完工率、期初材料、期初加工成本、本期投产、本期完工、期末完工率、本期材料、本期加工成本。金额 0–10^12、两位小数；件数 0–10^9、六位小数；完工率 0–100、两位小数。`processCostingIssues` 先查字段，再查整组规则（完工超过可用件数、无期初件数却有期初成本、约当产量为零）。
  - `process-costing-shown.ts` 第 121 行 `processCostingFigures`：返回 `totalCost`、`weightedAverage` 与 `fifo`。`fifo` 可为 `{ status: "notApplicable", reason: "openingNotCompleted" | "zeroEquivalentUnits" }`（`process-costing-calc.ts` 第 110、119 行）。
  - 每个显示金额都从精确分数**只舍入一次**，四舍五入远离零（`process-costing-ratio.ts` 第 46 行）：`completed.total`（第 103、134 行）与 `endingWip.total`（第 86 行）各自舍入，`totalCost` 是两位小数之和，本身精确。
  - 教学样例 `core/src/textbook/ma8-process-costing.ts`：`ma8ProcessCosting`、`ma8OpeningNotCompleted`、`ma8NoUnitsCompleted`。
- **成本结转过账**（GL-COST-01）：
  - 契约 `contracts/costing-posting.ts`：`costingRoles` 固定六个角色；`costingSourceTypes = ["jobCosting"]`；`CostingPostingRequest.inputs` 为 `JobCostingInputs`。
  - 线路 schema `contracts/costing-posting-schema.ts`：请求、预览、详情中的 `inputs`、`accounts`、`figures` 都是分批法专用。
  - 应用层 `application/costing-posting-*.ts`：`-evaluate`（字段 → 行 → 科目）、`-lines`（六行规则）、`-accounts`（按角色校验）、`-keys`（命令键、派生 id、`sourceRef` 写死 `JOBCOST:`，第 77 行）、`-plan`（第 64 行 `adapter("JOBCOST")`）、`-reversal`、`-command`、`-runs`。
  - `posting-adapters.ts` 第 14 行 `JOBCOST: []`。
  - 迁移 036：`costing_posting_runs.source_type` CHECK 已含 `processCosting`；`costing_posting_lines.role` 只限长度 1–40，**无枚举**；`inputs_json` / `accounts_json` 为文本。**本项无需迁移。**
  - 页面 `/costing-postings`（`web/src/costing-posting/`）：来源类型固定显示“分批法”（`posting-form.tsx` 第 26 行，`use-posting-form.ts` 第 47 行）；列表按 `sourceType` 显示标签（`run-list.tsx` 第 42 行）。
  - ✦ `costingPosting`：`ai-interpret-scopes/costing-posting.ts`，上下文键集按 D1051；指令在共享文件 `ai-interpret-scopes/calculator-instructions.ts`。
  - `journalEntry` 演示：`infra/src/demo-ai-journal-entry.ts` 第 51 行只对 `JOBCOST` 命名成本结转。
- **契约边界**：`@erp/core/contracts/process-costing` 已在 `scripts/check-boundaries-data.mjs` 的应用层白名单（第 133 行），不需加子路径。
- **解读范围**：42 个（`grep -c 'kind: z.literal(' packages/core/src/contracts/ai-interpret.ts`）。本项**不加范围**；FAMA-33 加 1。

## 设计（D1057）

### 1. 页面与流程

- 沿用 `/costing-postings` 与详情页，不加路由、侧栏项与 shell 文案。
- 新建表单的“来源”块：来源类型由固定文字改为两项单选——“分批法 / Job order costing”“分步法 / Process costing”，**默认分批法**（保持 GL-COST-01 的行为与慢测）。切换来源类型时清空输入块、科目块与预览。
- 选分步法时：
  1. **分步法输入**：九个字段，与 MA-8 相同的字段规则与错误文案键，服务端以 `processCostingIssues` 判定，不复制规则。
  2. **方法**：“加权平均法 / Weighted average”“先进先出法 / FIFO”两项单选，**不设默认**；未选时“预览”不可用，服务端 schema 要求必填。
  3. **科目**：四个科目框——产成品、在产品、原材料、加工成本（见 §3）。
  4. **预览**：分步法结果摘要（总成本、期初在产品成本、所选方法的完工产品成本与期末在产品成本、尾差），加凭证行表。预览旁有 ✦（同一 `costingPosting` 范围）。
- 详情页：分步法运行显示方法、九个输入、四个科目、摘要与凭证行；冲销流程与分批法相同。
- 列表：来源类型列显示“分步法”。
- 不改 `/management/process-costing` 计算器页（与 D1043 ① 同理）。
- 教学模式开时：凭证行旁显示来由（如“在产品 = 期末在产品成本 − 期初在产品成本”）；尾差不为 0 时，在**结果摘要的尾差行下**说明它的来历（§2），不依附任何凭证行——在产品行可能因 N = 0 而不生成，说明仍须显示（用例 8）。关时不显示。

### 2. 凭证行（唯一规则）

记 F 为 `processCostingFigures(inputs)`，M 为所选方法（`weightedAverage` 或 `fifo`），全部换算为分：

- T = F.totalCost；C = F[M].completed.total；O = 期初材料 + 期初加工成本；E = F[M].endingWip.total。
- 记账期末在产品 P = T − C；在产品净额 N = P − O。

一次运行生成一张凭证，行按下表固定顺序，金额为 0 的行不生成：

| 序 | 角色 `role` | 科目 | 金额 | 方向 |
| --- | --- | --- | --- | --- |
| 1 | `finishedGoods` | 产成品 | C | 借 |
| 2 | `workInProcess` | 在产品 | N | 正数为借，负数取绝对值为贷 |
| 3 | `rawMaterials` | 原材料 | 本期材料 | 贷 |
| 4 | `conversion` | 加工成本 | 本期加工成本 | 贷 |

- **平衡恒成立**：借 − 贷 = C + (T − C − O) − (本期材料 + 本期加工成本) = T − O − (T − O) = 0。不设倒挤行，与舍入无关。
- **期初在产品**：O 视为已在总账在产品科目中（上期结转或期初余额），本凭证只记期末与期初之差。本项**不读账核对**期初余额（在产品科目可能被多个车间共用），列入“不在范围”。
- **尾差** R = P − E（分），预览、详情与 ✦ 都显示为 `roundingAdjustment`：
  - 证明：精确完工成本 c 与精确期末在产品 e 满足 c + e = T（两种方法都成立）。C、E 各自由 c、e 四舍五入远离零得到，且 c、e ≥ 0，故 c − C、e − E 都在 [−0.005, 0.005) 内。R = (c − C) + (e − E) 是整数分，落在 [−0.01, 0.01) 内，只能是 −0.01 或 0。
  - 由 c + e = T 为整数分可知：c 的分以下部分恰为半分时，e 也恰为半分，两者都向上舍入，R = −0.01；否则两者误差相抵，R = 0。
  - 实现**不得**以此推论省略显示：R 由 P − E 直接计算并显示；若出现 −0.01 与 0 以外的值，属于缺陷，核心单测须断言值域。
  - 凭证按 P 记账，不按 E；页面（结果摘要的尾差行下，见 §1）与 ✦ 说明“为使借贷相等，期末在产品按总成本减完工成本入账，与计算器显示相差尾差”。R ≠ 0 时在产品行未必存在（N 可以为 0，用例 8），说明不得以在产品行为前提。
- **方法不适用**：M = `fifo` 且 `fifo.status = "notApplicable"` 时拒绝，返回 issue `{ path: "method", code: "method_not_applicable", reason }`，`reason` 取 `openingNotCompleted` 或 `zeroEquivalentUnits`，落在方法单选旁。字段与整组规则有问题时先返回它们，不判方法。
- **拒绝**（顺序：输入 → 方法 → 行 → 科目与币种，照 GL-COST-01 的 `evaluateCostingPosting`）：
  - 四行全为 0 时 `nothing_to_post`（用例 7）。
  - `amount_too_large`：字段上限下单行 ≤ 4 × 10^14 分，小于 `Number.MAX_SAFE_INTEGER`，不可达；仍走共用检查，不为此写用例。
  - 公司币种 `scale` ≠ 2 时 `currency_scale`。
- **其他**：凭证 `kind` 为 `normal`，`memo` 为“分步法成本结转 <批次号>”。

### 2a. 与既有规划器的对齐（不改规划器）

完全沿用 GL-COST-01 §2a：`manualAllowed` 为科目必备条件；规则派生维度接受并写入快照；规划后做一致性检查（一张凭证、每行 `business`、行数与逐行科目借贷等于 §2），不符返回 `plan_mismatch`（`balance` / `journals` / `lines`）。检查用的“期望行”按来源类型取 §2 的四行，不再假设六行。

### 3. 科目校验（服务端）

四个科目两两不同；每个都须存在、`active`、`manualAllowed`、`controlModule` 为 null、`purpose` 不是 `control`、`contraOf` 为 null（与 GL-COST-01 §3 相同的通用条件与错误码顺序）。各角色另按下表：

| 角色 | 规则 |
| --- | --- |
| `finishedGoods`、`workInProcess`、`rawMaterials` | 同 GL-COST-01 的存货类：ASSET / `inventory` / DEBIT / `general` |
| `conversion` | 满足以下**其一**：GL-COST-01 `labour` 的规则（LIABILITY / `payables` 或 `otherLiabilities` / CREDIT / `general` 或 `clearing`），或 `overhead` 的规则（ASSET `inventory` 或 EXPENSE `costOfSales` / `operatingExpense`，DEBIT，`general` 或 `clearing`） |

- 理由：加工成本 = 直接人工 + 制造费用，教学账套常用“制造费用”或“应付职工薪酬”之一归集；分别建两个科目会要求学员拆分 MA-8 没有拆分的数。
- 错误码沿用 `account_missing` / `account_inactive` / `account_control` / `account_manual` / `account_kind` / `account_duplicate`，路径 `accounts.<role>`。

### 4. 模块与 adapter

- 新模块代码 **`PROCCOST`**，`posting-adapters.ts` 追加一行 `PROCCOST: []`（不设控制模块、不加子账期间模块）。
- `sourceRef` 为 `PROCCOST:<runId>:posting` / `:reversal`。
- 不复用 `JOBCOST` 的理由：更正链要求原凭证 `module` 等于更正 adapter 的 `module`，按运行的来源类型选 adapter 即可；分开后 `journalEntry` ✦ 能区分分批法与分步法，报表与凭证列表按模块可辨。
- 来源类型到模块的映射在应用层固定一处（`jobCosting → JOBCOST`、`processCosting → PROCCOST`），规划、冲销与 `sourceRef` 都由运行的 `sourceType` 经它取模块，**不来自请求数据**。分批法的行为、模块与 `sourceRef` 不变。

### 5. 契约、幂等与冲销

- **请求按 `sourceType` 判别**（zod `discriminatedUnion`）：
  - `jobCosting` 分支与 main 上的 schema **逐字段相同**，不接受 `method`；
  - `processCosting` 分支：`{ sourceType, sourceRef, accountingDate, method, inputs: 九字段（每项 ≤ 40 字符的字符串）, accounts: 四角色 }`，均为 strict。
  - 确认 schema 在每个分支上加 `fingerprint`。
- **响应 schema（定版，兼容 main 的严格客户端）**：
  - 新常量 `processCostingRoles = ["finishedGoods", "workInProcess", "rawMaterials", "conversion"]`；`costingRoles` 与 main 上的 `previewLine`（角色只取六个分批法角色）不变。`costingSourceTypes` 扩为 `["jobCosting", "processCosting"]`，只影响请求判别与列表 `runSummary.sourceType`。
  - `processPreviewLine` = main 的 `previewLine`，仅 `role` 换为 `z.enum(processCostingRoles)`；`processFigures` = strict 八键 `openingWip`、`currentMaterials`、`currentConversion`、`totalCost`、`completed`、`endingWip`、`postedEndingWip`、`roundingAdjustment`（显示字符串，与 §7 `amounts` 同名同值）。
  - **过账预览** `costingPreviewResultSchema` 改为三个 strict 对象的 `z.union`（成功分支有两个，不能再按 `status` 判别）：
    - a. 分批法成功：与 main 的 `status: "ok"` 分支**逐字段相同**，**不加 `sourceType`**；
    - b. 分步法成功：`{ status: "ok", sourceType: "processCosting", method, figures: processFigures, lines: processPreviewLine[], fingerprint, existing? }`；
    - c. `invalid`：与 main 相同，两种来源共用。
    - a 为 strict、不接受 `sourceType`，b 要求 `sourceType`，两者互斥。服务端对分批法请求只回 a 或 c，线上字节与 main 相同。
  - **冲销预览** `costingReversalPreviewSchema` 改为 `z.union`：
    - ① 分批法 `ok`：与 main 相同（`{ status, lines: previewLine[], fingerprint }`，无 `sourceType`）；
    - ② 分步法 `ok`：`{ status: "ok", sourceType: "processCosting", lines: processPreviewLine[], fingerprint }`，含 `conversion` 等四角色；
    - ③ `reversed`：与 main 相同，两种来源共用。
  - **详情** `costingRunDetailSchema` 改为按 `sourceType` 的 `discriminatedUnion`（`runSummary` 本已带 `sourceType`）：分批法分支 = main 的详情，`sourceType` 取字面量 `"jobCosting"`，其余键不变；分步法分支 = `runSummary` + `method` + `inputs`（九字段 strict）+ `accounts`（四角色 strict）+ `figures: processFigures` + `lines`（行 `role` 取 `processCostingRoles`，其余键同 main）。
  - **列表** `runSummary` 只放宽 `sourceType` 枚举，其余键不变。
  - **契约单测**（AC6）：main 上分批法的过账预览 `ok`、`invalid`、冲销预览 `ok`、`reversed`、详情各一份固定样本，用新 schema 解析通过且结果与样本全等；分批法 `ok` 样本加上 `sourceType` 被拒；含 `conversion` 行的分步法冲销预览与分步法过账预览、详情用新 schema 解析通过；分步法行带分批法角色被拒。
- **命令键**：
  - 分批法的 `costingCommandKey` 与 main **逐字节相同**（已过账的 GL-COST-01 运行重试时必须仍命中原运行）；HTTP 测试用 main 上的一条固定请求断言其 `commandKey` 十六进制常量不变。
  - 分步法：`hash(["costing-posting-command-v1", "processCosting", sourceRef, accountingDate, method, 规范化输入, 四角色按 §2 顺序的 [role, code]])`。规范化：金额两位小数；件数与完工率去掉前导零与小数末尾零，无小数部分时不带小数点（如 `"200.500"` → `"200.5"`、`"100.00"` → `"100"`；前导零在输入规则处已被拒绝，规范化不会遇到）；字段按 `processCostingFields` 顺序。只有通过 §2 输入规则后才规范化。
- **其余全部沿用 GL-COST-01 §5**：稳定命令标识与易变预览指纹分开；确认先在写事务内读已提交事实；runId、凭证 id 与回执键由“公司 + 命令标识 + 角色”派生为 v4 形 id；`id_collision`；`already_posted` / `already_reversed` / `stale`；同日复合游标。命令键含来源类型，因此两种来源的派生 id 不会互相碰撞。
- **存储**：不改表。分步法运行的 `inputs_json` 存 `{ "method": M, "inputs": 规范化九字段 }`，`accounts_json` 存四角色；分批法的存法不变。读取时按 `source_type` 解析，解析失败视为数据损坏，抛错，不猜。
- **唯一键**：沿用“公司 + 来源类型 + 批次号 + 期间”。同一批次号可在同一期间分别用于分批法与分步法，各为一次运行。
- **冲销**：按运行的来源类型取 `PROCCOST` adapter 的 `reverse`，生成借贷互换的冲销凭证；其余同 GL-COST-01。

### 6. 迁移

无。实现时须核：`git diff --stat origin/main -- packages/infra/migrations` 为空，`schema_migrations` 最高版本不变。

### 7. AI

**① 过账预览 ✦**：沿用 `costingPosting` 范围，`sourceType = "processCosting"`。`invalid` 时不调用模型。

- 上下文**精确键集**（AC8 对三层键做全等断言）：
  - 顶层：`scope`、`teaching`、`language`、`currency`；`sourceType`、`period`（D1051 已批准）；**`method`**（新的非金额元数据，取 `weightedAverage` / `fifo`，按 D1051 的口径，TL 已确认，见 D1057 ⑥）；`amounts`；`lines`。不发 `jobCount`。
  - `amounts`：`openingWip`、`currentMaterials`、`currentConversion`、`totalCost`、`completed`、`endingWip`、`postedEndingWip`、`roundingAdjustment`，均为两位小数字符串（`roundingAdjustment` 带符号，如 `"-0.01"`、`"0.00"`）。
  - `lines` 每行只含 `{ side, amount, category }`，顺序同 §2。
- **不发送**：件数、完工率、约当产量、单位成本、另一方法的数字、科目代码与名称、`reportGroup`、维度、公司、批次号、运行与凭证 id、记账日期（只发期间）。
- 分批法的上下文键集与 main 相同（回归断言）。
- 指令：`calculator-instructions.ts` 中 `costingPosting` 的说明改为与来源类型无关的写法，或按 `sourceType` 各一句；只改这一条，不动其他范围的指令。
- 演示回答 `infra/src/demo-ai-costing-posting.ts`：分步法按在产品行三态（借 / 贷 / 无此行）分支，尾差不为 0 时加一句；中英 × 教学开关；按 D990 在长度表追加行。

**② 过账后凭证 ✦**：沿用 `journalEntry`，不加字段；上下文 `entry.module = "PROCCOST"`。`demo-ai-journal-entry.ts` 对 `PROCCOST` 增加一个分支，说明这是分步法成本结转凭证；`JOBCOST` 分支不变。

### 8. 测试与端到端

- **核心单测** `core/test/costing-posting-process.test.ts`：
  - §2 四行规则、尾差值域、方法不适用、§3 科目校验（含 `conversion` 的两种合格科目与一种不合格科目）、§5 规范化与命令键；
  - 用例 1–8 的金额为手算常量（D841），不由被测代码生成；
  - 随机输入（≥ 2,000 组合法输入 × 两种方法，跳过不适用）：断言借 = 贷，`roundingAdjustment` ∈ {−0.01, 0}，除第 2 行外非负，零行不出现。
- **HTTP 测试** `infra/test/http/costing-posting-process.test.ts`：
  - 预览 → 过账 → 同请求重试 200 同一 runId；不同请求同键 409 `already_posted`；同输入两次预览指纹相等且确认不误报 `stale`；
  - 凭证经 `GET /api/v1/journals/:id` 可读，`module = "PROCCOST"`，`sourceRef` 为 `PROCCOST:<runId>:posting` / `:reversal`；
  - 同一公司、同一批次号、同一期间：先过账分批法再过账分步法，两者都 201，runId 不同；
  - 分批法回归：main 上固定请求的 `commandKey` 常量不变，且该请求带上 `method` 时 400；
  - 分步法请求缺 `method`、带 `jobs`、带第五个科目角色：400；
  - `method_not_applicable` 的预览与确认都拒绝，无写入；
  - 冲销：预览、确认、重试、`already_reversed`，`journalChain` 恰一条更正边；
  - 手工凭证页对 `PROCCOST` 凭证的更正被拒（既有 module 检查）；
  - 列表同时含两种来源，按既有复合游标翻页。
- **解读测试**：在既有 `infra/test/http/ai-interpret-costing-posting.test.ts` 追加分步法用例：三层键集全等、`invalid` 不调用模型、分批法键集不变。
- **场景测试** `infra/test/scenarios/ma8-process-costing-posting.test.ts`：教学账套用 MA-8 原样输入、加权平均法与四个通用科目过账；断言运行行快照与凭证逐行相等、按科目汇总等于总账该凭证发生额、试算平衡；冲销后四个科目净发生额为 0。
- **GUI 慢测** `infra/test/http/costing-posting-process-gui.slow.test.ts`：真实浏览器只用键盘，满足 PANEL-01 统一判据：
  1. 侧栏进入 → 新建 → 选“分步法” → 填 MA-8 输入 → 选先进先出法 → 选四个科目 → 预览；
  2. 打开 ✦ 面板并关闭；
  3. 过账 → 打开凭证 → 凭证 ✦；
  4. 返回详情 → 冲销预览 → 确认 → “已冲销”。
  - 中英、红绿主题各覆盖；≤ 60 s。既有 `costing-posting-gui.slow.test.ts` 不改即通过（默认仍为分批法）。
- 新测试文件在 `scripts/test-shard-weights.json` 登记权重，用 `node scripts/ci.ts weights-check` 核对。

### 9. 用例（手算常量）

四个科目以 G（产成品）、W（在产品）、R（原材料）、V（加工成本）记。用例 1–6 与 8 已用独立精确分数复算，并在 main `e352cc5` 上以 `processCostingFigures` 核对显示值。

1. **MA-8 加权平均法**（`ma8ProcessCosting`）：总成本 54,480.00，期初 5,480.00（4,000.00 + 1,480.00），完工 44,100.00，期末在产品 10,380.00。
   - 借 G 44,100.00；借 W 4,900.00（10,380.00 − 5,480.00）；贷 R 26,000.00；贷 V 23,000.00。借贷各 49,000.00；尾差 0.00。
2. **MA-8 先进先出法**：完工 43,680.00，期末在产品 10,800.00。
   - 借 G 43,680.00；借 W 5,320.00；贷 R 26,000.00；贷 V 23,000.00。借贷各 49,000.00；尾差 0.00。
3. **期初未全部完工**（`ma8OpeningNotCompleted`，完工 150 件 < 期初 200 件）：
   - 先进先出法：`method_not_applicable`，`reason = "openingNotCompleted"`。
   - 加权平均法：完工 10,192.11，期末在产品 44,287.89。借 G 10,192.11；借 W 38,807.89；贷 R 26,000.00；贷 V 23,000.00。借贷各 49,000.00；尾差 0.00。
4. **在产品减少（贷方）**：期初 200 件、完工率 50%，期初材料 4,000.00、加工 1,480.00；投产 100；完工 300；期末完工率 0；本期材料 2,600.00、加工 2,300.00。两种方法完工都是 10,380.00，期末在产品 0.00。
   - 借 G 10,380.00；贷 W 5,480.00；贷 R 2,600.00；贷 V 2,300.00。借贷各 10,380.00。
5. **尾差**：期初全为 0；投产 3；完工 1；期末完工率 50%；本期材料 300.00、加工 100.01。两种方法相同：总成本 400.01，单位加工成本精确为 50.005，完工精确 150.005 显示 150.01，期末在产品精确 250.005 显示 250.01。
   - 借 G 150.01；借 W 250.00（400.01 − 150.01）；贷 R 300.00；贷 V 100.01。借贷各 400.01。
   - `postedEndingWip` 250.00，`endingWip` 250.01，`roundingAdjustment` −0.01。
6. **本期无完工**（`ma8NoUnitsCompleted`）：投产 10，完工 0，期末完工率 50%，材料 1,000.00、加工 500.00。两种方法相同：完工 0.00，期末在产品 1,500.00。
   - 无 G 行；借 W 1,500.00；贷 R 1,000.00；贷 V 500.00。借贷各 1,500.00。
7. **全为 0**：期初 100 件、完工率 50%、期初成本 0；投产 0；完工 100；期末完工率 0；本期成本 0。
   - 加权平均法：四行全为 0，`nothing_to_post`。
   - 先进先出法：`method_not_applicable`，`reason = "zeroEquivalentUnits"`（方法先于行判定）。
8. **尾差但无在产品行**：期初全为 0；投产 2；完工 1；期末完工率 50%；本期材料 0.01、加工 0.00。两种方法相同：总成本 0.01，完工精确 0.005 显示 0.01，期末在产品精确 0.005 显示 0.01。
   - 借 G 0.01；贷 R 0.01；N = (0.01 − 0.01) − 0 = 0，**无 W 行**；加工为 0，无 V 行。借贷各 0.01。
   - `postedEndingWip` 0.00，`endingWip` 0.01，`roundingAdjustment` −0.01。教学模式开时结果摘要显示尾差说明，关时不显示（AC11）。

## 冲突域

- **专属文件**（随时可改）：`core/src/contracts/costing-posting*.ts`、`core/src/application/costing-posting*.ts`、`core/src/application/ai-interpret-scopes/costing-posting.ts`、`infra/src/http/costing-posting.ts`、`infra/src/storage/costing-postings.ts`、`infra/src/demo-ai-costing-posting.ts`、`infra/src/demo-ai-journal-entry.ts`（只加 `PROCCOST` 分支）、`web/src/CostingPostings.tsx`、`web/src/costing-posting/`、上列测试文件与 `infra/test/support/demo-answer-cases-costing-posting.ts`。
- **共享文件**（只追加或只改本项一条）：`posting-adapters.ts`（追加一行）、`calculator-instructions.ts`（只改 `costingPosting` 一条）、演示回答长度表、`scripts/test-shard-weights.json`。FAMA-33 也会追加其中的 AI 文件与权重表；规则同 D1027 / D1041：后合并者 rebase 后只解决追加行冲突，有冲突解决的 rebase 不走 D1010 ③ 简化复审。
- **不碰**：FA 共享面（教材契约路由枚举、`web/src/app/`、`ui/labels.ts`、走查慢测、写死的样例数）——这是 FAMA-33 的冲突域；`web/src/management/ProcessCosting.tsx` 与 MA-8 契约；迁移；凭证规划器与更正链逻辑。若需改，停下报 PO 与 TL。

## 验收标准

| AC | 内容 | 核验 |
| --- | --- | --- |
| AC1 | §2 四行规则与用例 1–8 的手算常量全部成立；随机输入借 = 贷、尾差 ∈ {−0.01, 0} | 核心单测；`grep -n "49000.00\|400.01\|method_not_applicable\|nothing_to_post" core/test/costing-posting-process.test.ts` |
| AC2 | §3 科目校验：`conversion` 两种合格科目都通过、其他类别 `account_kind`；四角色重复 `account_duplicate`；`manualAllowed = false` 与控制科目被拒；`plan_mismatch` 按四行期望判定 | 核心单测与 HTTP 测试 |
| AC3 | adapter `PROCCOST: []` 已登记；凭证 `module = "PROCCOST"`，`sourceRef` 为 `PROCCOST:<runId>:posting` / `:reversal`；分批法仍为 `JOBCOST` | `grep -n "PROCCOST\|JOBCOST" core/src/application/posting-adapters.ts`；HTTP 测试 |
| AC4 | 无迁移 | `git diff --stat origin/main -- packages/infra/migrations` 为空 |
| AC5 | 幂等与冲销同 GL-COST-01 AC5 / AC6，在分步法上逐项通过；分批法 `commandKey` 回归常量不变；同批次号同期间两种来源可各过账一次 | HTTP 测试 |
| AC6 | 请求 schema 按 `sourceType` 判别且 strict：分批法分支与 main 相同，分步法缺 `method` 或混入分批法字段 400；响应 schema 按 §5 定版：分批法过账预览、冲销预览、`invalid`、`reversed` 与详情的 main 样本原样解析且不得加键，分步法冲销预览含 `conversion` 行可解析 | HTTP 测试；契约单测（§5 列举的样本） |
| AC7 | 场景测试：快照 = 凭证 = 总账发生额；冲销后净额为 0 | `infra/test/scenarios/ma8-process-costing-posting.test.ts` |
| AC8 | ✦ 分步法上下文三层键集与 §7 全等（`toEqual` 键数组）；分批法键集与 main 相同；`invalid` 不调用模型；演示回答三态 × 中英 × 教学开关，长度表已追加 | 解读测试；`demo-ai-answer-limit.test.ts` |
| AC9 | `journalEntry` 对 `PROCCOST` 凭证 `entry.module = "PROCCOST"`，键集与 main 相同 | 解读测试；`git diff origin/main -- packages/core/src/application/ai-interpret-scopes/journal-entry.ts` 为空 |
| AC10 | 新 GUI 慢测全键盘通过，中英、红绿主题都覆盖，≤ 60 s；既有分批法 GUI 慢测不改即通过 | `costing-posting-process-gui.slow.test.ts`；`git diff origin/main -- packages/infra/test/http/costing-posting-gui.slow.test.ts` 为空 |
| AC11 | 教学模式开时显示行来由与尾差说明，关时不显示；尾差说明在结果摘要中，用例 8（无在产品行、R = −0.01）教学开时可见、关时不可见 | 组件测试（用例 8 专项断言）；GUI 慢测 |
| AC12 | MA-8 计算器页不变 | `git diff --stat origin/main -- packages/web/src/management/ProcessCosting.tsx packages/core/src/contracts/process-costing*.ts` 为空 |
| AC13 | 新测试文件都有分片权重 | `node scripts/ci.ts weights-check` |
| AC14 | 首屏与路由打包按 S50 D1057 ⑦ 与 D1056 | bundle-measure 结果写入 PR 正文 |

## 性能考虑

- 九个字段、四行凭证，计算可忽略；`processCostingFigures` 在预览与确认各算一次。
- 不加表、索引与查询；列表仍走 `costing_posting_runs_date`。不设新的性能阈值，既有 Full / Bench 不应退化。

## 预期 bundle 增长

- 不加路由、侧栏项与 shell 文案，首屏预期 ±0。额度（S50 D1057 ⑦，TL 已批准）：单项 ≤ +30 B 抖动，首屏绝对值上限仍为 D1056 的 **154,600 B**（154,418 + FAMA-33 的 150 + 30 = 154,598）。FAMA-33 与 GL-COST-02 不论哪个先合并，后合并者须在当时的 main 上实测，不得超过绝对上限；超出即停下报告 TL。
- `/costing-postings` 路由 chunk 会增长（分步法表单、四角色科目块、标签）；不预设阈值，实测值写入 PR 正文。
- 分步法契约被过账页引用后，若构建器把它与 `/management/process-costing` 抽成共享 chunk，ProcessCosting 路由的变化按 D1036 ④ 举证（先例 D1053 的 job-costing 共享 chunk），不复制代码；其他路由应为 ±0。共用解读面板单项 +400 B 额度同 S49。

## 可读性

- 凭证行表列顺序同 GL-COST-01：角色、科目（代码 + 名称）、借、贷；尾差与其说明放在结果摘要的尾差行下（小字），不放在凭证行表内，因为在产品行可能不存在（用例 8）。
- 方法单选与来源类型单选都有可见标签，键盘可达；错误落在对应字段、方法单选或科目框旁。
- 中英全部走 i18n 键；状态文字加图标，红绿主题下可辨。

## R3

- R3 需要：写总账、新增 adapter。无迁移，不受 Demo 窗口的迁移限制，但窗口内仍守 D480 安静时段。
- 独立 QA 在合并前于候选 head 上验收 AC3、AC5、AC7、AC10。

## 不在范围

- 期初在产品与总账在产品科目余额的核对（科目可能多车间共用）。
- 多步骤（逐步结转 / 平行结转）分步法：MA-8 只有一步。
- 作业成本法的账簿接入。
- 存货子账联动、维度输入、多币种、`scale ≠ 2` 的公司。
- 从 MA-8 计算器页“一键过账”。

## 决定

| 决定 | 内容 | 类别 | 依据 |
| --- | --- | --- | --- |
| D1057 | S50 并行项与 GL-COST-02 设计（照 D1043 / D1049 追加分步法，不加迁移）：<br>⓪ S50 第 ② 项，乙线，与 FAMA-33 并行；按冲突域选出（只改成本结转过账专属文件与 `posting-adapters.ts` 一行，不碰 FA 共享面），S50 无迁移项；<br>① 沿用 `/costing-postings` 与 `costingPosting` 范围，来源类型改为两项单选、默认分批法；方法（加权平均 / 先进先出）必选、不设默认；<br>② 一张凭证四行：借产成品 C、在产品净额 N = (T − C) − O 借或贷、贷原材料与加工成本，零行不生成；平衡恒成立，无倒挤行；期末在产品按 T − C 入账，与显示值的尾差 R ∈ {−0.01, 0} 在预览、详情与 ✦ 中显示，说明放在结果摘要而非在产品行（在产品行可能不存在）；先进先出不适用时 `method_not_applicable`；期初在产品不读账核对；<br>③ 加工成本科目取 GL-COST-01 直接人工或制造费用规则之一，其余三科目为存货类；<br>④ 新模块 `PROCCOST`、adapter `PROCCOST: []`，由运行的来源类型在应用层固定映射模块；<br>⑤ 请求与详情按 `sourceType` 判别；过账预览与冲销预览为 strict 并集，分批法成功分支不加 `sourceType`、与 main 逐字段相同，分步法成功分支带 `sourceType` 与四角色行（§5）；分批法分支、命令键与存法逐字节不变；分步法命令键含方法与规范化输入；`inputs_json` 存 `{method, inputs}`；幂等、派生 id、冲销与游标全部沿用 D1049 ⑥；<br>⑥ ✦ 上下文精确键集见 §7；新增非金额元数据 `method`（TL 已按 D1051 口径确认），不发件数、完工率、约当产量与单位成本；`journalEntry` 不加字段，演示增加 `PROCCOST` 分支；<br>⑦ 首屏单项 ≤ +30 B，上限仍为 D1056 的 154,600 B；与 FAMA-33 后合并者在当时的 main 上实测，超上限即停下报告 TL；路由 chunk 实测写入 PR；<br>⑧ 测试：核心单测（用例 1–8 常量与随机 ≥ 2,000 组）、HTTP、解读、场景（MA-8）、全键盘 GUI 慢测，无迁移测试 | 产品 / 设计（PO 提议；⓪、⑥ 的 `method` 与 ⑦ TL 已确认） | [S50](S50.md)“并行项的选择”；S49 D1043、D1049、D1051；MA-8 D937；迁移 036；S50 D1056 |
