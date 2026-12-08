# AI-22 解读扩展：成本结转运行详情（S52 第 ② 项）

- 来源：[S51](S51.md) 的 S52 候选 D1061（高优先级，AI-native 缺口）；本文设计 D1067（PO 提议，待评审）。排入 [S52](S52.md) 第 ② 项，乙线。
- 基线：main `2d59c71`（S51 全部合并，含 GL-COST-03 作业成本法过账）。开工时在当时的 main 上重新核对“现状”，不符时以实际为准，并在 PR 正文写明。
- 不加迁移；实现中发现需要迁移、新索引或改凭证规划器，停下报 PO 与 TL（D685）。
- 独立 QA：**需要**（新增界面入口与新范围，D1010 ②）。

## 来由

成本结转过账页里，只有“新建过账”的预览块有 ✦（`costingPosting`，GL-COST-01 D1051）。已过账的运行详情（分批法、分步法、作业成本法三种）没有任何 AI 界面。学员打开一张已记录的运行，最常问的是：“这张凭证借了什么、贷了什么，为什么这样结转”和“冲销以后这笔成本去哪了”，现在只能回到新建页重新填一遍输入才能问。v0.36.0 Demo 场景 36 因此要以 `noBadge` 豁免 AI 检查（[脚本说明](../../docs/demo/v0.36.0/scripts/README.md)）。

D1061（TL 裁定）：交付 ✦ 解读入口，不以普通说明文字代替；按 `sourceType` 通用，一处覆盖三种成本法；在演示 AI 下显示 Demo AI 徽标，交付后场景 36 无条件撤销豁免。

## 现状（main `2d59c71`）

- 运行详情：`web/src/costing-posting/run-detail.tsx`（97 行；`RunView` 依次是标题 h2、记账日期与状态行、`Journals`、`RunBody`、[冲销]），`run-body.tsx`（111 行）按 `sourceType` 分派三种来源块。
- 唯一的成本 ✦：`posting-form.tsx` 第 95 行 `InterpretButton`，`scope: { kind: "costingPosting", inputs: { ...request } }`。
- 范围 `costingPosting`：`core/src/application/ai-interpret-scopes/costing-posting.ts`（219 行）。上下文按 `sourceType` 三种键集（`JobCostingPostingContext` / `ProcessCostingPostingContext` / `ActivityCostingPostingContext`），每行只发 `side`、`amount`、`category`；不发科目代码或名称、公司、运行或凭证 id、记账日期、作业明细（D1051、D1057 ⑥、D1060）。说明文本 `costingPostingInstructions`（第 187 行），由 `calculator-instructions.ts` 第 41 行注册。
- 运行读取：`core/src/application/costing-posting-runs.ts` 的 `costingRunDetail(repo, company, runId)`（第 74 行）。它校验 `costingRunIdSchema`，未知运行抛 `NOT_FOUND`；从存储的输入重算 `figures`（`jobCostingFigures` / `processPosting` / `activityPosting`），读存储的行。`reversalJournalId` 非空即已冲销。
- 按 id 读取的先例：`fxRevaluation`（`ai-interpret-scopes/fx-revaluation.ts`）。未知运行 `NOT_FOUND`；`month` 与运行月份不符为 `INVALID_INPUT`；上下文带 `reversed` 布尔值。
- 演示回答：`infra/src/demo-ai-costing-posting.ts`，由 `demo-ai-interpret.ts` 第 112 行分派。
- 解读范围 44 个（`git grep -c 'kind: z.literal(' -- packages/core/src/contracts/ai-interpret.ts`）。FAMA-35 也加一个范围，后合并者把总数再加一。

## 设计（D1067）

### 1. 范围 `costingRun`

- 请求 `{ kind: "costingRun", runId }`，与其他解读请求一样带 `company`、`month`、`teaching`、`language`。`runId` 按 `costingRunIdSchema` 校验，不合规 → 400。
- 服务端调用 `costingRunDetail` 读取运行：
  - 未知运行 → 404；
  - `month` ≠ 运行的 `period` → 400（同 `fxRevaluation`）；
  - 运行所在期间已关账，照常可解读（只读）；
  - 运行用到的科目在过账后被停用，照常可解读：`costingRun` 不调用 `evaluateCostingPosting`，不重新校验科目是否启用、角色是否合规，也不重新校验历史凭证；科目类别照常从科目主数据读取，停用不影响读取。
- **为什么按 id 读，不复用 `costingPosting` 带输入重算**：
  - 已记录的运行以存储为准；
  - `costingPosting` 的 AI 路径会用 `evaluateCostingPosting` 重算并校验科目，运行用到的科目被停用后，它返回拒绝上下文（`refused`）。过账后停用科目是既有回归场景（`infra/test/http/costing-posting.test.ts` 的 GL-COST-01 AC5），历史运行仍要能解读；
  - 前端不必重发输入；
  - “已冲销”只有存储里才有。
  - 注：`costingPosting` 的 AI 路径不检查记账期间，期间关账不是它失效的原因。

### 2. 上下文（只发这些键）

- 键集与 `costingPosting` 同一 `sourceType` 的键集**完全相同**，只有两处不同：
  - `scope` 为 `"costingRun"`；
  - 多一个键 `reversed: boolean`（`reversalJournalId !== null`）。
- 金额取自 `costingRunDetail` 重算的 `figures`，键名、顺序与 `costingPosting` 相同；分批法的 `jobCount` 取存储输入的作业数；分步法的 `method` 取运行的方法；作业成本法发 `totalCost`、`allocatedShown`、`roundingAdjustment`。
- `lines` 按存储的 `lineNo` 顺序，取过账凭证的行（不是冲销凭证的行），每行只发 `side`、`amount`、`category`（科目类别取自科目主数据，同 `costingPosting` 的 `contextLines`）。
- 实现：把 `costingPosting` 的“figures → amounts”与行映射提为两个共用函数，两种范围调用同一份。
- **值相等的适用条件**（AC2）：同一张运行的 `costingRun` 上下文去掉 `scope` 与 `reversed` 后，与用该运行的原输入请求 `costingPosting` 得到的上下文逐键相等。只在下面三条同时成立时要求相等：
  - 两次请求的 `language` 与 `teaching` 相同；
  - 公司及科目元数据（币种、小数位、科目类别）在两次请求之间未变；
  - 原输入请求 `costingPosting` 仍得到有效上下文，即没有 `refused`。
- 条件不成立时（例如科目已停用，`costingPosting` 返回 `refused`），不比较值，`costingRun` 照常按存储作答；不得为了追求相等而重新校验历史凭证或拒绝解读。
- 键集（§2 第一条）与下面的“不发”清单无条件成立，不受上述条件限制。
- **不发**：运行 id、凭证 id、冲销凭证 id、`sourceRef`（批号）、记账日期、记录时间、科目代码与名称、维度、公司，以及 `costingPosting` 已不发的全部内容。期间只发 `period`。
- 面板披露（`interpret-labels-costing-run.ts`，懒加载）逐字段对应上述键，并写明“运行号、批号、凭证号与记账日期不发送”。

### 3. 说明文本

- `costingRunInstructions` = `costingPostingInstructions` 全文 + 两句：
  - “这是一张已记录的运行，金额以记录为准。”
  - “`reversed` 为 true 时，原凭证已被一张借贷相反的冲销凭证抵消，成本回到结转前的科目；说明这一点，不要建议再次冲销。”
- 英文同义。在 `calculator-instructions.ts` 或范围注册表中追加一条（只追加）。

### 4. 入口

- 位置：`run-detail.tsx` 中 `RunView` 的标题 h2 所在行，与 h2 同行右侧（窄屏换到下一行）。文案“解读这次结转”（en “Explain this posting”），带 ✦。
- 每次打开详情都显示；运行读取失败或加载中不显示。已冲销的运行照常显示。
- 组件懒加载，同 `posting-form.tsx` 用法（`InterpretButton` 已在 `_interpret-button.js` 共享块，不进首屏）。
- 演示 AI 下面板显示 Demo AI 徽标（共用面板既有行为，不改面板）。

### 5. 演示回答（`infra/src/demo-ai-costing-run.ts`）

- 三种来源 × 已冲销 / 未冲销 × 中英 × 教学开 / 关；各引用代表金额（分批法：完工成本与差异处理后的销售成本；分步法：完工转出与期末在产品；作业成本法：作业成本合计与尾差）。
- 已冲销时说明“原凭证已被冲销凭证抵消，成本回到结转前的科目”，不建议再次冲销；未冲销时不出现“冲销”一词以外的操作建议。
- 教学开时有“会计原理”段（结转方向的道理），关时无。
- D990 长度表追加：三种来源 × 两种状态 × 中英 × 教学开 / 关，以及分步法与作业成本法各一组上限输入的运行，每条 ≤ 1,200 字符。
- `demo-ai-interpret.ts` 分派追加一行。

### 6. Demo 场景 36

- 本项不改 `docs/demo/v0.36.0/`（v0.36.0 预演照旧豁免，D1061）。
- 交付后，下一版 Demo 计划的场景 36 在运行详情打开该 ✦、等待演示回答、做徽标检查，不再用 `noBadge`。版本管理排该版 Demo 时引用本条，PO 在该版 Demo 计划中写明。

## 冲突域

- **专属文件**：`ai-interpret-scopes/costing-run.ts`（新）、`costing-posting.ts`（提出共用函数）、`web/src/costing-posting/run-detail.tsx`（标题行加入口）、`web/src/ai-interpret/interpret-labels-costing-run.ts`（新）、`infra/src/demo-ai-costing-run.ts`（新），以及对应测试。新测试文件在 `scripts/test-shard-weights.json` 追加权重（D821）。
- **与 FAMA-35 同碰（只追加）**：`contracts/ai-interpret.ts` 范围并集、`calculator-instructions.ts` 或范围注册表、`interpret-labels-calculators.ts`（若披露文案在此注册）、`demo-ai-interpret.ts` 分派、D990 长度表、`docs/user/ai.md` 范围总数、`scripts/test-shard-weights.json`。后合并者 rebase 后只解决追加行冲突，并把范围总数再加一；有冲突解决的 rebase 不走 D1010 ③ 简化复审（D1027 / D1041）。
- **与 REFAC-47 不相交**：不动 `ui/labels.ts` 与 `ui/*-labels.ts`；新文案只进 `costing-labels.ts` / `costing-labels-en.ts`（路由本地）与披露文件。
- **不碰**：迁移；过账、冲销与凭证规划器；`posting-form.tsx` 的 ✦；共用解读面板组件与 `ai-interpret.css`；FA 共享面。

## 验收标准

| 编号 | 验收 | 证据类型 | 平台 | 来源 |
| --- | --- | --- | --- | --- |
| 1 | 范围接受与拒绝：`costingRun` + 合规 `runId` 被接受；`runId` 不合规、多余键 → 400；未知运行 → 404；`month` ≠ 运行期间 → 400；四种拒绝的 `adapter.calls` 都为空 | HTTP 测试 | Linux CI | 新增 `ai-interpret-costing-run*.test.ts` |
| 2 | 上下文：三种来源各一张运行，顶层键集严格等于对应 `costingPosting` 键集 + `reversed`（无条件）；在 §2“值相等的适用条件”成立时（同语言与教学设置、元数据未变、原输入请求 `costingPosting` 无 `refused`），去掉 `scope` 与 `reversed` 后与该上下文逐键相等；冲销后 `reversed` 为 true、`lines` 不变（仍是过账凭证的行）；上下文序列化文本不含运行 id、凭证 id、`sourceRef`、记账日期与任一科目代码 | HTTP 测试 | Linux CI | 同 1 |
| 3 | 历史可读：<br>(a) 运行所在期间关账后，`costingRun` 解读仍 200，上下文与关账前相等；<br>(b) 反例：仿 `costing-posting.test.ts` 的 GL-COST-01 AC5，过账后停用运行用到的科目，再用原输入请求 `costingPosting` 解读：HTTP 200，响应体为 `{ status: "invalid", issues: [...] }` 且 `issues` 含 `account_inactive`，该调用不增加 `adapter.calls`（HTTP 契约不改）；同一时刻 `costingRun` 解读仍 200，测试捕获的 `adapter` 上下文与停用前捕获的逐键相等，键集不变；<br>(c) 停用后两次请求都零写入 | HTTP 测试 | Linux CI | 同 1 |
| 4 | 零写入：解读一次，全表哈希与 `total_changes()` 不变 | HTTP 测试 | Linux CI | 同 1 |
| 5 | 页面：三种来源的运行详情标题行都有“解读这次结转”；点击后请求体为 `{ kind: "costingRun", runId }`，不含输入；已冲销运行仍显示；加载中与读取失败不显示；只用键盘可打开与关闭面板；中英、红绿主题；缺键测试 | 组件测试 | Linux CI | 新增 `web/test/costing-run-interpret.test.tsx` |
| 6 | 披露：面板逐字段列出发送键，写明运行号、批号、凭证号与记账日期不发送；中英 | 组件测试 | Linux CI | 同 5 |
| 7 | 演示回答：每种来源各引用两个代表金额（中英）；已冲销含冲销说明且不建议再次冲销；教学关时无“会计原理”；D990 长度表按 §5 追加，每条 ≤ 1,200 字符 | 单元测试 | Linux CI | 新增；D990 长度表 |
| 8 | 走查：成本走查慢测在已有的“过账 → 冲销”步骤之后，在运行详情只用键盘打开 ✦，回答引用该运行金额并含冲销说明，面板满足 PANEL-01 并显示 Demo AI 徽标；真实 Chrome 390 px 无横溢 | 走查慢测 | Linux CI | `infra/test/http/costing-posting-gui.slow.test.ts`（分批法，`reverse` 之后）追加；分步法与作业成本法的两个 GUI 慢测各追加“详情打开 ✦ 见徽标”一步，不重复冲销 |
| 9 | 打包：按下“预期 bundle 增长”实测，PR 贴 Linux CI 原始数据 | bundle-measure | Linux CI | PR |
| 10 | 文档：`docs/user/ai.md` 新增一行并写合并时的范围总数（附 grep）；[AI 史诗](AI-NATIVE-epic.md) §4 加 AI-22 行；`docs/user/` 成本过账一节写明运行详情可解读 | 文档评审 | — | PR |
| 11 | 独立 QA（D989）：在合并候选 head 上复跑验收 5、8 与 R3；回执写 40 位 head、命令原文与产物链接 | QA 回执 | Linux CI + Windows Chrome | QA |

## 性能考虑

- 一次解读读一张运行与它的行（分批法至多 `JOB_COSTING_MAX_ROWS` = 5 个作业，作业成本法至多 `ACTIVITY_COSTING_MAX_ROWS` = 10 个作业，行数有上限），与打开详情同一读取量，不另设基准；HTTP 测试断言 `costingRunDetail` 每次解读只调用一次。
- 科目类别一次读出全部用到的科目，不逐行查询。

## 预期 bundle 增长

| 项 | 预算 |
| --- | --- |
| 首屏 | **±0**（新代码全部懒加载；不改 `ui/labels.ts`） |
| `src/CostingPostings.tsx` 路由合计 | ≤ +1,024 B（入口一行、两条路由本地文案与懒加载调用） |
| 共用解读面板 | ≤ +450 B（只追加披露文案，D1052）；`_interpret-button.js` ±0 |
| 其余路由 | ±0 |

- 不从别的路由抽取代码，不适用 D1063 / D1064。

## 可读性

- **入口**：按钮与标题同行，用户先看到是哪一次结转，再看到能问什么；文案说明对象（“这次结转”），不只写“解读”。
- **回答结构**：先一句话说这张凭证做了什么（借什么、贷什么、多少），再按凭证行顺序解释每一行的来源，最后说状态（已冲销 / 有效）。金额与页面一致，带千分位。
- **已冲销**：回答第一段就说明“已冲销”，不让学员读完才知道凭证已经无效。
- **教学模式开启时**：解释为什么这样结转（成本流转顺序）；关时只说数字与去向。
- **代码**：新范围文件 ≤ 250 行，具名函数各 ≤ 80 行、嵌套 ≤ 3；`costing-posting.ts` 提取共用函数后行数不增加；PR 列出最长三个文件与三个函数（D940）。

## R3 与迁移

- **R3**：需要（界面）。三种来源各一张详情带 ✦ 的截图；已冲销运行的回答一张；中英、红绿主题各一张；390 px 一张。
- **迁移**：不加。

## 不在范围

- 运行列表的聚合 ✦；冲销对话框内的 ✦。
- 修改新建过账预览的 ✦ 或其上下文。
- 改 v0.36.0 Demo 脚本（场景 36 的撤销豁免属于下一版 Demo）。

## 设计自查

- 一处覆盖三种成本法：是，按 `sourceType` 分派既有键集，不按方法各写一套。
- 与 `costingPosting` 同一口径：在 §2 的适用条件下，AC2 的逐键相等断言保证不漂移；条件外（如科目已停用），AC3 (b) 保证历史仍可读。
- 隐私：比 `costingPosting` 只多一个布尔值，不多发标识符。

## 决定

| 决定 | 内容 | 类别 | 依据 |
| --- | --- | --- | --- |
| D1067 | AI-22 成本结转运行详情 ✦ 设计：<br>① 新范围 `{ kind: "costingRun", runId }`，按 id 读已记录的运行；未知 404，`month` 与运行期间不符 400，关账后与停用科目后仍可读，不重新校验历史凭证；<br>② 上下文键集与同一 `sourceType` 的 `costingPosting` 相同，只把 `scope` 改为 `costingRun` 并加 `reversed`；行取过账凭证的行；不发运行 / 凭证 id、批号与记账日期；两种范围共用金额与行映射函数；同语言与教学设置、元数据未变且原输入的 `costingPosting` 无 `refused` 时，去掉两处差异后逐键相等；键集与不发清单无条件成立；<br>③ 说明文本复用 `costingPostingInstructions` 并补已记录与已冲销两句；<br>④ 入口在运行详情标题行，懒加载，首屏 ±0；<br>⑤ 交付后下一版 Demo 场景 36 打开该 ✦ 并做徽标检查，撤销 `noBadge`（D1061） | 设计（PO 提议） | S51 D1061；GL-COST-01 D1051；AI-12 `fxRevaluation` 先例 |
