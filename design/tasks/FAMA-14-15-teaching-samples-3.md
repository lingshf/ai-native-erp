# FAMA-14..15 第三批教学样例：财务报表分析、作业成本法（S40）

- Sprint：[S40](S40.md) 第 1、2 项（D921）。依据：[FAMA 教学场景](FAMA-teaching-scenarios.md) §1 的“以后再做”清单与 §2.1 的样例表：财务会计主线停在报表（FA-1..FA-4），没有“读报表”的一步；管理会计的成本主线只有标准成本与差异（MA-2、MA-5），没有作业成本法。两项都不需要用户决定、不加迁移，用现有数据或纯计算即可跑通。
- 基线：main `e5d23b5`（v0.27.0 Demo 证据 #659 合并；S39 全部合并）。打包基线：Linux bundle-measure run [47464701200](https://github.com/lingshf/ai-native-erp/actions/runs/47464701200)（base = head = `e5d23b57c33319ee63ca85ae381d10cdcf3eaad7`，masked gzip-9）；下文字节数取自该 run，派发后以开发者 PR 中同一 base 的 Linux 数字为准。
- 数据规则同 FAMA §1：样例全部自编，只记来源类型与教材章名，不复制教材文字与数字。
- 两项都**不加迁移**；任何一项实现中发现需要迁移或索引，停下报 PO，不擅自加（D685）。

## 共同规则（D924）

- **样例登记**（每项只追加，后合并者 rebase）：`packages/core/src/textbook/` 新增各自的样例文件（`fa5-ratio-analysis.ts`、`ma7-activity-costing.ts`），在 `catalogue.ts`、`figures.ts`、`index.ts` 各追加一项；手算预期是常量，不由被测代码算出（D841）。样例清单由服务端目录提供，web 不加逐样例文案键（同 D905）。
- **教材契约：单一变更点，归 FAMA-14**，先例 D905 ⑥。路由枚举有两处——`core/src/textbook/catalogue.ts:28` 的 `TextbookRoute` 与 `core/src/contracts/demo-textbook.ts:15` 的 `textbookSampleSchema.route`（OpenAPI 由该 schema 生成）。
  - **FAMA-14 一次加入两个值** `/ledger-reports` 与 `/management/activity-costing`，两处同改；契约测试断言两个值都被接受、枚举外的值仍被拒绝。目录项只追加 FA-5 自己的一项。
  - **FA-5 从清单直接落在比率视图（D922 ⑩）**：目录项 schema `textbookSampleSchema`（`contracts/demo-textbook.ts:10`）同时追加可选字段 `view: z.enum(["ratios"]).optional()`，只有 FA-5 填 `"ratios"`。`route` 枚举只放路径，不放查询串。清单链接由 `web/src/companies/textbook-sample-row.tsx` 的 `sampleLink`（:11–15，现在只拼 `company` 与计算器的 `sample`）生成；FAMA-14 在其中追加“有 `view` 时加 `view=<view>`”，FA-5 链接为 `/ledger-reports?company=<FA-2 承载公司>&view=ratios`。其余 10 个样例的链接逐字不变，由组件测试断言。`textbook-sample-row.tsx` 归 FAMA-14 的冲突域，FAMA-15 不改。不采用“进报表后再用键盘选比率”的方案：现有页面默认 `trial`（`company-reports.tsx:63`），走查会多一步，学员也看不出样例在哪个视图。
  - **FAMA-15 不改契约**，只追加 MA-7 的目录项；**必须在 FAMA-14 合并后 rebase 再合并**（硬性顺序）。FAMA-15 的 PR 若先就绪，等待而不自行加枚举值。
  - 现有断言目录条目数（10）的测试由各项按追加后的数目更新，两项都合并后为 12；后合并者以 rebase 后的实际数目为准。
- **整合验收（两项中最后合并者负责，按硬性顺序为 FAMA-15）**：① HTTP 测试：生成后 `GET /api/v1/demo/textbook` 经严格 schema 解析通过，`samples` 共 12 项、按 FAMA §2.1 顺序，FA-5 由承载 FA-2 的公司列出；② 走查慢测：财务会计用例从公司页清单打开 FA-5，断言直接落在比率视图（`#ledger-view` 的值为 `ratios`，不再选视图），管理会计用例从清单打开 MA-7，两页都显示手算结果；③ 公司页打包按下面“公司页”一行核对累计增量（≤ +128 B）。`scenario` 解读范围随目录自动覆盖新样例；每个样例 `steps` ≤ 30、`figures` ≤ 20（现有上限）。
- **走查慢测**：在 `infra/test/http/textbook-walkthrough-gui.slow.test.ts` 追加断言，不新开慢测文件：FA-5 追加到财务会计用例（中文、红色、只用键盘），MA-7 追加到管理会计用例（英文、绿色）。每个用例仍 ≤ 90 s（D891 ②）；PR 附追加前后本机耗时。超出时停下报 PO，不拆用例、不放宽。
- **AI 触点界面可见**，依据 D848：FA-5 用报表页已有的 ✦ 解读（`statements` 范围扩键）；MA-7 新加只读 ✦ 解读范围，按钮放在结果区标题旁，与弹性预算、资本预算页相同。演示回答从上下文取数（D892），中英两份，带演示声明；教学模式关闭时没有“会计原理”一节。
- **纯计算的位置**，先例 D903 ①、D905 ⑦：web 只能导入 `@erp/core/contracts/*`，所以纯函数与 schema 放 `core/src/contracts/financial-ratios.ts`、`core/src/contracts/activity-costing.ts`；需要 application 层入口的只做再导出；`core/package.json` 追加对应 `./contracts/...` 子路径，`scripts/check-boundaries.mjs` 追加映射（只追加）。解读时服务端用同一函数重算，不接受页面送来的结果。
- **两层口径**，先例 D904 ①：中间计算一律用 BigInt 精确有理数，不舍入；只在展示层对每个值各舍入一次（四舍五入、远离零）。验收断言写明比较的是精确层还是展示层。

## FAMA-14 财务报表分析（FA-5）

**来由**：教材（OpenStax V1 第 13 章 财务报表分析；初级 第八章 财务报告 报表分析；CPA《财务成本管理》第二章 财务报表分析）用流动比率、速动比率、资产负债率、毛利率、周转率与杜邦分析读报表。系统能出资产负债表与利润表（FAMA-01、FAMA-04、FAMA-11），但学员要自己拿计算器算比率，财务会计主线缺“读报表”这一步。

**现状**：
- 账簿报表页 `/ledger-reports`（`web/src/LedgerReports.tsx`）有五个视图 `trial`、`income`、`balance-sheet`、`cash-flow`、`reconciliation`（`web/src/ledger-reports/types.ts:10`），各视图取 `GET /api/v1/reports/{kind}`，响应都是同一个 `reportSchema`（`core/src/contracts/reports.ts:121`）。
- 响应已含计算所需的全部数据：`groups`（每个报表分组的 `opening`、`activity`、`closing`，按科目正常余额方向为正，`domain/report-sections.ts:16`）与 `income.month`（`revenue`、`expense`、`profit`）。报表分组固定（`domain/master-data.ts:8`）：资产 `cash`、`receivables`、`inventory`、`prepayments`、`fixedAssets`、`otherAssets`；负债 `payables`、`taxLiabilities`、`otherLiabilities`；收入 `sales`、`otherRevenue`；费用 `costOfSales`、`operatingExpense`、`otherExpense`。
- 报表页 ✦ 解读用 `statements` 范围（`ai-interpret-scopes/statements.ts`），上下文已有分组、利润与现金流量。

**设计**，见 D922：
- **新视图 `ratios`**（“比率分析”/“Ratio analysis”），追加到 `views` 末尾，出现在报表页“视图”下拉框（`report-filter-bar.tsx`，`#ledger-view`）最后一项，地址 `/ledger-reports?view=ratios`（`company-reports.tsx:63` 已按 `view` 参数选视图）。取数与资产负债表视图相同（请求 `balance-sheet` 种类，不加端点、不改服务端报表、不改 `reportSchema`），页面用纯函数从同一响应算出比率。阶段选择沿用页面现有的 `unadjusted` / `adjusted`；`postClosing` 阶段不算比率，显示提示“结账后阶段请改看调整后报表”（en “Ratios use the adjusted stage; switch stages to see them”）并给一个切换到调整后的按钮。
- **口径**（规则唯一，不加开关）：
  - 资产、负债取各分组之和：资产 = 全部资产分组；**流动资产 = 资产分组中除 `fixedAssets` 以外的全部**；**流动负债 = 全部负债分组**（教学简化：系统不区分长期负债，页面注明）；速动资产 = `cash` + `receivables`。
  - 所有者权益 = 资产 − 负债（含本月未结转利润）；期初同理用各分组 `opening`。
  - 平均余额 = (期初 + 期末) ÷ 2。
  - 收入 = `income.month.revenue`；销售收入 = `sales` 分组 `activity`；销售成本 = `costOfSales` 分组 `activity`；净利润 = `income.month.profit`。
  - 指标都是**本月数，不年化**（页面注明“周转率为月度数，未年化”）。
- **11 个指标**（固定顺序，分三组）：
  - 偿债能力：流动比率 = 流动资产 ÷ 流动负债；速动比率 = 速动资产 ÷ 流动负债；资产负债率 = 负债 ÷ 资产。
  - 盈利能力：毛利率 = (销售收入 − 销售成本) ÷ 销售收入；净利率 = 净利润 ÷ 收入；总资产收益率 = 净利润 ÷ 平均资产；净资产收益率 = 净利润 ÷ 平均所有者权益。
  - 营运能力：存货周转率 = 销售成本 ÷ 平均存货；应收账款周转率 = 销售收入 ÷ 平均应收账款；总资产周转率 = 收入 ÷ 平均资产；权益乘数 = 平均资产 ÷ 平均所有者权益。
  - 杜邦分解：净资产收益率 = 净利率 × 总资产周转率 × 权益乘数，精确层恒等；页面单独一块显示三个因子与乘积。
- **不适用的统一规则（唯一一条）**：只看本指标自己的分母。**分母 ≤ 0** → `{ status: "notApplicable", reason: "nonPositiveDenominator" }`，页面显示原因文字，不显示 0、不抛错；**分母 > 0 时一律算出数值**，分子为 0 就是 0.00（或 0.00%），分子为负就是负数。各指标的分母：
  - 流动比率、速动比率：流动负债；资产负债率：资产；
  - 毛利率：**销售收入**（`sales` 分组）；净利率：**收入**（`income.month.revenue`，含其他收入）。两者分别判定：有其他收入而没有销售时，毛利率不适用、净利率照常算；
  - 总资产收益率、**总资产周转率**：平均资产（收入为 0 而平均资产 > 0 时，周转率为 0.00）；净资产收益率、权益乘数：平均所有者权益；
  - 存货周转率：平均存货；应收账款周转率：平均应收账款。
- **杜邦块**：三个因子（净利率、总资产周转率、权益乘数）**任一不适用**时，整块为 `{ status: "notApplicable", reason: "factorNotApplicable", factors: [不适用因子的键] }`，乘积不显示。不用展示层舍入后的因子、也不用默认 0 拼出乘积。三个因子都适用时，乘积 = 三个因子的精确值相乘后再舍入一次，等于净资产收益率的精确值。
- **结果形状**：每个指标 `{ status: "value", exact: { numerator, denominator }, display }` 或上面的不适用形状。比率展示 2 位小数，百分数展示 2 位小数加 `%`。每行同时显示分子、分母的金额（展示层），学员可以对照报表核对。
- **解读**：报表页 ✦ 解读在 `ratios` 视图下照常可用（同一 `statements` 范围），**请求 schema 不变**。服务端上下文 `StatementsContext`（`core/src/application/ai-interpret-scopes/statements.ts:18`）追加一个键 `ratios`，由 `readStatementsContext`（同文件 :69）用同一核心函数，从服务端已读的分组与利润算出，不接受页面送来的值。`ratios` 的形状由 `core/src/contracts/financial-ratios.ts` 的严格 schema `financialRatiosContextSchema` 固定；页面与服务端用同一函数 `financialRatios` 和同一格式化函数生成展示字符串。`postClosing` 阶段 `ratios` 为 `null`（键仍在）。固定契约如下，以 FA-5 为例（金额与比率都是展示层字符串，不带千分位；百分数带 `%`）：

  ```json
  "ratios": {
    "currentRatio":        { "status": "value", "numerator": "11447.60", "denominator": "327.60",  "display": "34.94" },
    "quickRatio":          { "status": "value", "numerator": "10587.60", "denominator": "327.60",  "display": "32.32" },
    "debtRatio":           { "status": "value", "numerator": "327.60",   "denominator": "11447.60", "display": "2.86%" },
    "grossMargin":         { "status": "value", "numerator": "1120.00",  "denominator": "2520.00", "display": "44.44%" },
    "netMargin":           { "status": "value", "numerator": "1120.00",  "denominator": "2520.00", "display": "44.44%" },
    "returnOnAssets":      { "status": "value", "numerator": "1120.00",  "denominator": "5723.80", "display": "19.57%" },
    "returnOnEquity":      { "status": "value", "numerator": "1120.00",  "denominator": "5560.00", "display": "20.14%" },
    "inventoryTurnover":   { "status": "value", "numerator": "1400.00",  "denominator": "300.00",  "display": "4.67" },
    "receivablesTurnover": { "status": "value", "numerator": "2520.00",  "denominator": "423.80",  "display": "5.95" },
    "assetTurnover":       { "status": "value", "numerator": "2520.00",  "denominator": "5723.80", "display": "0.44" },
    "equityMultiplier":    { "status": "value", "numerator": "5723.80",  "denominator": "5560.00", "display": "1.03" },
    "dupont": { "status": "value", "netMargin": "44.44%", "assetTurnover": "0.44", "equityMultiplier": "1.03", "product": "20.14%" }
  }
  ```

  不适用项为 `{ "status": "notApplicable", "reason": "nonPositiveDenominator" }`，没有分子、分母、展示值；杜邦块不适用时为 `{ "status": "notApplicable", "reason": "factorNotApplicable", "factors": ["netMargin"] }`。键名与顺序以此为准。`interpret-labels.ts` 只追加一句披露（“含财务比率”）。
- 不做跨月趋势、行业对比、比率预警，也不把比率写进报表响应。

**FA-5 样例与手算预期**（承载在 FA-2 样例公司，2026-01，调整后阶段；期初全为 0）：

| 项 | 计算 | 精确值 | 展示值 |
| --- | --- | --- | --- |
| 流动资产 | 现金 9,740.00 + 应收 847.60 + 存货 600.00 + 其他资产 260.00 | 11,447.60 | 11,447.60 |
| 流动负债 | 应交税费 327.60 | 327.60 | 327.60 |
| 流动比率 | 11,447.60 ÷ 327.60 | 34.9438… | 34.94 |
| 速动比率 | 10,587.60 ÷ 327.60 | 32.3187… | 32.32 |
| 资产负债率 | 327.60 ÷ 11,447.60 | 2.8617…% | 2.86% |
| 毛利率 | (2,520 − 1,400) ÷ 2,520 | 44.4444…% | 44.44% |
| 净利率 | 1,120 ÷ 2,520 | 44.4444…% | 44.44% |
| 存货周转率 | 1,400 ÷ ((0 + 600) ÷ 2) | 4.6666… | 4.67 |
| 应收账款周转率 | 2,520 ÷ ((0 + 847.60) ÷ 2) | 5.9462… | 5.95 |
| 总资产周转率 | 2,520 ÷ 5,723.80 | 0.4402… | 0.44 |
| 总资产收益率 | 1,120 ÷ 5,723.80 | 19.5674…% | 19.57% |
| 净资产收益率 | 1,120 ÷ 5,560 | 20.1438…% | 20.14% |
| 权益乘数 | 5,723.80 ÷ 5,560 | 1.0294… | 1.03 |

- 期末所有者权益 = 11,447.60 − 327.60 = 11,120.00；平均资产 5,723.80，平均权益 5,560.00。
- **两层对照**：杜邦恒等式在精确层成立（净利率 × 总资产周转率 × 权益乘数 = 1,120 ÷ 5,560）。FA-5 的精确 ROE ≈ 20.1438849%，三个舍入因子相乘 44.44% × 0.44 × 1.03 = 20.140208%，**两种算法都显示 20.14%**，所以教学常数**抓不住**页面错用展示层，只作教学数字，不作两层判别。
- **杜邦两层判别夹具**（纯函数夹具，直接喂给 `financialRatios`，不从报表生成，不要求分组平衡）：资产、负债、权益、收入与 FA-5 相同（平均资产 5,723.80、平均权益 5,560.00、收入 2,520.00），只把净利润改为 1,000.00。
  - 精确层：ROE = 1,000 ÷ 5,560 = 17.98561…%，杜邦乘积精确值与它相等。展示层：**17.99%**。
  - 错误做法：三个舍入因子 39.68% × 0.44 × 1.03 = 17.982848%，**显示 17.98%**。
  - 测试断言函数与页面杜邦乘积都显示 17.99%，并断言不等于 17.98%。页面用例把该夹具作为 mock 的报表响应喂给比率视图（组件测试），断言杜邦块乘积单元格的文字。
- 实现前用 FA-2 生成器跑一次核对上表分组数字（现金、应收、存货、其他资产、应交税费、销售、销售成本）；若与上表不同，停下报 PO 修正常数，不改口径。

**工具输入边界**（D900）：
- 页面没有新输入（公司、月份、阶段沿用现有控件与校验）。
- `statements` 解读：请求 schema 不变（严格，多余字段 400，沿用现有测试）。上下文 `ratios` 是固定 11 项加杜邦块的严格对象（上面的 JSON），没有列表、不存在截断；键集合由 `financialRatiosContextSchema` 固定，测试断言多一个键或少一个键都使它解析失败。发送：比率展示值、状态、分子与分母的展示值。不发送：科目、凭证、往来单位、逐科目余额（与 D902 ⑥ 相同，只按报表分组）。

**冲突域**：
- core：新 `contracts/financial-ratios.ts`（纯函数与 schema）；`core/package.json` 子路径与 `scripts/check-boundaries.mjs` 映射（只追加）；`ai-interpret-scopes/statements.ts`（追加 `ratios` 键）；**教材契约**（`textbook/catalogue.ts` 的 `TextbookRoute` 与 `contracts/demo-textbook.ts` 的路由枚举，一次加入 `/ledger-reports` 与 `/management/activity-costing`；目录项可选字段 `view`；唯一修改者）；`textbook/`（追加 FA-5）。
- infra：`demo-ai-statements.ts`（演示回答追加比率一段）；走查慢测（追加）；场景测试新文件。
- web：`ledger-reports/types.ts`（`views` 追加 `ratios`）与 `ui/ledger-labels.ts`（只追加下拉项文字 `ledger.ratios` 一对中英）——这两处经 `types.ts` 进入管理会计路由共用的 `_company-selector.js`（D913），所以只放这一个值与一对文字；其余全部文案放新 `ledger-reports/ratio-analysis-labels.ts`，只由新 `ledger-reports/ratio-analysis.tsx` 引用、`financial-report.tsx`（`ratios` 映射到 `balance-sheet` 取数——服务端没有 `ratios` 种类——并加一个渲染分支）；按 `view` 分支的 `report-kpis.tsx`、`report-tables.tsx` 只在需要时加 `ratios` 分支，其他视图行为不变；`interpret-labels.ts`（只追加）；`companies/textbook-sample-row.tsx`（`sampleLink` 追加 `view` 参数）。
- 不碰：`reportSchema`、服务端报表与存储查询、其他视图、迁移。

**验收标准**

| 编号 | 验收 | 证据类型 | 平台 | 来源 |
| --- | --- | --- | --- | --- |
| 1 | FA-5 手算常数：上表每行展示值；杜邦恒等式在精确层成立；生成后 FA-2 公司的报表分组与上表一致。杜邦两层判别夹具：函数的杜邦乘积展示值为 17.99%、不为 17.98%（断言注明层） | 单元测试 + 场景测试 | Linux CI | 新增 `core/test/application/financial-ratios.test.ts`、`infra/test/scenarios/textbook/fa5-ratio-analysis.test.ts` |
| 2 | 边界（全部按“只看本指标分母”一条规则）：没有负债 → 流动、速动比率 `notApplicable`/`nonPositiveDenominator`，资产负债率 0.00%；收入为 0 且平均资产 > 0 → 毛利率、净利率不适用，**总资产周转率 0.00**、总资产收益率照常；有其他收入而没有销售 → 毛利率不适用、净利率照常算（两条分开测）；平均存货为 0 → 存货周转率不适用；平均应收为 0 → 应收账款周转率不适用；平均权益 ≤ 0 → 净资产收益率与权益乘数不适用；任一杜邦因子不适用 → 杜邦块 `factorNotApplicable` 且列出该因子、没有乘积（分别用净利率、权益乘数不适用各测一次）；期初不为 0 时平均余额用 (期初 + 期末) ÷ 2（另一组自编数字）；负利润得负的收益率；金额 1,000,000,000,000 级不丢精度 | 单元测试 | Linux CI | 同 1 |
| 3 | 页面：`?view=ratios` 显示三组 11 行，每行指标、公式文字、分子、分母、结果；杜邦块（两层判别夹具作为 mock 报表响应时，乘积单元格显示 17.99%）；“不适用”行与杜邦块不适用时都显示原因；从公司页清单进入时直接是比率视图，其余 10 个样例的链接不变；390 px 宽度下指标名换行、分子分母与结果列都在可见区域内（不出屏、不靠横向滚动）；`postClosing` 显示提示与切换按钮，按下后切到调整后并显示比率；“视图”下拉框可用键盘选到“比率分析”，Tab 次序与现有视图一致；中英、红绿；只用键盘可完成；缺键测试 | 组件测试 + 走查慢测（FA 用例） | Linux CI | 新增 `web/test/ledger-ratio-analysis.test.tsx`；走查慢测追加 |
| 4 | 解读：`ratios` 视图下 ✦ 解读的服务端上下文 `ratios` 与上面“解读”一节的 FA-5 JSON 逐键、逐值相等（服务端重算）；同一夹具下组件测试读到的页面每行展示值与该 JSON 的 `display` 一致；`postClosing` 时 `ratios` 为 `null`；请求 schema 未变，多余字段仍 400；上下文多一键、少一键均解析失败 | HTTP 测试（`aiHttpFixture`） | Linux CI | 现有 statements 解读测试追加 |
| 5 | 演示回答引用“34.94”“20.14%”与杜邦三因子（中英各一）；教学模式关闭时无“会计原理” | 单元测试 | Linux CI | 现有演示测试追加 |
| 6 | 零写入：打开比率视图与解读一次，全表哈希与 `total_changes()` 不变 | HTTP 测试 | Linux CI | 同 4 |
| 7 | 契约：`/ledger-reports` 与 `/management/activity-costing` 被目录 schema 接受、枚举外的值被拒；`view` 只接受 `ratios`，其他值被拒，缺省合法；目录条数随追加更新 | 单元测试 + HTTP 测试 | Linux CI | 现有教材目录测试 |
| 8 | 打包：按下表，附 bundle-measure 结果 | bundle-measure | Linux CI | PR |

**性能考虑**：不加查询，比率由已取回的报表响应在浏览器内算出（≤ 15 个分组，常数时间）；解读上下文多一次纯计算。报表请求沿用 FAMA-04 的 p95 门槛，不加新 Bench。

**预期 bundle 增长**（base 取自 run 47464701200）：

| 项 | 预算 |
| --- | --- |
| 首屏 | ±0（新视图与文案只在报表路由内） |
| 受影响路由 | `src/LedgerReports.tsx` 路由合计（base 23,651 B）≤ +2,048 B；计算函数从 `@erp/core/contracts/financial-ratios` 导入，只进本路由块；**公司页**（`src/companies/Companies.tsx`，base 14,486 B，含教材契约 schema 与 `textbook-sample-row.tsx`）≤ +128 B，来自路由枚举、`view` 字段与 `sampleLink` 的一个分支；引用 `ledger-reports/types.ts` 的管理会计路由（经 `_company-selector.js`）各 ≤ +48 B（只有 `ratios` 值与一对下拉项文字）；其余路由 ±0 |
| 共用解读面板与 `InterpretButton` | 报表页已有 ✦，`_interpret-button.js`（583 B）±0；共用面板块（base 6,960 B）≤ +150 B（一句披露，FAMA-11 先例） |
| 共享契约块 | 路由枚举在 `demo-textbook` 契约中，只进公司页；若 Rollup 把它拆进其他共享块，按实测报 PO，不复制代码 |
| 自动加载的闭包 | 不适用 |

**可读性**：每行指标旁给一句公式文字（如“流动资产 ÷ 流动负债”）与分子、分母金额，学员不用翻资产负债表；三组小标题与杜邦块标题用教材术语；教学模式开启时每组下有一句“会计原理”（如“流动比率衡量短期偿债能力”），关闭时隐藏；“不适用”写明原因，不用短横线代替；390 px 下指标名换行、数字列不出屏（沿用 `ledger.css`）。

**R3**：需要（界面）：中、英各一张比率视图；“不适用”行与结账后提示各一张；AI 解读面板一张；红绿主题各一张。**迁移**：不加。

## FAMA-15 作业成本法（MA-7）

**来由**：教材（OpenStax V2 第 6 章 作业成本法；人大《管理会计学》作业成本计算章；CPA《财务成本管理》第十二章 作业成本法）用“按作业动因分配制造费用”对比“按直接人工工时一个总分配率”，说明传统方法会让小批量产品成本偏低。系统没有成本分配的计算或演示。S39 把作业成本法列为“需要新数据模型”（D901 ⑤）；本项只做**计算器**，不接入账簿与凭证，数据模型版本仍留作候选（D923 ①）。

**设计**，见 D923：
- 新页面 `/management/activity-costing`（`web/src/management/ActivityCosting.tsx`），导航沿 D857 ③ 放在“只读报表”组、资本预算之后；`?sample=MA-7` 预填深链。
- **输入**：
  - 产品表（1–10 行，可加减，到 10 行时“加产品”禁用）：名称、产量、单位直接成本（直接材料 + 直接人工）、直接人工工时。
  - 作业表（1–10 行，可加减，到 10 行时“加作业”禁用）：作业名称、作业成本（成本库金额）、动因名称、每个产品耗用的动因量。
- **计算**（纯函数与 schema 在 `core/src/contracts/activity-costing.ts`）：
  - 作业分配率 = 作业成本 ÷ 动因量合计；产品分配额 = 分配率 × 该产品动因量；产品作业成本 = 各作业分配额之和；单位制造费用 = 产品作业成本 ÷ 产量；作业成本法单位成本 = 单位直接成本 + 单位制造费用。
  - 传统法：全厂分配率 = 作业成本合计 ÷ 直接人工工时合计；产品分配额 = 全厂分配率 × 该产品工时；单位成本同理。
  - 对照：每个产品的两种单位成本与差额（作业成本法 − 传统法），判定文字“传统法低估”/“传统法高估”/“持平”（en “Undercosted” / “Overcosted” / “Even”）。
  - 精确层：作业成本法分配额合计恒等于作业成本合计；传统法只在直接人工工时合计 > 0 时有分配额，此时其合计也恒等于作业成本合计（工时合计为 0 时不做传统法守恒断言）；展示层逐行舍入后之和可能差几分，页面注明“各行四舍五入，合计按未舍入值计算”。
  - 判定与错误：某作业动因量合计为 0 → 错误 `zero_driver_total`（指出哪一作业），不出结果；工时合计为 0 → 传统法整组不可用：全厂分配率、每个产品的传统法分配额、传统法单位制造费用与单位成本、差额、判定**都**是 `{ status: "notApplicable", reason: "zeroLaborHours" }`，页面在这些格显示“不适用（直接人工工时合计为 0）”（en “N/A (total direct labor hours is 0)”），不显示 0、不给判定文字；作业成本法各列照常。工时合计 > 0 而某产品工时为 0 是合法输入，该产品传统法分配额 0.00；产品名或作业名重复 → `duplicate_name`。
- **解读范围 `activityCosting`**：上下文接口 `ActivityCostingContext` 放新文件 `core/src/application/ai-interpret-scopes/activity-costing.ts`，与 `flexible-budget.ts` 同形：`{ scope, teaching, language, inputs, result }`。`inputs` 就是请求中通过 `activityCostingInputSchema`（`core/src/contracts/activity-costing.ts`）的原文；`result` 由服务端用 `calculateActivityCosting` 重算，不接受页面送来的结果。不发公司数据。`result` 的固定键，以 MA-7 为例（展示层字符串，不带千分位）：

  ```json
  "result": {
    "status": "value",
    "activities": [
      { "name": "生产准备", "rate": "1000.00" },
      { "name": "质量检验", "rate": "200.00" },
      { "name": "机器运行", "rate": "10.00" }
    ],
    "traditionalRate": { "status": "value", "display": "20.00" },
    "products": [
      { "name": "A（标准款）", "abcOverhead": "58000.00", "abcUnitOverhead": "58.00", "abcUnitCost": "128.00",
        "traditional": { "status": "value", "overhead": "80000.00", "unitOverhead": "80.00", "unitCost": "150.00",
                         "difference": "-22.00", "verdict": "overcosted" } },
      { "name": "B（定制款）", "abcOverhead": "42000.00", "abcUnitOverhead": "210.00", "abcUnitCost": "360.00",
        "traditional": { "status": "value", "overhead": "20000.00", "unitOverhead": "100.00", "unitCost": "250.00",
                         "difference": "110.00", "verdict": "undercosted" } }
    ]
  }
  ```

  工时合计为 0 时 `traditionalRate` 与每个 `traditional` 都是 `{ "status": "notApplicable", "reason": "zeroLaborHours" }`。输入不合规时 `result` 为 `{ "status": "invalid", "issues": [...] }`（形状同弹性预算）。`verdict` 取 `undercosted` / `overcosted` / `even`，页面按语言显示文字。键名与顺序以此为准。
- 不做凭证、成本库归集、作业层级（单位级、批次级等）分类与多期计算。

**MA-7 样例与手算预期**（“两种书包”，自编）：制造费用 100,000，分三个作业。

| 作业 | 作业成本 | 动因 | 产品 A | 产品 B | 合计 | 分配率 |
| --- | --- | --- | --- | --- | --- | --- |
| 生产准备 | 30,000 | 准备次数 | 10 | 20 | 30 | 1,000.00 |
| 质量检验 | 20,000 | 检验次数 | 40 | 60 | 100 | 200.00 |
| 机器运行 | 50,000 | 机器小时 | 4,000 | 1,000 | 5,000 | 10.00 |

| 产品 | 产量 | 单位直接成本 | 直接人工工时 | 作业成本法分配 | 单位制造费用 | 单位成本 | 传统法分配（20.00/工时） | 单位制造费用 | 单位成本 | 差额 |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| A（标准款） | 1,000 | 70.00 | 4,000 | 58,000.00 | 58.00 | 128.00 | 80,000.00 | 80.00 | 150.00 | −22.00（传统法高估） |
| B（定制款） | 200 | 150.00 | 1,000 | 42,000.00 | 210.00 | 360.00 | 20,000.00 | 100.00 | 250.00 | +110.00（传统法低估） |

- 两种方法的分配合计都等于 100,000.00。
- **两层对照用例**（自编）：一个作业 100.00、三个产品动因量各 1 → 每个产品精确 100/3，展示 33.33；“各行展示值之和”99.99 ≠ 合计 100.00，测试同时断言两者并注明层。

**工具输入边界**（D900）：
- **三层，同一规则函数**（与弹性预算的 `flexibleBudgetFieldIssue` 同法）：`core/src/contracts/activity-costing.ts` 导出 `activityCostingFieldIssue`（逐字段）与 `activityCostingIssues`（整表：产品与作业各 1–10 行、重名、动因量合计为 0）。各层分工如下，规则只写一处，不各写一套：
  - **页面**：调用两个函数，逐字段、逐行显示错误；有错误时“计算”与 ✦ 解读按钮都禁用。页面只是方便用户，不是唯一防线。
  - **HTTP**：严格请求 schema `activityCostingInputSchema`（`ai-interpret-request.ts` 只引用它，D911 ②）**只校验字段与请求上限**：所有数字都是字符串（`z.string().max(40)`），在 `superRefine` 中只调用 `activityCostingFieldIssue`，字段不合规 → 400；产品、作业数组各 ≤ 20 行（只为限制请求体大小），21 行 → 400；多余字段 → 400。schema **不调用** `activityCostingIssues`，不判定 1–10 行、重名或动因量合计为 0。
  - **核心（服务端执行整表规则）**：`calculateActivityCosting` 调用 `activityCostingIssues`；解读时由服务端在 schema 通过后调用，整表不合规则范围返回 `invalid`（行数超限为 `scope_too_large`）、HTTP 200，不调用模型。不合规（含 11–20 行、重名、动因量合计为 0）时返回 `invalid`，不抛错、不截断。
- 页面字段：名称 1–40 字（去首尾空格后非空，同表内不重复）；产量 0 < x ≤ 1,000,000,000、最多 6 位小数；单位直接成本 0 ≤ x ≤ 1,000,000,000,000、最多 2 位小数；工时与动因量 0 ≤ x ≤ 1,000,000,000、最多 6 位小数；作业成本 0 ≤ x ≤ 1,000,000,000,000、最多 2 位小数。上限按文本比较，不经 `Number`（D911 ①）。每个边界都在三层各测一次 N 与 N+1（上限与上限加最小单位、6 与 7 位小数、0 与负数、40 与 41 字名称）：组件测试（页面显示错误、按钮禁用）、HTTP 测试（绕过页面直接发请求得 400）、单元测试（`calculateActivityCosting` 返回 `invalid` 并指出字段）。
- 行数：产品 1–10、作业 1–10 由计算函数判定（`products_out_of_range`、`activities_out_of_range`），页面到 10 行禁用“加一行”。
- `activityCosting` 解读：严格请求 schema 另设 20 行的请求上限（只为限制请求体大小，21 行 400）；11–20 行通过 schema 后由范围返回 `invalid`/`scope_too_large`（“范围过大”），**拒绝不截断**（截断会改变分配率）——分层同 D912。产品、作业各一组对照：10 行通过；11 行与 **20 行**都通过 schema、返回 200 且结果 `invalid`/`scope_too_large`；**21 行** 400。重名、动因量合计为 0 也各测一次：通过 schema，返回 200 且结果 `invalid`。发送：输入、分配率、逐产品结果。不发送：公司名称、科目、凭证、往来单位。

**冲突域**：
- core：新 `contracts/activity-costing.ts`（纯函数与 schema）；`core/package.json` 子路径与 `scripts/check-boundaries.mjs` 映射（只追加）；新 `ai-interpret-scopes/activity-costing.ts`；解读登记、范围枚举、`contracts/ai-interpret.ts` 与 `contracts/ai-interpret-request.ts`（只追加 `activityCosting` 成员，D911 ② 的分层）、OpenAPI（只追加）；`textbook/`（追加 MA-7）。
- infra：新演示模板 `demo-ai-activity-costing.ts`，`demo-ai-scripts.ts` 只追加一环；新 `infra/test/http/ai-interpret-ma-s40.test.ts`；走查慢测（追加）。
- web：新 `management/ActivityCosting.tsx`、`activity-costing-labels.ts`、`use-activity-costing.ts`；`App.tsx`（只追加一项）；`interpret-labels.ts`（只追加）。复用 `management/company-page.tsx` 与 `page-text.ts`（已在共享块 `_page-text.js`，D910），不复制。
- 不碰：教材契约（由 FAMA-14 一并加入 `/management/activity-costing`，本项在其后 rebase 合并）、其他管理会计页面与端点、迁移。

**验收标准**

| 编号 | 验收 | 证据类型 | 平台 | 来源 |
| --- | --- | --- | --- | --- |
| 1 | MA-7 手算常数：两张表每格（展示层字符串）；两种方法分配合计 100,000.00（精确层）；两层对照用例 99.99 ≠ 100.00（断言注明层） | 单元测试 + 场景测试 | Linux CI | 新增 `core/test/application/activity-costing.test.ts`、`infra/test/scenarios/textbook/ma7-activity-costing.test.ts` |
| 2 | 边界：动因量合计为 0 → `zero_driver_total` 并指出作业；工时合计为 0 → 传统法分配率、各产品传统法分配额、单位成本、差额、判定都为 `notApplicable`/`zeroLaborHours`，作业成本法照常、守恒仍成立；某产品工时为 0 而合计 > 0 → 该产品传统法分配额 0.00；重复名称 → `duplicate_name`；某产品不耗用某作业（动因量 0）合法；10 × 10 且金额取上限不溢出、不丢精度；差额为 0 判定“持平” | 单元测试 | Linux CI | 同 1 |
| 3 | 页面：深链 `?sample=MA-7` 预填并显示两张表；到 10 行时“加产品”“加作业”禁用；错误显示在出错的行旁并由 `role="alert"` 朗读；工时合计为 0 时传统法各格显示“不适用（直接人工工时合计为 0）”、没有判定文字；390 px 宽度下表格横向滚动、首列固定可见；中英、红绿；只用键盘可完成；缺键测试；字段边界 N/N+1 | 组件测试 + 走查慢测（MA 用例） | Linux CI | 新增 `web/test/activity-costing.test.tsx`；走查慢测追加 |
| 4 | 解读：服务端上下文 `result` 与上面“解读范围”一节的 MA-7 JSON 逐键、逐值相等（服务端重算，页面送来的结果被忽略）；同一输入下页面两张表的每格与该 JSON 一致；产品、作业各 10 通过、11 与 20 返回 200 且 `invalid`/`scope_too_large`、21 返回 400；重名与动因量合计为 0 返回 200 且 `invalid`（整表规则由服务端核心执行，schema 不判定）；字段边界在 HTTP 层 N 通过、N+1 400；多余字段 400 | HTTP 测试（`aiHttpFixture`） | Linux CI | 新增 `ai-interpret-ma-s40.test.ts` |
| 5 | 演示回答引用“128.00”“360.00”与“传统法低估 B”（中英各一）；教学模式关闭时无“会计原理” | 单元测试 | Linux CI | 新增 |
| 6 | 零写入：解读一次，全表哈希与 `total_changes()` 不变 | HTTP 测试 | Linux CI | 同 4 |
| 7 | 打包：按下表，附 bundle-measure 结果 | bundle-measure | Linux CI | PR |

**性能考虑**：纯计算，最坏 10 作业 × 10 产品的有理数运算，常数时间；无数据库读取，解读沿用通用 Bench。

**预期 bundle 增长**（base 取自 run 47464701200）：

| 项 | 预算 |
| --- | --- |
| 首屏 | ≤ +120 B（新路由一项与导航文案，D857 先例） |
| 受影响路由 | 新路由 `src/management/ActivityCosting.tsx` 合计 ≤ 20,480 B（参照弹性预算 15,178 B、资本预算 15,808 B）；公司页 ±0（不改契约）；其余路由 ±0 |
| 共用解读面板与 `InterpretButton` | `_interpret-button.js`（583 B）计入新路由合计；共用面板块 ≤ +400 B（一个范围的文案，D903 先例） |
| 共享契约块 | 只追加 `contracts/ai-interpret.ts` 的轻量成员；严格 schema 只在 `ai-interpret-request.ts`（D911 ②），不进首屏与 `_interpret-button.js` |
| 自动加载的闭包 | 不适用 |

**可读性**：两张结果表的列名用教材术语，表头上方一句话说明“作业成本法按各作业的动因分配，传统法按直接人工工时一个分配率”；差额列用文字判定而不是只靠颜色（红绿主题下都可读）；教学模式开启时结果下有“会计原理”一段说明为什么小批量产品被传统法低估，关闭时隐藏；数字右对齐、千分位；390 px 下表格横向滚动、首列固定。

**R3**：需要（界面）：中、英各一张结果；`zero_driver_total` 错误一张；AI 解读面板一张；红绿主题各一张。**迁移**：不加。

## 不在范围

- 跨月比率趋势、行业对比、比率预警；现金流量相关比率；年化口径。
- 作业成本的账簿接入（成本库归集、分配凭证）、作业层级分类、多期计算；分步法、分批法（仍在 FAMA §1 “以后再做”，需数据模型提案）。

## 设计自查

- 简单：每个样例一份数据、一条场景测试、一个 AI 触点；两项都不加迁移、不加写路径、不加端点。
- 一致：比率取自报表已有的分组与利润，与资产负债表、利润表同口径；作业成本法的判定措辞与符号沿用管理会计通用规则（D910 ②）。
- 性能先于实现：两项都是纯计算，不加查询；打包按 run 47464701200 的 base 给出预算。
- 独立对照：所有预期是手算常量，精确层与展示层的差异写明并断言。
- 未决问题：无。
