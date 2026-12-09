# AI-26 会计事件解读（S56）

- 本文设计 D1092（PO 提议，待评审）。排入 [S56](S56.md) 第 ③ 项，丙线。
- 基线：main `7cf6eef`（解读范围 52、迁移 036、首屏 151,313 B）。开工时重核“现状”，不符时以实际为准，并在 PR 正文写明。
- 只读，不加迁移，不改仓储与 SQL；实现中发现需要，停下报 PO 与 TL（D685）。独立 QA：**需要**（新增解读范围与界面入口）。

## 来由

“每个页面都有 AI”（D1085 高优先级）。会计事件页（`/events`）是业务事件 → 过账规则 → 凭证的入口，页面已显示规则匹配结果，但学员最常问的“为什么这笔记到这个科目、为什么选了这条规则而不是那条”没有解读。这也是 AI 原生 ERP 与传统手工凭证差别最大的一处。

## 现状（main `7cf6eef`，行号开工时实测）

- **页面**：`web/src/business-events/event-detail.tsx` 的 `EventDetail` 显示标题（`sourceRef` · 状态）、回执、`BusinessPlan`（`business-plan.tsx`）与队列中的当前计划；无 `InterpretButton`。
- **契约**：`core/src/contracts/business-events.ts`：事件 `id` 为 `z.uuidv4()`；`businessEventSchema` 四种操作（`cash_service`、`cash_service.cancel`、`statistics`、`clearing.match`），存储另含 `journal`；`businessPreviewSchema` 含 `plan`（至多 2 张：业务 / 冲回）、`statistics`、`clearing`、`matches`（至多 2，每项 `{meaning, rule, revision, account, candidates}`，候选 `{objectScope, partyScope, count}` 至多 9 组，范围 ∈ `exact|group|all`）；结果状态七值（pending、failed、transferred、withdrawn、recorded、posted、cancelled）；`businessRecordSchema` = `{event, preview, receipt, createdAt}`。
- **规则选择**（`core/src/domain/business-events.ts` 约 72–145 行）：`scopes = ["all","group","exact"]`，下标即具体程度（`exact` 最高）。候选按对象具体程度（外层）与往来方具体程度（内层）升序遍历；无往来方时只试 `partyScope = all`。胜出者是**在对象与往来方两个维度上都不低于其他所有命中候选**的那一组；没有命中为 `missing`，不存在这样的唯一胜出者、或胜出组内多于一条规则为 `ambiguous`，两者都使预览失败、不存储。因此已存预览的每个匹配都有唯一胜出者，且它是 `candidates` 的最后一项。
- **科目**：预览只存规则编码、版次与科目编码；名称、类别（ASSET|LIABILITY|EQUITY|REVENUE|EXPENSE）、正常余额方向（DEBIT|CREDIT）在当前科目主数据中（`accountSchema`）。
- **读取**：HTTP `GET /api/v1/events/:id` → `app.detail(company, id)`（`infra/src/http/business-event-routes.ts:53–57`）。
- **先例**：`journalEntry` 范围（AI-14，`ai-interpret-scopes/journal-entry.ts`）按科目汇总借贷、不发来源号、摘要、维度与任何 id；`summarizeAccounts(lines)` 在该文件第 64 行，`JOURNAL_ENTRY_MAX_ACCOUNTS = 40`。

## 设计（D1092）

### 1. 请求

新增范围 `businessEvent`：`{ kind: "businessEvent", eventId }`，外层仍带公司。`eventId` 不是 UUID v4 → 400，不调 AI。

### 2. 服务端（一次只读事务）

- 新增只读应用函数：在**一次**读事务内读取事件记录（复用 `app.detail` 的同一读取路径，不新写 SQL）与计划中出现的科目的当前主数据。
- 解读的是**已存的预览**（即页面显示的那一份），不重新匹配规则；规则后来被修改不影响“当时为什么这样记”的规则版次与科目编码。
- 科目名称、类别与正常余额方向取**当前**主数据，与页面显示一致；科目在事件后改名，解读显示新名称（测试覆盖）。
- 计划分录行的形状若与 `JournalEntry["lines"]` 不同，通过一个适配函数转换后复用 `summarizeAccounts`，不复制汇总逻辑。
- 事件不存在 → 404，不调 AI。

### 3. 上下文（白名单，逐键断言）

| 键 | 内容 |
| --- | --- |
| `operation`、`status`、`date` | 原值 |
| `direction`、`currency`、`amount` | 仅 `cash_service` |
| `matches` | 每项：`meaning`、`ruleRevision`、所选科目 `{code, name, category, normalSide}`、`candidates`（`objectScope` / `partyScope` / `count`，原顺序）、`chosen`（= 最后一个候选的 `{objectScope, partyScope}`） |
| `journals` | **计划分录**（已存预览的 `plan`，不是已过账凭证）：每张 `role`（业务 / 冲回）、按科目汇总的借贷（`summarizeAccounts`，至多 40 科目，`omittedAccounts` 计余数）、借贷合计 |
| `statistics` | 仅 `statistics`：数量按预览的 `scale`（6）恢复为精确十进制文本（如 `1250000` → `"1.250000"`，与页面 `formatMinor(quantity, language, scale)` 同一算法，不带千分位），不发整数原值、编码与单位 |
| `clearingLineCount` | 仅 `clearing.match` |
| `postedJournalCount` | **实际**已生成的总账凭证数 = 详情结果 `journalIds` 的长度（`application/business-events.ts` 的 `result()`：有队列项时取队列的 `journalIds`，否则取回执的）；不发 id |
| `hasGl` | `postedJournalCount` > 0 |

**不发**：`sourceRef`、`memo`、服务 / 对象 / 往来方编码与名称、规则编码、维度、回执（幂等键、指纹、过账时间）、任何 id、队列错误与原因原文。页面隐私文字与面板披露逐字一致（S56 规则 2）。

### 4. 演示回答与论断清单（S56 规则 7）

回答顺序：先说选中的规则版次与科目，再说为什么是它，最后说分录。按 `operation` 与 `hasGl` 分支。

| 论断 | 成立条件（由逐行数据判定） | 反例（测试输入） |
| --- | --- | --- |
| “选中的规则在对象与往来方两个维度上都比其他候选更具体或相同” | 该匹配 `candidates` 多于一组 | 只有一组候选：只说“唯一命中的规则”，不说“比其他更具体” |
| “按对象精确匹配（`exact`）” / “按组” / “通用规则（`all`）” | 由 `chosen.objectScope` 判定 | `chosen.objectScope = all`：不出现“精确匹配” |
| “往来方也参与了匹配” | `chosen.partyScope` ≠ `all` | 无往来方或 `partyScope = all`：不出现此句 |
| “已生成总账凭证” | `hasGl` 为 true（实际 `journalIds` 非空） | 有计划分录但状态为 `pending`、`failed` 或 `withdrawn`（`journalIds` 为空）：说“计划了 N 张分录，尚未过账 / 转账失败 / 已撤回”，不说“已生成” |
| “计划分录借贷相等” | 该张计划借贷合计相等 | 只描述计划，不推出已过账 |
| “计划中有冲回分录” | 存在 `role` = 冲回的一张计划 | 无冲回时不出现；有冲回计划但未过账时不说“已冲回” |
| “只记数量、不生成总账分录” | `operation` = `statistics` 且无计划分录 | 有计划但未过账的事件不用此句 |

`matches` 为空（如统计事件）时不谈规则。演示测试对每个反例输入断言不出现对应句子。模型指令写明：`journals` 是计划，是否已过账只看 `postedJournalCount`；统计数量是十进制文本。

### 5. 状态转换

| 状态 | 触发 | ✦ | 说明 |
| --- | --- | --- | --- |
| 列表 | 未选事件 | 不显示 | — |
| 详情已渲染 | 打开事件，详情数据就绪 | 可用 | 解读当前详情的 `eventId` |
| 编辑中 / 操作进行中 | `editing` 或 `busy` | 禁用 | 与既有按钮一致 |
| 切换事件 | 打开另一事件 | 可用 | 面板清除旧回答 |
| 状态已变 | 详情刷新后状态变化（如被取消） | 可用 | 面板标“结果已更新，请重新解读” |
| 404 / 其他 4xx | — | — | 通用 `AiErrorBar`，`interpret-panel.tsx` 不改 |

每行一个组件测试（S56 规则 5）。

## 冲突域

专属：`web/src/business-events/**`、新范围文件 `ai-interpret-scopes/business-event.ts`、新只读应用函数、演示回答与披露文件。共用（只追加）：解读注册文件（与甲；后合并者把范围总数加一）、`scripts/test-shard-weights.json`。不改：仓储、SQL、规则选择、`journals/**`、`interpret-panel.tsx`、`interpret-button.tsx`。

## 验收标准

| # | 标准 | 证据 |
| --- | --- | --- |
| 1 | 四种操作 + `journal` 各一例，上下文逐键等于白名单；序列化上下文中不出现任何禁发字段（字符串级扫描：`sourceRef`、`memo`、往来方编码、规则编码、事件 id） | 服务端单测 |
| 2 | 规则在事件之后被修改：上下文仍为已存预览的规则版次与科目编码；科目改名后上下文为新名称 | 服务端单测 |
| 3 | `chosen` 等于最后一个候选，且在两个维度上不低于其余每个候选 | 服务端单测（含多候选与单候选） |
| 4 | 无效 id 400、不存在 404，均不调 AI | 服务端单测 |
| 5 | 详情 ✦ 入口、禁用与切换行为符合状态表；页面隐私文字与面板披露一致 | 组件测试 + 真实浏览器慢测 |
| 6 | 中英双语、红绿主题、键盘；390 px 真实 Chrome 实测几何：词与金额不跨行、页面无横向溢出（S56 规则 3） | 真实浏览器慢测 |
| 7 | 首屏 ±0；会计事件路由 ≤ +1,160 B（D1096）、chunk ≤ +1,024 B；面板 ≤ +450 B；其余 ±0 | bundle-measure |
| 8 | 论断清单逐条由数据判定；每个反例输入下不出现对应句子，含一笔有计划分录但处于 `pending`（及 `failed`、`withdrawn` 各一）的事件：`hasGl` 为 false、不出现“已生成” / “已冲回”（S56 规则 7） | 演示测试 + 服务端单测 |
| 8a | 非整数统计数量（如 1.25 → 预览整数 1250000）在上下文中为 `"1.250000"`，与页面显示数值一致 | 服务端单测 |
| 9 | 请求评审时 PR 正文已附最终 head 的 Linux bundle 原始数据链接（S56 规则 8） | PR 正文 |
| 10 | 合并前在最终 head 手动触发 Full 并全绿（D1085 ⑥） | Full run 链接 |
| 11 | 独立 QA 本人在真实 Windows Chrome 走查一笔收款事件与一笔统计事件（D1084） | QA 回执 |

## 性能、可读性、R3

- 一次只读事务，读取量受契约上限约束（至多 2 张计划、2 个匹配、40 科目）；解读请求服务端 < 100 ms（不含 AI）。
- 可读性：见 [S56 可读性](S56.md#可读性三份任务书共同要求)。
- R3：需要。迁移：无。

## 不在范围

列表页整体解读；过账规则设置页 ✦；转账队列 ✦；重新匹配规则的“假如”分析。

## 决定

| 决定 | 内容 | 类别 | 依据 |
| --- | --- | --- | --- |
| D1092 | AI-26 设计：<br>① 新范围 `businessEvent`，请求只带 `eventId`；<br>② 一次只读事务读取已存预览与科目当前主数据，不重新匹配规则；`summarizeAccounts` 经适配复用；<br>③ 上下文白名单见 §3（含 `chosen` = 最后一个候选；`journals` 为计划分录，实际过账只由 `postedJournalCount` = 详情 `journalIds` 长度判定；统计数量按比例 6 发十进制文本），不发来源号、摘要、编码、规则编码、维度、回执与 id；<br>④ 规则优先口径按代码：胜出者在对象与往来方两维都不低于其余候选，否则预览失败不存储；演示回答按 §4 论断清单由数据判定；<br>⑤ 首屏 ±0、事件路由与 chunk 各 ≤ +1,024 B、面板 ≤ +450 B；<br>⑥ 带状态转换表与 S56 规则 1–8 | 产品 / 设计（PO 提议） | [S56](S56.md) D1089；AI-14 D981 |
| D1096 | AI-26 预算修订（补充 D1092 ⑤）：会计事件路由放宽到 ≤ +1,160 B，chunk、面板、首屏与其余预算不变。原因是评审要求的两项必需内容：页面隐私文字逐字取自面板披露开头，以及过时提示在重发、收起或重开面板后消失。两项合计约 +175 B，使路由达到 +1,153 B（Linux bundle-measure 48241908867）。 | Team Leader | D1092 |
