# GL-COST-04 成本过账预览的总账核对（S54）

- 本文设计 D1078（PO 提议，待评审）。排入 [S54](S54.md) 第 ② 项，乙线。
- 基线：main `997123a`。下文的文件、行号与类型是该基线上的实测值；开工时与当时的 main 不符，以实际为准并在 PR 正文写明。
- 只读，不加迁移、不加索引、不改凭证规划器。实现中发现需要其中任一项，停下报 PO 与 TL（D685）。
- 独立 QA：**需要**（改契约与界面，D1010 ②）。

## 来由

成本会计三种方法已能“算 → 进账 → 解读”，但学员过账前看不到两件事（S50 起的“无设计输入”缺口）：
- **分步法**：页面上填的期初在产品，与总账里在产品科目的期初余额是否一致？过账后在产品科目的余额是否等于页面算出的期末在产品？两者不一致说明期初录错、上期没过账，或在产品科目还有别的来源。
- **作业成本法**：本次把各作业成本库分配出去以后，成本库科目还剩多少？剩余不为零说明多分配或少分配，或该科目与别的用途共用。

本任务只**显示**核对结果并用文字说明可能的原因，不自动调整、不阻止过账。分批法不在本任务（S54 D1076 ⑤）。

## 现状（main `997123a`）

- **预览**：`application/costing-posting-command.ts` 第 102 行 `previewPosting`，在 `store.read` 内规划凭证并返回 `previewOutcome(request, evaluation, { lines, fingerprint, existing? })`。
- **契约**：`contracts/costing-posting-schema.ts` 第 136 行 `costingPreviewResultSchema` 是严格对象的并集（分批法 / 分步法 / `activityPreview` / `invalid`）；分步法 `figures` 有八个显示字符串，其中 `openingWip`、`postedEndingWip`。`activityPreview` 在 `contracts/costing-posting-activity-schema.ts` 第 59 行；`activityAccounts` 为 `{ workInProcess, pools[] }`，每条预览行带 `role`（`workInProcess` / `activityPool`）与 `activity` 序号。
- **余额**：`CostingPostingScope = MasterDataRepository & CostingPostingRepository`（`costing-posting-repository.ts` 第 107 行）。`MasterDataRepository` 已有 `reportBalances(company, month, stage)`（先例：`ai-budget-draft.ts` 第 71、79 行），返回逐科目 `ReportRow { opening, debit, credit, closing }`（`domain/reports.ts` 第 9 行）。**不需要新的仓储方法**。
- **成本过账的凭证行** `dimensions: {}`（`costing-posting-plan.ts` 第 63 行附近，规划器可能补派生维度），所以核对按科目合计，不按维度。
- **页面**：`web/src/costing-posting/process-summary.tsx`（59 行）、`activity-summary.tsx`（72 行）、`costing-labels*.ts`；成本过账为懒加载路由。
- **解读**：`costingPosting` / `costingRun` 范围的上下文不含任何总账余额；本任务不改。

## 设计（D1078）

### 1. 计算（同一次只读预览内）

记会计期间 M = `accountingDate` 的月份；在 `previewPosting` 已有的 `store.read` 内调用一次 `repo.reportBalances(company, M, "adjusted")`。对科目 a：

- 期初 B₀(a) = 该行 `opening`；
- 本月过账前期末 C₀(a) = 该行 `closing`。`adjusted` 是报表口径：期初 + 本月除“本月结账凭证”以外的已过账借方 − 贷方（`domain/index.ts` 第 282 行：期间开始前的行，加本月 `kind` 不是 `closing` 的行）。它**不是**“所有阶段”，本月结账凭证的影响不在其中；不按日截止；
- 科目不在返回行中时三者都为 0。

余额一律以“借方为正”的带符号分表示。

**分步法**（科目 w = `request.accounts.workInProcess`）：

| 行 | 总账 | 成本计算 | 差额 = 总账 − 成本计算 |
| --- | --- | --- | --- |
| `opening` 期初在产品 | B₀(w) | O = `figures.openingWip` | B₀(w) − O |
| `afterPosting` 过账后在产品 | C₀(w) + N | P = `figures.postedEndingWip` | C₀(w) + N − P |

- N = 本次预览行中科目 w 的借方合计 − 贷方合计（规划后的行，含舍入调整）。
- 两行差额之差 = （C₀(w) − B₀(w)）−（P − O − N），即本月（按 `adjusted` 口径）w 上**其他凭证的净发生额**（N = P − O 时）。两行差额相等只说明这个净额为 0，**不**说明本月没有其他凭证（可能有相互抵消的借贷），也**不**说明期初来源已被核实；两行差额不同说明净额不为 0。

**作业成本法**：对 `request.accounts.pools` 中每个**不同的**科目 a（按首次出现顺序）：

| 列 | 含义 |
| --- | --- |
| `monthBalance` | C₀(a)，过账前本月期末 |
| `allocated` | K(a) = 本次预览行中科目 a 的贷方合计 − 借方合计 |
| `remaining` | C₀(a) − K(a)，过账后余额 |

- 同一科目被多个作业共用时，K(a) 是这些作业的合计，行只出现一次。
- `remaining` 借方为正：> 0 为少分配（还有成本留在成本库），< 0 为多分配。`remaining` = 0 只说明该科目在模拟分配后净额为 0，不说明成本库只用于本次作业。

### 2. 契约

分步法与作业成本法两个 `ok` 分支各加一个**可选**键 `glCheck`（严格对象）：

```ts
// 带符号金额：借方为正；显示字符串同 `shown`
const signed = shown;
const checkRow = z.strictObject({ ledger: signed, costing: signed, difference: signed });
const processGlCheck = z.strictObject({ account: accountCode, opening: checkRow, afterPosting: checkRow });
const activityGlCheck = z.strictObject({
  pools: z.array(z.strictObject({ account: accountCode, monthBalance: signed, allocated: signed, remaining: signed })).max(MAX_ROWS),
});
```

- 预览带 `existing` 时，无论 `existing.sameCommand` 为 `true` 还是 `false`，都**不返回** `glCheck`：
  - `sameCommand: true`：总账已含本命令的凭证，再加 N 会重复计算；
  - `sameCommand: false`：这是冲突运行（分步法与作业成本法的 `existing` 都是 `{ runId, sameCommand }`，见 `costing-posting-schema-parts.ts` 第 37 行；`{ journalId, sameCommand }` 只属冲销预览，本任务不涉及），不是可用的过账预览；总账含的是另一次运行的凭证，不一定是**本**命令的，核对无从对照。
- 不返回时 `reportBalances` 也不调用（见 AC5）。
- `glCheck` **不进指纹**、不进确认请求、不存入运行记录；运行详情页不变。
- 分批法分支与 `invalid` 不变；冲销预览不变。

### 3. 页面

- 分步法：`process-summary.tsx` 在汇总之后、分录预览之前加“与总账核对”小表（两行，列：项目 / 总账 / 成本计算 / 差额）。
- 作业成本法：`activity-summary.tsx` 加“成本库科目核对”小表（每科目一行，列：科目 / 过账前余额 / 本次分配 / 过账后余额）。
- 金额显示绝对值并用文字标方向：“借 12,000.00”“贷 300.00”“0.00”；差额同样标“借 / 贷”。**不只靠颜色**。
- 差额（或过账后余额）不为 0 时，表下用一句话列出可能原因：
  - 分步法期初：“期初在产品与总账不一致：可能是期初录入有误、上期没有过账，或该科目还有其他来源。”
  - 分步法过账后与期初差额不同：“本月该科目其他凭证的净发生额不为 0。”
  - 作业成本法：“成本库过账后仍有余额：可能是多分配或少分配，或该科目与其他用途共用。”
  - 分步法差额为 0 时显示“一致”（en “Agrees”）；作业成本法 `remaining` 为 0 时显示“过账后余额为 0”（en “Nets to zero after posting”），不写“一致”。
- 核对只提示，**“确认过账”按钮的可用性不变**。
- 文案在 `costing-labels*.ts`（中英各一份），首屏不新增文案。

### 4. 页面的状态转换（S54“防止两次打回”第 1 条）

| 前一状态 | 事件 | 后一状态 | 核对表 |
| --- | --- | --- | --- |
| 无预览 | 预览成功（无 `existing`） | 预览 | 显示 |
| 预览（核对表可见） | 改任一输入 | 待重新预览 | 隐藏（与分录预览同时清除） |
| 预览 | 重新预览返回 `invalid` | 错误 | 隐藏 |
| 预览 | 确认过账成功 | 已过账 | 隐藏（总账已含本次凭证） |
| 无预览 | 预览成功但带 `existing`（`sameCommand` 为 `true` 或 `false`） | 已有记录 / 冲突 | 不显示，且不显示“一致” |

### 5. 教学文本

教学模式开启时，核对表上方一句：“成本计算只用你填的数；总账记录实际过账的凭证。差额为 0 只说明两边的净额相等，不能证明期初来源正确，也不能证明本月没有其他凭证；差额不为 0 时请按下面的原因逐项核对。”关时不显示。

## 冲突域

- **专属**：`core/src/application/costing-posting-command.ts`、`costing-posting-rows.ts`（或新 `costing-posting-gl-check.ts`）；`core/src/contracts/costing-posting-schema.ts`、`costing-posting-activity-schema.ts`；`web/src/costing-posting/**`；对应测试。
- **共用（只追加）**：`scripts/test-shard-weights.json`。
- **不碰**：迁移；`infra` 仓储与 SQL（`reportBalances` 已存在）；凭证规划器；`costingPosting` / `costingRun` 解读范围与解读注册文件；FA 共享面（甲线）；贸易页面（丙线）。

## 验收标准

| 编号 | 验收 | 证据类型 | 平台 | 来源 |
| --- | --- | --- | --- | --- |
| 1 | 分步法：以既有分步法过账测试的样例为基础，在过账月之前给在产品科目补一笔使期初余额等于 O 的凭证 → `opening` 与 `afterPosting` 差额都为 0.00；再在上月补借方 500.00 → 两行差额都为 500.00；改为在本月补贷方 300.00 → `opening` 差额不变（0.00），`afterPosting` 差额 −300.00。每种情形逐键断言 `glCheck` | 单元 / 应用测试 | Linux CI | 新增 `core/test/costing-posting-gl-check.test.ts` |
| 2 | 作业成本法：两个作业用不同成本库，成本库余额等于分配额 → 两行 `remaining` 0.00；其中一个成本库多借 200.00 → 该行 `remaining` 200.00；两个作业共用一个科目 → 只出一行，`allocated` 为两者合计；`pools` 重复项按首次出现顺序去重 | 单元 / 应用测试 | Linux CI | 同 1 |
| 3 | 带 `existing` 的预览没有 `glCheck`；指纹与本任务前同输入的指纹相同（`glCheck` 不进指纹）；确认请求、运行记录与运行详情响应逐键不变；分批法与冲销预览响应不变 | 单元 + HTTP 测试 | Linux CI | `core/test/costing-posting-process.test.ts`、`costing-posting-activity.test.ts`；`infra/test/http/costing-posting-process.test.ts`、`costing-posting-activity.test.ts` 追加 |
| 4 | 端到端：分步法与作业成本法各一条：预览 → 确认过账 → 读明细账，过账后科目余额与预览的 `afterPosting.ledger` / 各行 `remaining` 逐分相等 | 场景测试 | Linux CI | `infra/test/scenarios/ma8-process-costing-posting.test.ts`、`ma7-activity-costing-posting.test.ts` 追加 |
| 5 | 计数替身断言：可核对的分步法或作业成本法预览**恰好**调用一次 `reportBalances`（参数为 `company`、M、`"adjusted"`）；带 `existing`（`sameCommand` 两种取值各一例）、`invalid`、分批法与冲销预览调用**零**次；预览仍在单个 `store.read` 内；零写入：全表哈希与 `total_changes()` 不变 | 单元 + HTTP 测试 | Linux CI | 同 1、3 |
| 6 | 页面：两张核对表按“设计 §3”显示，方向用文字“借 / 贷”；差额非 0 时显示对应原因句，为 0 时显示“一致”；“状态转换”表每行一个组件测试；确认按钮可用性不受核对结果影响；只用键盘可达；中英、红绿主题；缺键测试；390 px 无横溢 | 组件测试 | Linux CI | `web/test/costing-posting-activity.test.tsx`、`costing-posting-lines.test.tsx` 追加（或新 `costing-posting-gl-check.test.tsx`） |
| 7 | 解读不变：`costingPosting` 与 `costingRun` 上下文白名单断言不变，不含 `glCheck` | HTTP 测试 | Linux CI | `infra/test/http/ai-interpret-costing-posting.test.ts`、`ai-interpret-costing-posting-activity.test.ts` |
| 8 | 打包：首屏 ±0；成本过账路由（`CostingPostings` 路由与 chunk）≤ +1,536 B masked gzip（[D1081](S54.md#决定) 专项例外，原 +512 B）；`CostingPostings.css` ≤ +64 B gzip（[D1083](S54.md#决定)，仅用于 390 px 英文“项目”列断行修复；已有共享类能解决时 ±0）；其余路由 / chunk ±0；不以删减可见文案达标；PR 贴最终 head 的 Linux CI 原始数据 | bundle-measure | Linux CI | PR |
| 9 | 独立 QA（D989）：在合并候选 head 上复跑 1、4、6 与 R3，逐行走查“状态转换”表；回执写 40 位 head、命令原文与产物链接 | QA 回执 | Linux CI + Windows Chrome | QA |

## 性能考虑

- 每次预览多一次 `reportBalances`（月度逐科目汇总，既有查询与索引），不加新 SQL、不加索引。PR 贴本地在 2 万行凭证的测试库上预览前后的耗时（各 5 次中位数）；增幅超过 50 ms 停下报 PO。

## 预期 bundle 增长

| 项 | 预算 |
| --- | --- |
| 首屏 | ±0（文案全在懒加载的 `costing-labels*.ts`） |
| 成本过账路由 | ≤ +1,536 B masked gzip（D1081；原 +512 B） |
| `CostingPostings.css` | ≤ +64 B gzip（D1083；已有共享类能解决时 ±0） |
| 其余路由与共享 chunk | ±0 |

## 可读性

- 两张表都写清三列“总账 / 成本计算 / 差额”（作业成本法为“过账前余额 / 本次分配 / 过账后余额”）与借贷方向文字；表名说明对象（“与总账核对：在产品 1405”）。
- 原因句与差额同处一屏，不需要展开。
- **代码**：核对计算放在一个具名纯函数（输入：余额行、预览行、请求科目；输出：`glCheck`），≤ 80 行、嵌套 ≤ 3，可脱离仓储单测；`process-summary.tsx` 与 `activity-summary.tsx` 改后各 ≤ 120 行；新文件各 ≤ 250 行；PR 列出最长三个文件与三个函数（D940）。

## R3 与迁移

- **R3**：需要（界面）。分步法一致 / 不一致各一张；作业成本法一致 / 有余额各一张；中英、红绿主题各一张；390 px 一张。
- **迁移**：不加。

## 不在范围

- 分批法的总账核对；按维度核对；自动生成调整凭证或阻止过账。
- 把核对结果存入运行记录或发给 AI 解读。
- 期初在产品从总账自动带入表单（另议）。

## 决定

| 决定 | 内容 | 类别 | 依据 |
| --- | --- | --- | --- |
| D1078 | GL-COST-04 设计：<br>① 分步法与作业成本法的过账预览增加可选 `glCheck`，在同一次只读预览内调用一次既有 `reportBalances(company, 月份, "adjusted")` 计算，不加仓储方法、SQL、索引或迁移；<br>② 分步法核对在产品科目两行：期初（总账期初 vs 页面期初在产品）与过账后（总账本月期末 + 本次在产品净借方 vs 页面过账后期末在产品）；作业成本法对每个不同的成本库科目给出过账前余额、本次分配与过账后余额；按科目合计，不按维度；余额借方为正，页面用文字“借 / 贷”标方向；<br>③ 带 `existing` 的预览（`sameCommand` 为 `true` 或 `false`）不返回且不读余额；不进指纹、确认、运行记录与解读上下文；<br>④ 只提示原因，不自动调整、不阻止过账；差额为 0 只表示净额相等，不作为期初来源已核实或无其他凭证的证明；`adjusted` 是不含本月结账凭证的报表口径；<br>⑤ 分批法不在本任务；首屏 ±0，成本过账路由 ≤ +512 B | 产品 / 设计（PO 提议） | S50–S53 评审“无设计输入”缺口；GL-COST-02 / 03；S54 D1076 |
