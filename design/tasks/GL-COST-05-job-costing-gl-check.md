# GL-COST-05 分批法过账预览的总账核对（S55）

- 本文设计 D1087（PO 提议，待评审）。排入 [S55](S55.md) 第 ② 项，乙线。
- 基线：main `9107bd5`（GL-COST-04 #830 已合并）。开工时在当时的 main 上重新核对“现状”，不符时以实际为准，并在 PR 正文写明。
- 不加迁移；不改仓储与 SQL。实现中发现需要，停下报 PO 与 TL（D685）。
- 独立 QA：**需要**（改界面与契约，D1010 ②）。

## 来由

GL-COST-04（D1078）让分步法与作业成本法的过账预览显示总账核对；分批法没有（D1076 ⑤：等 GL-COST-04 合并后再定，现已合并）。分批法学员最常问的两个问题正好可以从总账读出：
- 本月的在产品（未完工批次）与总账的在产品科目是否一致——总账若有上月留下的在产品，分批计算里却没有，差额就在这里；
- 原材料、直接人工与制造费用科目过账后还剩多少——制造费用科目剩余不为 0，说明录入的实际制造费用与总账归集的不同，或科目被共用。

## 现状（main `9107bd5`）

- **核对开关**：`core/src/application/costing-posting-command.ts` 第 117 行附近 `const checked = !existing && request.sourceType !== "jobCosting";`。只有 `checked` 为真时才调用一次 `reportBalances(company, period, "adjusted")`。
- **预览返回**：`costing-posting-rows.ts` 的 `previewOutcome` 中，分批法分支返回 `{ status, figures, lines, ...rest }`，不带 `glCheck`；注释写明分批法形状与 GL-COST-01 逐字节相同。
- **契约**：`contracts/costing-posting-schema.ts` 第 138 行 `costingPreviewResultSchema` 的分批法 ok 分支为 `strictObject({ status, figures, lines, fingerprint, existing })`；`existing` 为 `{ runId, sameCommand }`（`schema-parts.ts` 第 37 行）。分步法与作业成本法的 `glCheck` zod 模式在 `schema-parts.ts` 第 41–50 行。
- **纯函数**（`application/costing-posting-gl-check.ts`，GL-COST-04）：
  - `processGlCheck(rows, lines, account, { openingWip, postedEndingWip })`：期初行 = 总账期初 vs `openingWip`；过账后行 = 总账本月期末 + 本次分录对该科目的借方净额 vs `postedEndingWip`；
  - `activityGlCheck(rows, lines, pools)`：按首次出现顺序去重，每个科目 `monthBalance`（本月期末）、`allocated`（本次贷方 − 借方）、`remaining`。
- **分批法分录**（`costing-posting-lines.ts` `allLines`）：借 在产品 = 未完工批次成本、借 库存商品 = 完工未售、借 主营业务成本 = 调整后销售成本（多分配时在贷方），贷 原材料 = 直接材料合计、贷 应付职工薪酬（人工）= 直接人工合计、贷 制造费用 = 实际制造费用。金额为 0 的行不出现。
- **页面**：`web/src/costing-posting/posting-form.tsx`（236 行）的 `PreviewBody`（第 37–86 行）：分批法分支先渲染 `JobCostingResult`，再渲染 `PostingLines`。核对表组件在 `gl-check-tables.tsx`（130 行）。

## 设计（D1087）

### 0. 前置：#833 修复 main Full 的 390 px 横向滚动（已满足）

- **现象**：main `9107bd5` 的 Full（[48195439041](https://github.com/lingshf/ai-native-erp/actions/runs/48195439041)）browser shard 6 失败：`costing-posting-activity-gui.slow.test.ts` 与 `costing-posting-process-gui.slow.test.ts` 的 “company B, en/green, teaching false” 用例，`expectGlCheckReadable`（`infra/test/support/costing-gl-check-gui.ts` 第 38 行）报核对表在 390 px 横向溢出（activity 373/356 px，process 367/356 px）；逐字母断行断言通过。
- **修复**：TL 已派 [#833](https://github.com/lingshf/ai-native-erp/pull/833)（按 D1083）。其在 head `159a1f2` 上的手动 Full [48197424878](https://github.com/lingshf/ai-native-erp/actions/runs/48197424878) 成功。本任务不另开修复 PR、不另设修复预算。
- **前置条件（已满足）**：#833 已合并为 `da9b55d6fff3e5b4c5247798a79425d63cf9f491`，main push Full [48199397611](https://github.com/lingshf/ai-native-erp/actions/runs/48199397611) 全绿。GL-COST-05 的分支基于该提交或更新的 main。

### 1. 核对内容

分批法预览（无 `existing` 时）增加一个可选键 `glCheck`：

```
glCheck: {
  workInProcess: ProcessGlCheck,          // 复用 GL-COST-04 的形状
  transfers: ActivityGlCheckPool[]        // 至多 3 项，复用 GL-COST-04 的行形状
}
```

- `workInProcess` = `processGlCheck(rows, lines, accounts.workInProcess, { openingWip: "0.00", postedEndingWip: figures.workInProcess })`。分批法没有期初在产品的输入，所以成本计算一侧的期初恒为 0（教学样例 MA-15 的口径）；总账若有期初在产品，差额就显示出来。
- `transfers` = `activityGlCheck(rows, lines, [accounts.rawMaterials, accounts.labour, accounts.overhead])`：恒为 3 行，顺序为原材料、直接人工、制造费用；表头“本次转出”对应 `allocated`。分批法的科目校验（`roleChecked` → `costingAccountIssues`）要求人工为贷方正常的负债类科目、制造费用为借方正常的资产或费用类科目，且三个科目代码不得重复（重复给 `account_duplicate`），所以有效预览里三者互不相同。
- 余额读取：沿用一次 `reportBalances(company, period, "adjusted")`；`costing-posting-command.ts` 的条件改为 `const checked = !existing;`，不新增读取。
- **带 `existing` 的预览**：不带 `glCheck`，也不读余额（读取次数为 0，同 GL-COST-04）。`existing.sameCommand` 为真（同一命令已过账）与为假（同期已有不同命令的过账，冲突）两种都如此。
- `glCheck` 不进指纹、确认、运行记录与运行详情，也不进 AI 上下文（`costingPosting` 白名单不变）；不阻止过账。
- 本项修订 GL-COST-01“分批法形状逐字节不变”的约定：**只**对预览 ok 分支多一个可选键；确认、运行记录与运行详情的形状不变。契约的分批法 ok 分支加 `glCheck: jobGlCheckSchema.optional()`。

### 2. 页面

- `PreviewBody` 的分批法分支在 `JobCostingResult` 与 `PostingLines` 之间渲染核对表，只在预览是最新的（`fresh`）时显示，同 GL-COST-04。
- 复用 `gl-check-tables.tsx` 的两张表与列顺序：在产品表（行：期初 / 过账后；列：总账 / 成本计算 / 差额），转出表（列：科目 / 本月余额 / 本次转出 / 过账后余额；恒为原材料、直接人工、制造费用三行）。
- **差额说明**（不为 0 时以文字显示，不只靠颜色）：
  - 在产品期初差额 ≠ 0：“总账有期初在产品，分批计算没有：可能是上月未完工的批次，或其他来源的分录。”
  - 过账后差额 ≠ 期初差额：“本月该科目还有其他分录，净额不为 0。”
  - 制造费用行过账后余额 ≠ 0：“录入的实际制造费用与总账归集的不同，或该科目本月还有其他分录。”
  - 原材料行过账后余额 < 0：“本次领用超过总账余额。”
  - 直接人工行：不加说明。
- 差额为 0 时在产品行显示“一致”；转出行过账后余额为 0 显示“过账后余额为 0”。
- `posting-form.tsx` 改后 ≤ 250 行，超出则把分批法分支拆为子组件。

### 3. 样例与用例（手算）

样例：预算制造费用 10,000.00，预算工时 1,000，分配率 10.00；实际制造费用 1,150.00。

| 批次 | 状态 | 直接材料 | 直接人工 | 工时 | 分配制造费用 | 合计 |
| --- | --- | --- | --- | --- | --- | --- |
| J1 | 已售 | 2,000.00 | 1,000.00 | 50 | 500.00 | 3,500.00 |
| J2 | 完工 | 1,500.00 | 800.00 | 40 | 400.00 | 2,700.00 |
| J3 | 在产 | 600.00 | 300.00 | 20 | 200.00 | 1,100.00 |

合计：直接材料 4,100.00、直接人工 2,100.00、分配 1,100.00；少分配 50.00，调整后销售成本 3,550.00。分录：借 在产品 1,100.00 / 库存商品 2,700.00 / 主营业务成本 3,550.00；贷 原材料 4,100.00 / 人工 2,100.00 / 制造费用 1,150.00；两边各 7,350.00。

| 用例 | 总账（本月，过账前） | 在产品 期初：总账 / 计算 / 差额 | 在产品 过账后：总账 / 计算 / 差额 | 转出行（本月余额 / 本次转出 / 过账后） |
| --- | --- | --- | --- | --- |
| 1 一致 | 原材料借 5,000；人工借 2,100；制造费用借 1,150；在产品 0 | 0 / 0 / 0 | 1,100 / 1,100 / 0 | 原材料 5,000 / 4,100 / 900；人工 2,100 / 2,100 / 0；制造费用 1,150 / 1,150 / 0 |
| 2 上月在产 | 同 1，另在产品期初借 400 | 400 / 0 / 400 | 1,500 / 1,100 / 400 | 同 1 |
| 3 制造费用不符 | 同 1，制造费用借 1,200 | 同 1 | 同 1 | 制造费用 1,200 / 1,150 / 50；变体 1,100 → 1,100 / 1,150 / −50 |
| 4 领用超额 | 同 1，原材料借 4,000 | 同 1 | 同 1 | 原材料 4,000 / 4,100 / −100，显示“超过总账余额” |
| 5 本月其他分录 | 同 1，本月另有贷 在产品 300 | 0 / 0 / 0 | 800 / 1,100 / −300 | 同 1；显示“本月该科目还有其他分录” |
| 6 科目重复（拒绝） | 人工与制造费用填同一科目代码 | — | — | 预览返回 `{ status: "invalid", issues }`，含 `accounts.overhead` 的 `account_duplicate`（`costingAccountIssues`），无 `glCheck`；余额读取次数为 0；页面无核对表 |
| 7 已过账 | 同 1，同一命令已过账（`existing.sameCommand` 为真） | — | — | 不带 `glCheck`；余额读取次数为 0 |
| 7b 冲突 | 同 1，同期已有不同命令的过账（`existing.sameCommand` 为假） | — | — | 不带 `glCheck`；余额读取次数为 0 |

### 4. 状态转换

| 前一状态 | 事件 | 后一状态 | 核对表 |
| --- | --- | --- | --- |
| 无预览 | 预览成功（无 `existing`） | 预览 | 显示 |
| 预览 | 改任一输入 | 预览已过期 | 隐藏（同 GL-COST-04） |
| 预览已过期 | 再次预览成功 | 预览 | 显示新的核对 |
| 无预览 | 预览成功，`existing.sameCommand` 为真 | 已过账提示 | 不显示，不读余额 |
| 无预览 | 预览成功，`existing.sameCommand` 为假 | 冲突提示（既有逻辑） | 不显示，不读余额 |
| 无预览 | 预览返回 `invalid`（如 `account_duplicate`） | 既有问题提示 | 不显示，不读余额 |
| 预览 | 预览失败（4xx / 网络 / 5xx） | 既有逻辑 | 隐藏 |
| 预览 | 确认成功 | 回执 | 不显示 |

## 冲突域

- **专属**：`core/src/application/costing-posting-command.ts`、`costing-posting-rows.ts`、`costing-posting-gl-check.ts`（只增分批法函数）、`contracts/costing-posting-schema.ts`、`schema-parts.ts`、`contracts/costing-posting-gl-check.ts`（只增类型）；`web/src/costing-posting/**`；对应测试。新测试文件在 `scripts/test-shard-weights.json` 追加权重（D821）。
- **不碰**：迁移、仓储与 SQL；`costingPosting` 解读范围与解读注册文件；FA 共享面（甲线）；`web/src/ledger-reports/**`（丙线）；分步法与作业成本法核对的既有输出（逐字节不变）。

## 验收标准

| 编号 | 验收 | 证据类型 | 平台 | 来源 |
| --- | --- | --- | --- | --- |
| 1 | 用例 1–5 的每个数逐格断言（`workInProcess` 两行各三值；`transfers` 恰 3 行、顺序原材料 / 人工 / 制造费用、每行三值）；用例 6 为 `invalid` 且 issues 含 `accounts.overhead` 的 `account_duplicate`，无 `glCheck` | 单元测试 | Linux CI | `core/test/application/costing-posting*.test.ts` |
| 2 | 读取次数：无 `existing` 的分批法预览恰一次 `reportBalances(…, "adjusted")`；用例 6、7、7b 为 0 次；分步法与作业成本法读取次数不变 | 单元测试 | Linux CI | 同 1 |
| 3 | 契约：预览 ok 分支 `glCheck` 可选且严格；确认、运行记录、运行详情的 zod 模式与输出不变（既有快照或逐键断言不改）；指纹与不带 `glCheck` 时相同 | 单元 + HTTP | Linux CI | 同 1；`infra/test/http/costing-posting*.test.ts` |
| 4 | AI：`costingPosting` 上下文白名单断言不改仍通过；序列化上下文不含 `glCheck` 的任何键 | HTTP 测试 | Linux CI | 既有 |
| 5 | 端到端：场景测试用样例过账前预览，再过账，过账后明细账在产品科目余额等于预览的 `afterPosting.ledger`，三个转出科目余额等于各自 `remaining` | 场景测试 | Linux CI | `infra/test/scenarios/**` |
| 6 | 页面：§4 状态转换表每行一个组件测试；用例 2、3、4、5 的差额说明文字各出现一次且仅在差额不为 0 时出现；转出表恰 3 行；只用键盘可达；中英、红绿主题；缺键测试 | 组件测试 | Linux CI | `web/test/costing-posting*.test.tsx` |
| 6b | 390 px 可读性：分批法真实 Chrome 慢测（新文件或追加到既有成本过账 GUI 慢测）中英两种语言都调用 `expectGlCheckReadable`：核对表无横向滚动，且单元格内的词不被拆行 | 真实浏览器慢测 | Linux Full | `infra/test/http/costing-posting*-gui.slow.test.ts` |
| 6c | 合并前在最终 PR head 上手动触发 Full（OPS-02 / D869）全绿，PR 贴运行链接 | CI 运行 | Linux Full | PR |
| 7 | 打包：按下“预期 bundle 增长”；PR 贴最终 head 的 Linux CI 原始数据 | bundle-measure | Linux CI | PR |
| 8 | 文档：`docs/user/` 成本过账一节写明分批法也显示总账核对及差额含义 | 文档评审 | — | PR |
| 9 | 独立 QA（D989）：在合并候选 head 上复跑 5、6 与 R3，逐行走查 §4 表，并由独立 QA 本人在真实 Windows Chrome 中对该 head 手工走一遍用例 1 与 2（[D1084](S54.md#决定)）；回执写 40 位 head、浏览器版本、步骤、截图、命令原文与产物链接 | QA 回执 | Linux CI + Windows Chrome | QA |

## 性能考虑

- 不新增读取：分批法与另两种方法一样只读一次本月 `adjusted` 余额，`reportBalances` 是既有的一次全科目聚合；核对是至多 4 个科目的线性运算。不另设基准。

## 预期 bundle 增长

| 项 | 预算 |
| --- | --- |
| 首屏 | **±0** |
| `CostingPostings` 路由与 chunk | 各 ≤ +512 B（复用 GL-COST-04 的表与文案；新增的是四条差额说明与分批法行头，中英）。D1081 / D1083 只适用于 GL-COST-04，不延用 |
| `CostingPostings.css` | ±0（复用 GL-COST-04 的样式） |
| 其余路由与 chunk | ±0 |

## 可读性

- 核对表放在批次结果之后、分录之前：学员先看批次怎么算，再看与总账是否一致，最后看要过的分录。
- 表头与列顺序同 GL-COST-04；借贷方向随金额符号显示为文字（“借方 / 贷方”），不只靠颜色。
- 差额不为 0 时用一句话写可能原因（§2），不写“错误”。
- **代码**：分批法核对放在具名函数 `jobGlCheck`（≤ 80 行，嵌套 ≤ 3）；`posting-form.tsx` 改后 ≤ 250 行；新文件 ≤ 250 行；PR 列出最长三个文件与三个函数（D940）。

## R3 与迁移

- **R3**：需要（界面）。用例 1、2、3 各一张；中英、红绿主题各一张；390 px 一张。
- **迁移**：不加。

## 不在范围

- 自动生成调整分录；分批法的期初在产品输入；按批次或维度的核对。
- 改分步法与作业成本法的核对。

## 决定

| 决定 | 内容 | 类别 | 依据 |
| --- | --- | --- | --- |
| D1087 | GL-COST-05 设计：<br>⓪ 前置：`9107bd5` main Full 的 390 px 横向溢出由 TL 派的 #833（D1083）修复，已合并为 `da9b55d6` 且 main push Full 全绿；本 PR 基于该 main，不另设修复 PR 与预算；<br>① 分批法预览（无 `existing`）加可选 `glCheck = { workInProcess, transfers }`：在产品复用 `processGlCheck`，成本计算期初恒为 0、过账后为未完工批次成本；转出复用 `activityGlCheck`，恒为原材料、人工、制造费用 3 行（科目校验保证互不相同，重复为 `account_duplicate`）；<br>② 沿用一次 `reportBalances(…, "adjusted")`；带 `existing`（`sameCommand` 真或假）或科目校验失败时不读；<br>③ `glCheck` 不进指纹、确认、运行记录与 AI 上下文，不阻止过账；只对预览 ok 分支修订 GL-COST-01 的“分批法形状不变”；<br>④ 页面复用 GL-COST-04 两张表，差额以文字说明原因；<br>⑤ 首屏 ±0，`CostingPostings` 路由与 chunk 各 ≤ +512 B，CSS ±0；D1081 / D1083 不延用 | 设计（PO 提议） | S55 D1085；D1076 ⑤；D1078 |
