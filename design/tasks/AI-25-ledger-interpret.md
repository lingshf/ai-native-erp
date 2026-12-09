# AI-25 明细账解读（S55）

- 本文设计 D1088（PO 提议，待评审）。排入 [S55](S55.md) 第 ③ 项，丙线。
- 基线：main `9107bd5`。开工时在当时的 main 上重新核对“现状”，不符时以实际为准，并在 PR 正文写明。
- 不加迁移；不改仓储与 SQL。实现中发现需要，停下报 PO 与 TL（D685）。
- 独立 QA：**需要**（新增解读范围与界面，D1010 ②）。

## 来由

“每个页面都有 AI”（D1085 高优先级）。报表页里科目余额表、利润表等已能解读，明细账页的 ✦ 被显式关掉了：明细账带快照水位，旧实现无法保证 AI 读到的和屏幕上的是同一份数据。现在已确认仓储按传入水位读历史快照，可以做到“AI 读的就是屏幕上的那一份”。

## 现状（main `9107bd5`）

- **页面**：`web/src/ledger-reports/company-reports.tsx` 第 78 行 `interpretable = !ledger && valid && !params.has("watermark")`；页面已静态引入 `InterpretButton`，作为 `aiAction` 传给 `ReportFilterBar`。明细账科目默认 "1000"。
- **快照参数**：明细账页首次读取后把 `watermark` 与 `accountRevision` 写进 URL（`ledger-snapshot.tsx`）；在明细账内换科目、阶段或维度时，`ledger-grid.tsx` 第 87–93 行**保留** URL 中原有的两个快照参数。页面读取 409 时进入 `conflict` 状态；筛选栏的“刷新”（`company-reports.tsx` `refresh`）清除 `conflict`、删去两个快照参数并重新固定最新快照。
- **服务**：`ReportsService.ledger(company, account, month, query)`（`core/src/application/reports.ts` 第 149–180 行）自己开一次 `store.read`：核对公司、期间、科目（`repo.account` 已在事务内读出科目行）、维度，再调 `repo.ledgerPage`；返回值不含科目名称与类别。
- **快照规则**：`infra/src/storage/report-ledger.ts` 的 `ledgerPage` 调 `checkedReportSnapshot`（`core/src/domain/reports.ts` 第 20–37 行）。水位取分录序列，科目版次取科目 `revision` 之和：水位大于最新或 `accountRevision` 不等于最新 → `DomainError("CONFLICT")`（HTTP 409 `api.error.conflict`）。较旧的水位被接受且查询按水位过滤，所以**普通新增分录不会让旧水位失效**，仍得旧快照；只有改变科目版次的科目编辑（或伪造过大的水位）才会 409。
- **解读范围**：`core/src/application/ai-interpret-scopes/*.ts` 每个范围一个文件；请求契约在 `contracts/ai-interpret-request.ts`（例：`bondPayable` 第 139 行、`tradeAction` 第 140–143 行）；联合类型在 `contracts/ai-interpret.ts`（第 168 行起）。

## 设计（D1088）

### 1. 请求

新增解读范围 `ledgerAccount`：

```
{ kind: "ledgerAccount", account, stage, dimension?, value?, watermark, accountRevision }
```

外层请求仍带公司与月份。`dimension` 与 `value` 成对出现或都不出现；`watermark` 与 `accountRevision` 必填（无快照不解读）。

### 2. 服务端（单事务）

- 把 `ReportsService.ledger` 在事务内的部分（核对公司、期间、科目、维度，再 `repo.ledgerPage`）抽成一个事务内函数，参数是 `repo`，返回 `{ owner, accountRow, page }`。`ledger()` 用它组装原来的公开 DTO，**形状与输出不变**（既有明细账测试不改）。
- 新增只读方法（例如 `ReportsService.ledgerForInterpretation`）：在**一次** `store.read` 内调同一个事务内函数，查询为 `{ stage, dimension, value, watermark, accountRevision, limit: 3 }`。科目名称与类别直接取事务内已读出的 `accountRow`，不再查一次 `repo.account`，也不嵌套事务。
- 409（科目版次已变或水位过大）或其他 4xx：不调用 AI，返回既有错误；页面用通用 `AiErrorBar` 显示，`interpret-panel.tsx` 不改。
- **上下文**（白名单，逐键断言）：
  - 科目：代码、名称、类别（取自事务内已读出的科目行）；
  - 月份、阶段、币种；
  - 期初、借方合计、贷方合计、期末、行数合计；
  - `filtered`：是否按维度过滤（布尔，不送维度代码与值）；
  - 摘录：前 3 行，每行只有日期、借方、贷方、余额。
- **不送**：来源引用、摘要、分录号、行号、维度代码与值、公司名称。
- 演示答案（无模型时）：先说期初与期末，再说借贷合计与行数，最后注明“摘录只是前 3 行”；不从摘录推断全月规律（不说“都是”“全部”“只有”）。

### 3. 页面：只绑定已渲染的结果

- **就绪**：URL 上有快照参数不等于就绪（换筛选时 URL 保留旧参数；带参数的深链可能仍在加载或已失败）。`ledger-grid.tsx` 在拿到**成功、非重新加载、非 `conflict`** 的结果时，向页面报告一个“已渲染快照”：`{ company, month, account, stage, dimension, value, watermark, accountRevision }`，其中两个快照号取自结果首页本身。只有当它与当前 URL 的公司、月份、科目、阶段、维度、维度值与两个快照号**全部相同**时，✦ 才显示；其余情况（加载中、失败、`conflict`、筛选无效、组合不一致）都不显示。其他报表页条件不变。
- **请求**：`ledgerAccount` 的各字段取自这个“已渲染快照”，不直接读 URL。
- **换筛选**：已渲染快照随之变化；`InterpretButton` 以目标为 key，旧答案与旧错误随之清除。
- **解读返回 409**：通用错误条显示 `api.error.conflict`。面板里再试会用同样的过期参数，仍是 409；恢复路径是筛选栏的“刷新”：清除 `conflict`、删去旧快照参数、重新固定最新快照，新的已渲染快照生成新的目标后 ✦ 再可用。`docs/user` 写明这一点。
- 披露文字（“发送给 AI 的内容”）放在新的懒加载文件 `interpret-labels-ledger-account.ts`，中英；首屏不加载。

### 4. 状态转换

| 前一状态 | 事件 | 后一状态 | ✦ |
| --- | --- | --- | --- |
| 明细账加载中（含带快照参数的深链） | 读取仍在进行 | 加载中 | 不显示 |
| 明细账加载中 | 读取失败（非 409） | 错误框 | 不显示 |
| 明细账加载中 | 首次读取成功，URL 写入快照参数 | 已显示 | 显示，目标为该结果 |
| 已显示 | 点 ✦ 并确认 | 解读中 → 答案 | 显示 |
| 已显示 | 换科目、阶段或维度（URL 保留旧快照参数） | 重新加载 → 已显示 | 重新加载期间不显示；成功后按新结果显示，旧答案清除 |
| 已显示 | 另一标签页新增分录后在本页解读 | 答案 | 显示；答案为本页旧快照的数，不含新分录 |
| 已显示 | 另一标签页编辑本科目（科目版次改变）后在本页解读 | 错误条（409） | 显示；不调 AI，不显示旧答案 |
| 错误条（409） | 点筛选栏“刷新” | 重新固定最新快照 → 已显示 | 按刷新后渲染结果的参数对显示，旧错误清除；若只改了科目，`watermark` 不变、`accountRevision` 增加 |
| 已显示 | 页面读取返回 409 | `conflict` | 不显示 |
| `conflict` | 点“刷新” | 已显示 | 显示 |
| 筛选无效 | — | 无效提示 | 不显示 |

## 冲突域

- **专属**：`core/src/application/ai-interpret-scopes/ledger-account.ts`（新）；`web/src/ledger-reports/**`；`web/src/ai-interpret/interpret-labels-ledger-account.ts`（新）；对应测试。
- **共享（只追加）**：`contracts/ai-interpret-request.ts`、`contracts/ai-interpret.ts`、解读范围注册表——甲线也可能追加；两线都只在末尾追加一项，后合并者变基，冲突只在相邻行。
- **不碰**：迁移、仓储与 SQL（`report-ledger.ts` 不改）；`interpret-panel.tsx`；`web/src/costing-posting/**`（乙线）；FA 页面与 FA 领域（甲线）。
- 新测试文件在 `scripts/test-shard-weights.json` 追加权重（D821）。

## 验收标准

| 编号 | 验收 | 证据类型 | 平台 | 来源 |
| --- | --- | --- | --- | --- |
| 1 | 请求契约：`watermark` / `accountRevision` 缺一即 400；`dimension` 与 `value` 不成对即 400；未知键 400 | 单元 + HTTP | Linux CI | `core/test/**ai-interpret*`；`infra/test/http/**` |
| 2 | 同一快照：页面固定快照后写入一笔新分录，再用原水位与原科目版次解读 → 200，上下文数值等于旧快照（期初、借贷、期末、行数、摘录逐格断言），不含新分录 | HTTP 测试 | Linux CI | 同 1 |
| 3 | 过时：经受支持的科目保存（`MasterDataService` 保存非内置科目，`revision` + 1）使科目版次改变后，用原参数解读 → 409 `api.error.conflict`；水位大于最新 → 409；两者 AI 适配器调用次数为 0 | HTTP 测试 | Linux CI | 同 1 |
| 3b | 单事务：解读一次只开一次 `store.read`、`repo.account` 只调一次（计数桩断言）；`ReportsService.ledger` 的公开 DTO 键集与既有明细账测试不变 | 单元测试 | Linux CI | `core/test/application/reports*.test.ts` |
| 4 | 白名单：序列化上下文的键集合逐键断言；不含来源引用、摘要、分录号、行号、维度代码与值、公司名；带维度过滤时 `filtered` 为真 | HTTP 测试 | Linux CI | 同 1 |
| 5 | 摘录至多 3 行，每行恰 4 键；行数为 0 时摘录为空数组且答案不编造行 | 单元测试 | Linux CI | 同 1 |
| 6 | 演示答案：顺序为期初/期末 → 借贷与行数 → “仅前 3 行”说明；不含“都是”“全部”“只有”（中英对应词） | 单元测试 | Linux CI | 同 1 |
| 7 | 页面：§4 表每行一个组件测试；请求字段等于已渲染快照（含带旧快照参数的深链仍在加载或失败时不显示 ✦；换筛选重新加载期间不显示）；409 后点“刷新”，再次解读的请求字段等于刷新后渲染结果的参数对；本用例只改科目、不新增分录，断言 `watermark` 与刷新前相同、`accountRevision` 比刷新前大，重新解读成功（不为满足断言额外记账）；`conflict` 时无 ✦；其他报表页 ✦ 条件不变；键盘可达；中英、红绿主题；缺键测试 | 组件测试 | Linux CI | `web/test/ledger-reports*.test.tsx` |
| 7b | 390 px 可读性：在既有 AI 解读真实 Chrome 慢测（`ai-interpret-gui.slow.test.ts` 或 `ai-interpret-layout-gui.slow.test.ts`）中追加明细账 ✦ 一步，390 px 下实测几何：答案区与筛选栏中每个词与金额的行框不跨行，页面无横向溢出；不另加组件层的高度或 CSS 值断言 | 真实浏览器慢测 | Linux Full | 同左 |
| 8 | 打包：按下文“预期 bundle 增长”；披露文件只在打开解读时加载；PR 贴最终 head 的 Linux CI 原始数据 | bundle-measure | Linux CI | PR |
| 8b | 合并前在最终 PR head 上手动触发 Full（OPS-02 / D869）全绿，含 7b；PR 贴运行链接（S55 D1085 ⑥） | CI 运行 | Linux Full | PR |
| 9 | 文档：`docs/user/` 明细账一节写明可解读、送什么不送什么、摘录只有前 3 行；解读得“数据已变化”时先点“刷新” | 文档评审 | — | PR |
| 10 | 独立 QA（D989）：在合并候选 head 上复跑 2、3、7、7b 与 R3，逐行走查 §4 表，并由独立 QA 本人在真实 Windows Chrome 中对该 head 手工走三条路径（[D1084](S54.md#决定)）：① 打开明细账 → ✦ → 确认 → 答案；② 另开标签页记一笔后在原页解读，得到旧快照的答案（不含新分录）；③ 另开标签页编辑本科目（非内置科目改名）后在原页解读得 409，点“刷新”后再解读成功（请求的 `watermark` 不变、`accountRevision` 增加）。回执写 40 位 head、浏览器版本、步骤、截图、命令原文与产物链接 | QA 回执 | Linux CI + Windows Chrome | QA |

## 性能考虑

- 每次解读一次 `store.read`：复用事务内已读的科目行，加一次 `ledgerPage`（limit 3），与页面读取同一索引路径；不另设基准。

## 预期 bundle 增长

| 项 | 预算 |
| --- | --- |
| 首屏 | **±0** |
| 明细账（报表）路由 | ≤ +512 B（✦ 条件、请求参数） |
| 解读面板 chunk | ≤ +450 B（范围注册与答案标签） |
| `InterpretButton` | ±0 |
| 其余路由与 chunk | ±0 |

## 可读性

- 答案顺序固定：先期初与期末（学员最先找的数），再借贷合计与行数，最后一句说明摘录只有前 3 行。
- 披露列表与上下文白名单逐项对应，用学员语言（“科目、月份、期初/期末、借贷合计、前 3 行的日期与金额”）。
- **代码**：新范围文件 ≤ 150 行，函数 ≤ 60 行、嵌套 ≤ 3；`company-reports.tsx` 改后不超过现有行数 + 15；PR 列出最长三个文件与三个函数（D940）。

## R3 与迁移

- **R3**：需要。明细账 ✦ 与答案各一张；中英、红绿主题各一张；390 px 一张；409 错误条一张。
- **迁移**：不加。

## 不在范围

- 全月逐行送 AI；按维度值分组解读；跨科目或跨月份解读；明细账分页后的“当前页”解读（只解读快照的前 3 行与合计）。

## 决定

| 决定 | 内容 | 类别 | 依据 |
| --- | --- | --- | --- |
| D1088 | AI-25 设计：<br>① 新解读范围 `ledgerAccount`，请求必带 `watermark` 与 `accountRevision`；服务端把 `ReportsService.ledger` 的事务内部分抽出共用，在一次 `store.read` 内按同一快照读（limit 3），复用已读科目行，公开明细账 DTO 不变；<br>② 新增分录不使旧水位失效（得旧快照答案）；科目版次改变或水位过大 → 409，不调 AI，恢复路径是“刷新”重新固定快照；<br>③ 上下文白名单：科目代码/名称/类别、月份、阶段、币种、期初/借贷/期末/行数、`filtered`、前 3 行（日期、借、贷、余额）；不送来源引用、摘要、分录号、行号、维度代码与值、公司名；<br>④ ✦ 只绑定成功渲染的结果：公司、月份、科目、阶段、维度、维度值与两个快照号全部与当前 URL 一致才显示，请求字段取自该结果；加载中、失败、`conflict`、换筛选重新加载期间不显示；<br>⑤ 390 px 用真实 Chrome 几何验收（既有 AI 解读慢测追加）；<br>⑥ 披露懒加载；首屏 ±0，路由 ≤ +512 B，面板 ≤ +450 B，按钮 ±0 | 设计（PO 提议） | S55 D1085；“每个页面都有 AI” |
