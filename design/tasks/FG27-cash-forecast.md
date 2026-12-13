# FG27-A 现金预测（只读）+ ✦ `cashForecast`

- S65 线乙空位候选（AI-32 已于 `365fa19` 合并，线乙空出），设计决定 D1185（PO 提议，TL 授权决定号）。是否在 S65 派发由 TL 裁定；不派发则作为 S66 候选。
- 基线：main `365fa19`。凡描述现有代码的句子都附基线上核对过的 `path:line`（规则 18）；开工与 rebase 时都重核，不符时停下报 PO。
- **只读，不加迁移，不造凭证，不保存假设**（D685、D1178 ⑤“新派发的项不得新增迁移”）。独立 QA：**需要**（新页面、新解读范围）。
- 规则 1–37 适用；DoD 见 [S65](S65.md) 的“DoD”节。
- 开工前 PR 正文第一行写“任务书：`design/tasks/FG27-cash-forecast.md` @ `<main 上的提交>`”（规则 22）。

## 来由

需求 [FG-27](../requirements.md)（`design/requirements.md:108`）：按来源未结、到期计划与假设生成现金预测，显示刷新时点和假设；与实际现金隔离；不造凭证，不把预测当现金流量表。测试用例 TC-127（`design/test-cases.md:123`）：预测可查来源、刷新与假设，零写账；过时来源标注。项目状态表记为“未实现：无预测来源/引擎”（`design/project.md:157`）。

场景清单 2.2 节把“订单到收款”“采购到付款”记为可用，但没有“现在的应收应付在未来几周会让现金怎样变化”这一步：这是贸易与资金管理之间的端到端缺口，也是管理会计“短期现金预算”的教学点。

前置事实已具备（不需要迁移）：

| 事实 | 位置 |
| --- | --- |
| 未结项有到期日，按公司、状态、到期日建了索引 | `infra/migrations/sqlite/010-trade-documents.sql:116`；`012-trade-adjustments.sql:28,51` |
| 未结项报表返回逐项到期日、截止日本位币余额与快照指纹 | `core/src/contracts/trade-reporting.ts:38`（`dueDate`）、`:43`（`remainingAccGrossMinor`）、`:57`（`snapshot`）；服务 `core/src/application/trade-documents.ts:393`；路由 `infra/src/http/trade-document-reports.ts:17` |
| 科目有报表分组 `cash` | `core/src/contracts/master-data.ts:38` |
| 报表余额读取接口（按月、按阶段） | `core/src/application/reports.ts:25`（`reportBalances`）；资产负债表默认阶段 `adjusted`（`reports.ts:93`）；阶段定义 `core/src/domain/reports.ts:8` |
| 未结项按任意截止日读取（仓储接口） | `core/src/application/trade-reporting.ts:23–29`（`tradeReport(company, scope, cutoff, ageingDate, query)`）；月末截点 `tradeReportDates(month)`（`:62–68`，`asOf` = 该月最后一天，`basis` = `monthEnd`，`:141`） |
| 两个来源的变更戳 | `reportSnapshot`（`reports.ts:23`）；`tradeReportStamp`（`trade-reporting.ts:22`） |
| 基线没有按日截止的总账余额读取 | `git grep -n -i -e "voucher_date <=" -e "date <= ?" -e "dateTo" -e "toDate" <rev> -- packages/infra/src packages/core/src/application` 在 `365fa19` 为 0 |

OQ-07、OQ-10 的已定口径（`design/requirements.md:139,142`）不涉及预测假设的取值；本文假设都由使用者在页面输入，不新增政策。

## 设计

### 口径（页面固定说明，三端相同）

- **预测不是实际现金，也不是现金流量表**：预测只读当前未结项与现金科目余额，按使用者给的假设排到未来各周；不造凭证、不保存。
- **统一截点**：使用者选起算月 M；起算日 = M 的第 1 天；**截点 = M−1 月最后一天（含当天）**。现金与未结项都按这同一截点读取，截点之后（M 月内）已过账的收付、新单据一律不进入本次预测，页面注明“按 {截点} 日终的账面数据预测；之后已过账的收付不在内”。这样同一笔收付不会既进期初现金又进预测流入（用例 8）。
- 期初现金 = 报表分组为 `cash` 的科目在 M−1 月 `adjusted` 阶段的期末余额之和（`reportBalances(company, M−1, "adjusted")`；现金科目不受结账分录影响）。
- 未结项 = `tradeReport(company, scope, cutoff, ageingDate, …)` 以 `tradeReportDates(M−1)` 的 `cutoff` 读取（即现有未结项报表“月末”口径，D828），服务端翻页读完。不新增按日截止的总账读取。
- 流入 = 应收（AR）发票未结项；流出 = 应付（AP）发票未结项。金额取截止日本位币余额 `remainingAccGrossMinor`；外币项目不预测汇率，页面注明。
- 贷项与预收预付（`kind` 为 `credit`、`advance`，可能没有到期日）**不排期**，在“未排期”行列出合计，不进入各周。
- 预计日期 = 到期日 + 延迟天数（AR、AP 各一个假设）。预计日期早于起算日的为**逾期项**，按假设处理：`firstWeek` 计入第 1 周，或 `exclude` 不计入并在“逾期未计入”行列出。
- 第 k 周 = [起算日 + 7(k−1)，起算日 + 7k − 1]；超出最后一周的计入“超出范围”行。
- **一致读取**：服务在读取前后各取一次 `reportSnapshot` 与 `tradeReportStamp`；不一致时整体重读一次，仍不一致返回 409 `stale_snapshot`（不返回混合结果）。
- 预计余额（第 k 周末）= 期初现金 + 前 k 周净流量之和。

### 输入（页面状态，不保存）

| 字段 | 范围 | 默认 | 错误码 |
| --- | --- | --- | --- |
| 公司 | 现有公司 | 当前公司 | — |
| 起算月 M | `YYYY-MM`；M−1 须是公司已有期间 | 公司当前月 | `required`、`invalid`、`out_of_range` |
| 周数 | 整数 1–13 | 8 | `required`、`invalid`、`out_of_range` |
| AR 延迟天数 | 整数 0–90 | 0 | 同上 |
| AP 延迟天数 | 整数 0–90 | 0 | 同上 |
| 逾期项 | `firstWeek` / `exclude` | `firstWeek` | — |

- 有字段错误时不请求、结果区不显示旧结果。

### 只读端点

- `GET /api/v1/cash-forecast?company=&month=&weeks=&arDelay=&apDelay=&overdue=`，严格 query schema（新契约子路径 `core/src/contracts/cash-forecast.ts`，另加 `cash-forecast-calc.ts` 纯函数与 `cash-forecast-claims.ts` 论断）；多余参数 400。
- 服务 `core/src/application/cash-forecast.ts`：在服务端遍历全部未结项（不受报表分页 500 的限制），读现金科目余额，调用纯函数。**零写入**：测试以全表哈希断言请求前后相同（照 FAMA-08 的 `snapshotCompanyDb` 先例）。
- 路由登记在 `infra/src/http/trade-documents.ts:16` 之后加一行（新文件 `infra/src/http/cash-forecast.ts`），同样用 `boundary.assert(request, reply, ["GET"])`（`trade-document-reports.ts:18`）。
- 响应：`{ company, month, cutoff, generatedAt, snapshot, assumptions, opening, weeks: [{ week, from, to, inflow, outflow, net, balance }], unscheduled: { inflow, outflow }, excluded: { inflow, outflow }, beyond: { inflow, outflow }, claims }`，金额为整数最小单位。`snapshot` 是**影响任何显示值的全部来源**的 SHA-256 指纹：截点、各 `cash` 科目（代码、余额），以及截点下全部 AR/AP 未结项——含不排期的贷项与预收预付——的（id、`currentVersion`、`kind`、到期日、`remainingAccGrossMinor`）；假设不进指纹（它们已在业务键里）。`generatedAt` 是读取时点；两者都在页面显示（FG-27 的“刷新时点”）。
- **过时标注**：页面有“刷新”按钮；刷新后 `snapshot` 变化则旧的 ✦ 回答过时（照 S59 共用表 a′），页面显示“数据已更新”。
- **✦ 绑定页面快照**：✦ 请求携带页面当前的 `snapshot`；服务端重新读库计算，若得到的快照与请求不同，返回 409 `stale_snapshot`、模型调用 0 次，页面显示“账面已变化，请刷新后再解读”，不显示回答。快照只用于核对，不发给模型。
- **已提交结果 = 公司 + 规范假设 + 来源快照**：页面只保存一份“已提交结果”，以三者为键。每次 GET 带递增请求号，只有与**当前**表单（公司 + 规范假设）一致且为最新请求号的响应才能提交，过期或反序返回的响应丢弃，不覆盖当前结果。表单改动后、新结果提交前：结果区标为“计算中”，旧表不当作当前结果，✦ 为 `blocked`（面板已打开则旧回答过时、仍可收起，同 a′）。✦ 请求的假设与快照**都取自已提交结果**，不取表单；服务端按请求里的假设重算并核对快照。

### 计算（整数分；纯函数 `cashForecast`）

见上节口径。并列最低余额取最早一周。

**金额域（D1190；同一域门禁，端点、✦ 与页面共用 `cash-forecast-calc.ts` 的 `checkCashForecastRange`）**：上限按最小单位定义，本位币小数位 0–4 都适用。累加一律用 BigInt；下列每个渲染槽的绝对值都须 ≤ 99,999,999,999,999 最小单位——期初现金；每周流入、流出、净额、周末余额；逾期未计入、超出范围、未排期各自的流入与流出合计。任一槽越界时整个预测返回 422 `amount_range`（页面不显示部分结果），✦ 同样 422、模型调用 0 次。422 的响应体按 D1186：`code` = `UNPROCESSABLE`，`messageKey` = `api.error.unprocessable`，`params.reason` = `amount_range`；页面按 `reason` 显示本页的中英文案。通过后才转为 number 序列化。页面显示的上限文字由这个最小单位上限按公司本位币小数位格式化（小数位 2 时为 999,999,999,999.99，小数位 0 时为 99,999,999,999,999），不写死。单笔余额与项目数都不是域上限：10,000 只是基准样本数。

### 对照用例（PO 复算脚本与原始输出见本文 PR 描述，规则 34）

固定数据：起算月 M，起算日（M 的第 1 天）记为第 0 天，截点为第 −1 天；M−1 月末现金 50,000.00。单据日期都在 M−1 月内。AR：A 30,000.00 到期第 3 天，B 20,000.00 到期第 10 天，C 5,000.00 到期第 −5 天（逾期）。AP：X 60,000.00 到期第 5 天，Y 40,000.00 到期第 20 天。另有 AR 贷项 1,000.00（未排期）。测试经公开 HTTP API 建立这些单据（到期日 = 起算日 + 天数）。

| # | 假设 | 各周（流入 / 流出 / 周末余额） | 最低余额 | 资金缺口 | 其他行 |
| --- | --- | --- | --- | --- | --- |
| 1 | 4 周，延迟 0/0，`firstWeek` | 35,000.00 / 60,000.00 / 25,000.00；20,000.00 / 0.00 / 45,000.00；0.00 / 40,000.00 / 5,000.00；0 / 0 / 5,000.00 | 第 3 周 5,000.00 | `none` | 未排期：AR 贷项 1,000.00 |
| 2 | AR 延迟 7 | 5,000.00 / 60,000.00 / **−5,000.00**；30,000.00 / 0 / 25,000.00；20,000.00 / 40,000.00 / 5,000.00；0 / 0 / 5,000.00 | 第 1 周 −5,000.00 | `some`（第 1 周起 1 周） | C 加 7 天后为第 2 天，不再逾期 |
| 3 | `exclude` | 30,000.00 / 60,000.00 / 20,000.00；20,000.00 / 0 / 40,000.00；0 / 40,000.00 / **0.00**；0 / 0 / 0.00 | 第 3 周 0.00（与第 4 周并列，取最早） | `none`（0 不算缺口） | 逾期未计入流入 5,000.00 |
| 4 | 2 周 | 同用例 1 前两周 | 第 1 周 25,000.00 | `none` | 超出范围流出 40,000.00 |
| 5 | AP 延迟 14 | 35,000.00 / 0 / 85,000.00；20,000.00 / 0 / 105,000.00；0 / 60,000.00 / 45,000.00；0 / 0 / 45,000.00 | 第 3 周 45,000.00 | `none` | 超出范围流出 40,000.00（Y 第 34 天） |
| 6 | 周数 0、14；延迟 −1、91、`1.5`；M−1 不在公司期间内 | — | — | — | `out_of_range` ×4；`invalid`；`out_of_range` |
| 7 | 公司没有未结项、没有现金科目 | 每周 0；期初 0.00 | 第 1 周 0.00 | `none` | 页面提示“没有可排期的未结项” |
| 8 | 在用例 1 的基础上，于 M 月第 4 天过账收款 30,000.00 核销 A，并新开 AR 发票 D 7,000.00（第 2 天开票，到期第 9 天） | 与用例 1 逐分相同 | 同用例 1 | `none` | 截点之后的收款与 D 都不在内：期初现金仍为 50,000.00，A 仍排在第 1 周；不出现重复计入 |
| 9 | 两张 AR 发票各 600,000,000,000.00 分别到期第 1、2 天（单笔在域内，合计 1,200,000,000,000.00 超出） | — | — | — | 第 1 周流入合计越界 → 422 `amount_range`；✦ 422、模型调用 0 次 |

### 论断清单（规则 19、23、27、31）

| 论断 | 取值 | 判定 | 正例 / 反例 |
| --- | --- | --- | --- |
| 资金缺口 | `none` / `some`（附首个缺口周与缺口周数） | 某周末预计余额 < 0 | 用例 1、3 与 2 |
| 最低余额 | 周次与金额（事实，不分支） | 最小周末余额，并列取最早 | 用例 3 |
| 未计入项 | `none` / `some` | 逾期未计入、超出范围、未排期任一非零 | 用例 2（无逾期未计入，但有未排期贷项 → `some`）与用例 7 |

| 取值 | 说 | 不说 |
| --- | --- | --- |
| `some`（缺口） | “按当前假设，第 {k} 周末预计余额为 {余额}，低于零；共有 {c} 周低于零” | “公司将会资不抵债”“需要借款”（不替用户选融资方案） |
| `none`（缺口） | “按当前假设，预测期内各周末预计余额都不低于零，最低为第 {k} 周的 {余额}” | “现金充足”“没有风险” |
| `some`（未计入） | “另有 {逾期/超出范围/未排期} 金额没有排进各周，见下表” | — |

- **不允许的论断**：把预测称为“现金流量表”或“实际余额”；推测客户何时付款或建议催收对象；任何利率、融资或投资建议。
- **单一判定**：`cashForecastClaims` 在 contracts 子路径 `cash-forecast-claims.ts`，纯函数返回前调用一次，页面、服务端、演示回答与 Copilot 外发都只读 `result.claims`（照 FAMA-52）。三个新子路径登记在 `core/package.json`、`scripts/check-boundaries-data.mjs`（两处）、`core/test/package-exports.test.ts` 的末项之后。

### ✦ `cashForecast`

- 新范围 `cashForecast`，**账簿来源、非计算器范围**：请求 `{ kind: "cashForecast", company, month, weeks, arDelay, apDelay, overdue, snapshot }`，严格 schema；服务端重新读库计算，不接受客户端结果（附带 `result` 或多余键 → 400，模型调用 0 次）；快照不符 → 409 `stale_snapshot`、模型调用 0 次（见上文“✦ 绑定页面快照”）。
- **出站白名单（隐私）**：`assumptions`、`opening`、`weeks`（≤ 13 行，只含周次、日期与金额）、`unscheduled`、`excluded`、`beyond`、`claims`。**不发送往来单位、单据号或逐项明细**；序列化串断言不含任一夹具的往来单位代码与单据号。
- **D990 守护**：照 [FG26 §10](FG26-bank-statement-reconciliation.md) 已定的非计算器验收，不登记 AUDIT-13。
  - 演示回答**不逐周复述**：只引用期初现金、最低余额（周次 + 金额）、首个缺口周（周次 + 金额 + 缺口周数）、三组未计入的流入与流出（6 个金额）与假设（整数）。共 9 个金额槽，每槽的合法范围即上节金额域。
  - 分列三项（规则 35）：① 结构上界 = 固定文案 + 9 × 渲染器把 −99,999,999,999,999 最小单位按小数位 0–4 分别格式化后的最大实际宽度 + 周次与计数的最大位数；② 可达最宽样本：经公开构造使 9 个槽都取到域边界附近（含负余额与 `some` 分支）；③ ≥ 500 条带 seed 的合法随机上下文，各槽由聚合生成而不是取单笔宽度，测长度前逐条通过 `checkCashForecastRange` 与端点同一域门禁（规则 36），越界样本不计入。
  - 中英 × 教学开关四种组合，① ② ③ 都 ≤ 1200；结构上界超过 1200 时停下报 PO，不放宽门槛。
- 登记（都只追加）：`core/src/contracts/ai-interpret.ts` 末项之后（基线 70 个 `kind: z.literal(`）；`registry.ts`、`contexts.ts`、演示分派 `infra/src/demo-ai-interpret.ts`；`docs/user/ai.md` 加一行，范围总数按合并时 `git grep -c "kind: z.literal(" -- packages/core/src/contracts/ai-interpret.ts` 实测（FAMA-54、FG26-C 都先合并则为 73）。
- 回答顺序：口径（预测 ≠ 实际 ≠ 现金流量表）→ 期初与假设 → 最低余额 → 资金缺口 → 未计入项（`some` 时）→ 教学原则段（短期现金预算的作用；假设改变会改变结论）。

### 页面、状态与键盘（规则 5、11、13、20、24、26、28）

- 新页面 `/cash-forecast`（`web/src/cash-forecast/CashForecast.tsx`，懒加载），导航“贸易”组在 `/trade-reports`（`web/src/app/navigation.ts:52`）之后；标签 `shell.cashForecast`：“现金预测” / “Cash forecast”。路由在 `routes.ts:26` 所在列表末项之后追加。
- 布局：假设表单 → 刷新时点与快照（短指纹）→ 各周表（≤ 13 行全部渲染，不虚拟化）→ 未排期、逾期未计入、超出范围三行 → 固定说明。负余额与缺口周用强调色加文字“低于零”（不只靠颜色）。
- 一个 `InterpretButton`，在结果区标题旁，`aria-label`“解读现金预测” / “Interpret the cash forecast”，`key = 公司`；只用 D1106 `onPanel` 与 D1115 `onToggle`。
- **异步事件表**按 [S59 共用表](S59.md#计算器--共用状态与异步事件表fama-43fama-44) a–i 逐行验收：业务键 = 公司 + 各字段（起算月、周数、两个延迟、逾期项）有效性 + 有效字段规范值 + 最近一次读取的 `snapshot`；合法修改：AR 延迟 0 → 7（用例 1 → 2）；不合法修改：周数改为 14；a′ 同时锁定同值变无效（周数 `8` → `8.0`）与合法同值不过时（`08`）；“刷新”后快照变化同 a′；第 i 行：面板打开时出现字段错误，✦ 仍可收起，收起后 `blocked`。另加两行（放在同一状态测试文件内）：g′ 同一快照下 AR 延迟 0 → 7，新 GET 未返回时 ✦ 为 `blocked`、表格不显示为当前、不能以新假设解读旧表；h′ 两个 GET 反序完成（先发的 0 天晚于后发的 7 天返回），页面保持 7 天的结果（用例 2），0 天的响应被丢弃，✦ 回答与表格一致为 −5,000.00 缺口。
- 规则 28 布局：390 px 下用 13 周、最宽金额实测，`expectNoOverflow`，金额不跨行。

### 检索表（规则 29）

| 编号 | 命令（`<rev>` 填开工基线与最终 head） | 原因 | `365fa19` 计数 |
| --- | --- | --- | --- |
| P1 | `git grep -n -i -e "现金预测" -e "cash forecast" -e "cashForecast" -e "cash-forecast" <rev> -- packages scripts docs` | 没有已有实现 | 0 |
| P2 | `git grep -n -e "/trade-reports" <rev> -- packages/web/src/app` | 导航与路由锚点 | 2（`navigation.ts:52`、`routes.ts:26`） |
| P3 | `git grep -n -e "现金流量表" <rev> -- docs/user` | 用户文档中与现金流量表的区分说明逐条分类 | 开工时实测 |

## 冲突域

- **专属**：`web/src/cash-forecast/**`；`core/src/contracts/cash-forecast*.ts`；`core/src/application/cash-forecast.ts`；`infra/src/http/cash-forecast.ts`；`ai-interpret-scopes/cash-forecast.ts`；`infra/src/demo-ai-cash-forecast.ts`；`infra/bench/cash-forecast.ts`。
- **共用（只追加）**：`navigation.ts`（贸易组，FG26-A 与 FAMA-54 都在“总账与结账”组，不同行）、`routes.ts`、`lazy-pages.ts`、`ui/labels.ts`；`infra/src/http/trade-documents.ts` 一行；解读注册文件（与 FAMA-54、FG26-C 同规则：末项之后追加，后合并者 rebase 并改 `ai.md` 总数）；契约子路径三处登记；`scripts/test-shard-weights.json`；`docs/user/ai.md`、`docs/user/ui-guide.md`、贸易用户文档各加一段。
- **不碰**：迁移与仓储 schema；教材目录与样例计数（不是教学样例，FAMA-54 独占 48 → 49）；AUDIT-13 搜索登记；`web/src/ai-interpret/` 共用代码；已有页面。越界停下报 PO 与 TL。
- 计数：导航入口 +1（S65 三项都合并后 69），解读范围 +1（73）；后合并者更新全仓计数。

## 验收标准

| # | 标准 | 证据 |
| --- | --- | --- |
| 1 | 用例 1–5、7 逐分相等；性质测试：随机未结项下 Σ各周流入 + 逾期未计入 + 超出范围 = 参与排期的 AR 余额合计（AP 同），周末余额 = 期初 + 累计净额 | 纯函数单测 + 性质测试 |
| 2 | 论断三行按精确值判定；并列最低取最早；0 不算缺口 | 纯函数单测 |
| 3 | 字段规则（用例 6）；多余 query 参数 400 | 契约单测 + HTTP 测试 |
| 4 | 端点经公开 HTTP API 建立的夹具复现用例 1–5、8；请求前后全表哈希相同（零写入）；贷项与预收预付只进“未排期”；读取前后变更戳不一致时重读一次，仍不一致 409 | HTTP 测试 |
| 5 | 快照：分别 (a) 新增一张参与排期的 AR 发票、(b) **只**新增一张不排期的 AR 贷项（现金与各周都不变）后刷新，两种情况 `snapshot` 都变化、页面提示数据已更新、旧 ✦ 回答过时；(c) 页面停在快照 A，账簿变成 B 后点 ✦：409 `stale_snapshot`、模型调用 0 次、页面不显示回答 | HTTP 测试 + 组件测试 |
| 6 | ✦ 出站白名单、无往来单位与单据号；附带 `result` 或多余键 → 400 且模型调用 0 次 | 适配器测试 + HTTP 测试 |
| 7 | 每个论断取值只在 `cashForecastClaims` 判定；反例下三端只出现该取值的说法，不出现“不说”列与不允许的论断；三端都有“预测不是实际现金，也不是现金流量表”的固定说明 | 演示测试 + 适配器测试 + 组件测试 |
| 8 | 金额域：用例 9 端点与 ✦ 都 422、模型 0 次；各渲染槽在边界值上通过、边界 +1 分拒绝。D990：结构上界、可达最宽样本、≥ 500 条聚合生成的合法上下文分列，四种模式 ≤ 1200；样本先过同一域门禁 | 纯函数单测 + 长度测试 + PR 正文 |
| 9 | 异步事件表 a–i 各一个组件测试（第 i 行点击与 Esc 各一个；a′ 含 `8`→`8.0` 与 `08`），另加 g′（同快照改假设、新结果未提交）与 h′（GET 反序完成）；✦ 请求的假设与快照逐字段等于已提交结果 | 组件测试（同一文件） |
| 10 | 中英双语、红绿主题（缺口周强调色加文字）、键盘（Tab 顺序：起算日、周数、AR 延迟、AP 延迟、逾期项、刷新、✦）；390 px 真实 Chrome 13 周无横向溢出 | 真实浏览器慢测 |
| 11 | 性能：10,000 个未结项、50 个现金科目时端点 p95 ≤ 500 ms（基准 `infra/bench/cash-forecast.ts`）；达不到需要索引时停下报 PO，不加迁移（D685） | 基准输出 |
| 12 | bundle：首屏 ≤ +130 B（若本 PR 先于 FG26-B 合并、带入 D1186 的 422 码与标签，按 D1188 至多 +194 B）；新路由 ≤ 16,384 B（口径按 D1189）；面板 ≤ +450 B；其余 ±0；最终 head 的 Linux 原始数据（规则 8） | bundle-measure + PR 正文 |
| 13 | 合并前最终 head 手动触发 Full 全绿；新测试文件 ≤ 10 s 设计目标（规则 37） | Full 链接 + PR 正文 |
| 14 | 检索表 P1–P3 逐行回应；调用点清单（`cashForecast(` 与 `cashForecastClaims(` 在 `packages/web/src` 中的位置，规则 30）；本文用例复算命令原样重跑（规则 34） | PR 正文 |
| 15 | 独立 QA 在真实 Windows Chrome 走查用例 1、2、3，读中英回答；确认页面与回答都不把预测称为实际余额或现金流量表 | QA 回执 |

## 性能、可读性、R3

- 预算组成（规则 9）：首屏 = 导航一项 + 路由登记 + 懒加载入口 + 两个标签 ≈ 110 B + 余量 20 B；新路由（口径见 D1189）= 表单 ≈ 4 KB、各周表 ≈ 3 KB、中英文案与固定说明 ≈ 5 KB、刷新与过时 ≈ 1 KB，余量约 3 KB；面板 ≈ 390 B + 余量 60 B。新契约只被本路由与服务端加载。
- 可读性：具名函数各 ≤ 80 行、嵌套 ≤ 3；新文件各 ≤ 250 行；PR 列出最长的三个文件与三个函数（D940）。
- R3：需要（新页面）。迁移：无。

## 不在范围

保存预测或假设（需迁移，以后 FG27-B）；按客户历史付款习惯自动估计延迟；采购订单、销售订单、工资、税款等非未结项来源；多币种分币预测与汇率假设；预测与实际的回溯对比；AI 生成假设。

## 决定

| 决定 | 内容 | 类别 | 依据 |
| --- | --- | --- | --- |
| D1185 | FG27-A 设计：只读现金预测 `/cash-forecast`（导航“贸易”组未结项报表之后）。<br>① 来源为 AR/AP 发票未结项与 `cash` 分组科目余额，两者统一按起算月前一月月末截点（含当天）读取，截点后已过账收付不在内；贷项与预收预付不排期；<br>② 假设（起算月、1–13 周、AR/AP 延迟 0–90 天、逾期项计入第 1 周或排除）只在页面状态，不保存；<br>③ 只读端点 `GET /api/v1/cash-forecast`，服务端遍历全部未结项，零写入；响应带 `generatedAt` 与覆盖全部显示来源（含不排期项）的快照指纹，刷新后快照变化使 ✦ 回答过时；已提交结果以“公司 + 规范假设 + 来源快照”为键，✦ 只解读已提交结果并携带其假设与快照，不符时 409、模型 0 次，过期 GET 不覆盖当前结果；各渲染金额槽 ≤ 99,999,999,999,999 最小单位（D1190），越界 422；<br>④ 论断（资金缺口、未计入项）在 contracts 子路径唯一判定；预测不是实际现金也不是现金流量表为三端固定说明；<br>⑤ ✦ `cashForecast` 为账簿来源非计算器范围，按 FG26 §10 的非计算器 D990 验收（回答只引用 9 个聚合金额槽，上界按聚合域计算），出站不含往来单位与单据号；<br>⑥ 不加迁移，不碰教材目录与 AUDIT-13；首屏 ≤ +130 B，新路由 ≤ 16,384 B，面板 ≤ +450 B；<br>⑦ 保存预测、订单与工资等来源、分币预测不在本项 | 设计（PO 提议，TL 授权决定号） | 本文；FG-27；TC-127；D1177（FG26 §10）；D1181 |
| D1186 | 共用 HTTP 错误码 422 `UNPROCESSABLE`（由 FG26-B 与 FG27-A 中先合并者带入，见 D1188）：`messageKey` = `api.error.unprocessable`，具体原因放 `params.reason`（如 `amount_range`）。只追加：`infra/src/http/errors.ts:38–49` 的 `errors` 表加一项，`core/src/contracts/shell.ts:10` 的 `errorCodeSchema` 枚举末尾加一值。此前未登记的 4xx 都被映射为 400（`errors.ts:105`）；已有错误码与映射不变 | 技术（TL 决定） | 本文“金额域”；FG27-A |
| D1188 | D1186 的共用 422 `UNPROCESSABLE` 错误码与标签 `api.error.unprocessable`，由 FG26-B 与 FG27-A 中**先合并**的那个 PR 带入；该 PR 可因这一次性新增使首屏增长至多 +64 B（在本任务原有首屏预算之外）；其余预算不变。后合并者只复用，不重复登记。FG26-B 的 `amount_range` 也用 D1186（`params.reason` = `amount_range`） | 技术（TL 决定） | D1186；本文“性能、可读性、R3”；[FG26](FG26-bank-statement-reconciliation.md) |
| D1189 | FG27-A 新路由预算（≤ 16,384 B）的计量口径：计入本路由自己的 JS chunk 及其 CSS。已有公司页面已经加载的共用 chunk 在 PR 正文列出但不计入；本 PR 新建或使之变大的共用 chunk 计入 | 技术（TL 决定） | 本文验收 12 与“性能、可读性、R3”；规则 8、9 |
| D1190 | 现金预测金额上限按最小单位定义：每个渲染槽的绝对值 ≤ 99,999,999,999,999 最小单位，本位币小数位 0–4 都适用。页面显示的上限文字由这个上限按公司本位币小数位格式化，999,999,999,999.99 只是小数位 2 的例子。端点、✦ 与页面共用 `checkCashForecastRange` | 技术（TL 决定） | 本文“金额域”；D1185 ③；D990 结构上界 |